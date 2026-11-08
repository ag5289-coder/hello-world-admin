import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

type Step = { id: string; name: string | null; prompt: string; step_order: number };

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "Please sign in to run a prompt chain." }, { status: 401 });

  const { data: profile } = await supabase.from("profiles").select("is_superadmin").eq("id", user.id).maybeSingle();
  if (profile?.is_superadmin !== true) return NextResponse.json({ error: "Superadmin access required." }, { status: 403 });
  if (!process.env.GEMINI_API_KEY) return NextResponse.json({ error: "GEMINI_API_KEY is not configured on the admin deployment." }, { status: 503 });

  let body: { input?: unknown; image?: unknown; imageName?: unknown; template?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 }); }
  const input = typeof body.input === "string" ? body.input.trim() : "";
  const template = typeof body.template === "string" ? body.template : "drake";
  if (!["drake", "distracted", "onedoesnot"].includes(template)) return NextResponse.json({ error: "Choose a supported meme template." }, { status: 400 });
  const image = typeof body.image === "string" ? body.image : "";
  const imageMatch = image.match(/^data:(image\/(?:png|jpeg|webp));base64,([A-Za-z0-9+/=]+)$/);
  if ((!input && !imageMatch) || input.length > 6000) return NextResponse.json({ error: "Enter text or attach a PNG, JPEG, or WebP image (up to 3 MB)." }, { status: 400 });
  if (image && (!imageMatch || Buffer.from(imageMatch[2], "base64").byteLength > 3 * 1024 * 1024)) return NextResponse.json({ error: "Attach a valid PNG, JPEG, or WebP image up to 3 MB." }, { status: 400 });
  const inputDescription = imageMatch ? `Image input${typeof body.imageName === "string" ? `: ${body.imageName.slice(0, 180)}` : ""}${input ? `\nAdditional context: ${input}` : ""}` : input;

  const { id } = await params;
  const [{ data: chain, error: chainError }, { data: steps, error: stepError }] = await Promise.all([
    supabase.from("prompt_chains").select("id, name").eq("id", id).single(),
    supabase.from("prompt_chain_steps").select("id, name, prompt, step_order").eq("prompt_chain_id", id).order("step_order"),
  ]);
  if (chainError || !chain) return NextResponse.json({ error: "Prompt chain not found." }, { status: 404 });
  if (stepError) return NextResponse.json({ error: stepError.message }, { status: 500 });
  const orderedSteps = (steps ?? []) as Step[];
  if (!orderedSteps.length) return NextResponse.json({ error: "Add at least one step before running this chain." }, { status: 400 });
  if (orderedSteps.length > 20) return NextResponse.json({ error: "A chain can run up to 20 steps at a time." }, { status: 400 });

  const outputs: { step_id: string; name: string; output: string }[] = [];
  let previous = "";
  try {
    for (const [index, step] of orderedSteps.entries()) {
      const instruction = step.prompt
        .replaceAll("{{input}}", input)
        .replaceAll("{{previous}}", previous || "(no previous step)");
      const prompt = `You are executing step ${index + 1} of the prompt chain “${chain.name}”.\nOriginal user input:\n${input || (imageMatch ? "(The user attached an image.)" : "")}\n${index ? `Previous step output:\n${previous}\n` : ""}Instruction:\n${instruction}\n\nReturn only this step's result.`;
      const parts = [{ text: prompt }];
      if (index === 0 && imageMatch) parts.push({ inline_data: { mime_type: imageMatch[1], data: imageMatch[2] } } as unknown as { text: string });
      const response = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
        body: JSON.stringify({ contents: [{ parts }] }),
        signal: AbortSignal.timeout(60_000),
      });
      if (!response.ok) throw new Error(`Gemini returned an error for step ${index + 1}.`);
      const result = await response.json();
      previous = String(result.candidates?.[0]?.content?.parts?.[0]?.text ?? "").trim();
      if (!previous) throw new Error(`Step ${index + 1} did not return any text.`);
      outputs.push({ step_id: step.id, name: step.name || `Step ${index + 1}`, output: previous });
    }
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "The chain could not be completed." }, { status: 502 });
  }

  let captions: { top: string; bottom: string };
  try {
    const captionResponse = await fetch("https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent", {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-goog-api-key": process.env.GEMINI_API_KEY },
      body: JSON.stringify({ contents: [{ parts: [{ text: `Create one funny meme caption pair from this prompt-chain result. Keep each line under eight words. Return only valid JSON with exactly two string fields, top and bottom. Result:\n${previous}` }] }] }),
      signal: AbortSignal.timeout(60_000),
    });
    if (!captionResponse.ok) throw new Error("Meme caption generation failed.");
    const captionData = await captionResponse.json();
    const raw = String(captionData.candidates?.[0]?.content?.parts?.[0]?.text ?? "").replace(/```json|```/g, "").trim();
    const parsed = JSON.parse(raw);
    captions = { top: String(parsed.top ?? "").slice(0, 100), bottom: String(parsed.bottom ?? "").slice(0, 100) };
    if (!captions.top || !captions.bottom) throw new Error("Meme captions were empty.");
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "Could not turn the chain result into a meme." }, { status: 502 });
  }

  const { data: media, error: mediaError } = await supabase.from("generations").insert({
    user_id: user.id,
    template,
    prompt: inputDescription,
    top_text: captions.top,
    bottom_text: captions.bottom,
  }).select("id, template, prompt, top_text, bottom_text, created_at").single();
  if (mediaError) return NextResponse.json({ error: `Chain ran, but the meme could not be saved: ${mediaError.message}` }, { status: 500 });

  const { data: run, error: runError } = await supabase.from("prompt_chain_runs").insert({
    prompt_chain_id: id,
    user_id: user.id,
    input_text: inputDescription,
    output_text: previous,
    step_outputs: outputs,
    generated_media: media,
    status: "completed",
  }).select("*").single();
  if (runError) return NextResponse.json({ error: `Chain completed, but its output could not be saved: ${runError.message}` }, { status: 500 });
  return NextResponse.json({ run });
}
