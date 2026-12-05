"use client";

import { useEffect, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Chain = { id: string; name: string; description?: string | null; created_at?: string };
type Step = { id: string; prompt_chain_id: string; step_order: number; name?: string | null; prompt: string };
type Run = { id: string; prompt_chain_id: string; created_at: string; input_text: string; output_text: string; status: string; generated_media?: { template: string; top_text: string; bottom_text: string } | null };
type Theme = "system" | "light" | "dark";

export default function PromptChains({ initialChains, initialSteps, initialRuns, loadError }: { initialChains: Chain[]; initialSteps: Step[]; initialRuns: Run[]; loadError: string | null }) {
  const [chains, setChains] = useState(initialChains);
  const [steps, setSteps] = useState(initialSteps);
  const [runs, setRuns] = useState(initialRuns);
  const [selectedId, setSelectedId] = useState(initialChains[0]?.id ?? "");
  const [theme, setTheme] = useState<Theme>("system");
  const [chainName, setChainName] = useState(initialChains[0]?.name ?? "");
  const [chainDescription, setChainDescription] = useState(initialChains[0]?.description ?? "");
  const [stepName, setStepName] = useState("");
  const [stepPrompt, setStepPrompt] = useState("");
  const [input, setInput] = useState("");
  const [template, setTemplate] = useState("drake");
  const [imageInput, setImageInput] = useState<{ data: string; name: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [tab, setTab] = useState<"builder" | "media">("builder");
  const supabase = useMemo(() => createClient(), []);
  const selected = chains.find((chain) => chain.id === selectedId);
  const chainSteps = steps.filter((step) => step.prompt_chain_id === selectedId).sort((a, b) => a.step_order - b.step_order);
  const chainRuns = runs.filter((run) => run.prompt_chain_id === selectedId);

  useEffect(() => {
    const storedTheme = window.localStorage.getItem("prompt-studio-theme");
    if (storedTheme === "light" || storedTheme === "dark" || storedTheme === "system") {
      const frame = window.requestAnimationFrame(() => setTheme(storedTheme));
      return () => window.cancelAnimationFrame(frame);
    }
  }, []);

  async function addChain(event: React.FormEvent) {
    event.preventDefault(); setBusy(true); setMessage("");
    const { data, error } = await supabase.from("prompt_chains").insert({ name: chainName.trim(), description: chainDescription.trim() || null }).select("*").single();
    if (error) setMessage(error.message); else if (data) { setChains([data as Chain, ...chains]); setSelectedId(data.id); setChainName(data.name); setChainDescription(data.description ?? ""); setMessage("Prompt chain created."); }
    setBusy(false);
  }
  async function saveChain() {
    if (!selected) return; setBusy(true); setMessage("");
    const { error } = await supabase.from("prompt_chains").update({ name: chainName.trim(), description: chainDescription.trim() || null }).eq("id", selected.id);
    if (error) setMessage(error.message); else { setChains(chains.map((chain) => chain.id === selected.id ? { ...chain, name: chainName.trim(), description: chainDescription.trim() } : chain)); setMessage("Changes saved."); }
    setBusy(false);
  }
  async function deleteChain() {
    if (!selected || !window.confirm(`Delete “${selected.name}” and all of its steps?`)) return;
    setBusy(true); const { error } = await supabase.from("prompt_chains").delete().eq("id", selected.id);
    if (error) setMessage(error.message); else { const rest = chains.filter((chain) => chain.id !== selected.id); setChains(rest); setSteps(steps.filter((step) => step.prompt_chain_id !== selected.id)); setSelectedId(rest[0]?.id ?? ""); setChainName(rest[0]?.name ?? ""); setChainDescription(rest[0]?.description ?? ""); setMessage("Prompt chain deleted."); }
    setBusy(false);
  }
  async function addStep(event: React.FormEvent) {
    event.preventDefault(); if (!selected) return; setBusy(true); setMessage("");
    const { data, error } = await supabase.from("prompt_chain_steps").insert({ prompt_chain_id: selected.id, step_order: chainSteps.length + 1, name: stepName.trim() || `Step ${chainSteps.length + 1}`, prompt: stepPrompt.trim() }).select("*").single();
    if (error) setMessage(error.message); else if (data) { setSteps([...steps, data as Step]); setStepName(""); setStepPrompt(""); setMessage("Step added."); }
    setBusy(false);
  }
  async function updateStep(step: Step, updates: Partial<Step>) {
    const { error } = await supabase.from("prompt_chain_steps").update(updates).eq("id", step.id);
    if (error) setMessage(error.message); else setSteps(steps.map((item) => item.id === step.id ? { ...item, ...updates } : item));
  }
  async function removeStep(step: Step) {
    setBusy(true); const { error } = await supabase.from("prompt_chain_steps").delete().eq("id", step.id);
    if (error) setMessage(error.message); else { const remaining = chainSteps.filter((item) => item.id !== step.id); const { error: reorderError } = await supabase.rpc("reorder_prompt_chain_steps", { p_chain_id: selectedId, p_step_ids: remaining.map((item) => item.id) }); if (reorderError) setMessage(reorderError.message); else { setSteps([...steps.filter((item) => item.id !== step.id), ...remaining.map((item, index) => ({ ...item, step_order: index + 1 }))]); setMessage("Step deleted."); } }
    setBusy(false);
  }
  async function moveStep(index: number, delta: number) {
    const next = [...chainSteps]; const destination = index + delta; if (destination < 0 || destination >= next.length) return;
    [next[index], next[destination]] = [next[destination], next[index]];
    const { error } = await supabase.rpc("reorder_prompt_chain_steps", { p_chain_id: selectedId, p_step_ids: next.map((step) => step.id) });
    if (error) setMessage(error.message); else setSteps([...steps.filter((step) => step.prompt_chain_id !== selectedId), ...next.map((step, i) => ({ ...step, step_order: i + 1 }))]);
  }
  async function runChain(event: React.FormEvent) {
    event.preventDefault(); if (!selected) return; setBusy(true); setMessage("");
    try { const response = await fetch(`/api/prompt-chains/${selected.id}/run`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ input, image: imageInput?.data ?? null, imageName: imageInput?.name ?? null, template }) }); const result = await response.json(); if (!response.ok) throw new Error(result.error || "Could not run chain."); setRuns([result.run, ...runs]); setMessage("Chain finished and meme added to the feed."); setTab("media"); }
    catch (error) { setMessage(error instanceof Error ? error.message : "Could not run chain."); }
    setBusy(false);
  }
  function changeSelection(id: string) { setSelectedId(id); const chain = chains.find((item) => item.id === id); setChainName(chain?.name ?? ""); setChainDescription(chain?.description ?? ""); setMessage(""); }

  return <div className="pc-shell" data-theme={theme}>
    <header className="pc-header"><div className="pc-brand"><span className="pc-mark">✳</span><div><strong>Prompt Studio</strong><small>WORKSPACE / ADMIN</small></div></div><div className="pc-header-right"><span className="pc-status"><i /> Superadmin access</span><label className="pc-theme">◐ <select aria-label="Color theme" value={theme} onChange={(e) => { setTheme(e.target.value as Theme); window.localStorage.setItem("prompt-studio-theme", e.target.value); }}><option value="system">System</option><option value="light">Light</option><option value="dark">Dark</option></select></label></div></header>
    <div className="pc-layout"><aside className="pc-sidebar"><div className="pc-side-title">WORKSPACE</div><div className="pc-side-active"><span>▦</span> Prompt chains <b>{chains.length}</b></div><div className="pc-side-note">Build repeatable AI workflows, one step at a time.</div><div className="pc-side-footer"><span className="pc-avatar">A</span><div><strong>Admin workspace</strong><small>Superadmin</small></div><span className="pc-dots">···</span></div></aside>
    <main className="pc-main"><div className="pc-eyebrow">AUTOMATION / PROMPT CHAINS</div><div className="pc-heading"><div><h1>Prompt chains</h1><p>Compose steps, connect their outputs, and create something new.</p></div><span className="pc-beta">✦&nbsp; CHAIN BUILDER</span></div>
      {loadError && <div className="pc-alert">Couldn’t load prompt-chain data: {loadError}. Apply the Supabase migration in <code>supabase/migrations</code> first.</div>}
      <div className="pc-tabs"><button className={tab === "builder" ? "active" : ""} onClick={() => setTab("builder")}>⌘&nbsp; Builder</button><button className={tab === "media" ? "active" : ""} onClick={() => setTab("media")}>▧&nbsp; Generated media <span>{chainRuns.length}</span></button></div>
      {tab === "builder" ? <div className="pc-workspace"><section className="pc-panel pc-chain-list"><div className="pc-panel-head"><div><h2>Your chains</h2><p>{chains.length} workflow{chains.length === 1 ? "" : "s"}</p></div></div>{chains.map((chain) => <button key={chain.id} className={`pc-chain-item ${chain.id === selectedId ? "selected" : ""}`} onClick={() => changeSelection(chain.id)}><span className="pc-chain-glyph">⌘</span><span><strong>{chain.name}</strong><small>{steps.filter((step) => step.prompt_chain_id === chain.id).length} steps</small></span><span className="pc-chevron">›</span></button>)}{!chains.length && <div className="pc-empty-small">No chains yet. Create your first workflow below.</div>}
        <form className="pc-create-form" onSubmit={addChain}><div className="pc-label">NEW PROMPT CHAIN</div><input required placeholder="e.g. Funny caption maker" value={chainName} onChange={(e) => setChainName(e.target.value)} /><textarea placeholder="What should this chain do?" rows={2} value={chainDescription} onChange={(e) => setChainDescription(e.target.value)} /><button className="pc-primary" disabled={busy}>＋&nbsp; Create chain</button></form></section>
        <section className="pc-editor"><div className="pc-panel pc-chain-details"><div className="pc-detail-top"><div><div className="pc-label">CHAIN DETAILS</div><p>Give this workflow a clear name and purpose.</p></div>{selected && <button className="pc-delete-text" onClick={deleteChain} disabled={busy}>Delete chain</button>}</div>{selected ? <div className="pc-detail-fields"><label>Chain name<input value={chainName} onChange={(e) => setChainName(e.target.value)} /></label><label>Description<input value={chainDescription} onChange={(e) => setChainDescription(e.target.value)} placeholder="Describe what this workflow creates" /></label><button className="pc-outline" onClick={saveChain} disabled={busy}>Save changes</button></div> : <div className="pc-empty">Create a prompt chain to start building.</div>}</div>
          <div className="pc-steps-heading"><div><div className="pc-label">THE WORKFLOW</div><h2>Steps <span>{chainSteps.length}</span></h2></div><p>Each step can use the output from the previous one.</p></div>
          <div className="pc-steps">{chainSteps.map((step, index) => <div className="pc-step" key={step.id}><div className="pc-step-top"><div className="pc-step-count">{String(index + 1).padStart(2, "0")}</div><label className="pc-step-name">STEP NAME<input value={step.name ?? ""} onChange={(e) => setSteps(steps.map((item) => item.id === step.id ? { ...item, name: e.target.value } : item))} onBlur={(e) => updateStep(step, { name: e.target.value })} /></label><span className="pc-step-actions"><button title="Move up" disabled={index === 0 || busy} onClick={() => moveStep(index, -1)}>↑</button><button title="Move down" disabled={index === chainSteps.length - 1 || busy} onClick={() => moveStep(index, 1)}>↓</button><button title="Delete step" onClick={() => removeStep(step)}>×</button></span></div><div className="pc-step-input">{index === 0 ? <span>◉ &nbsp; User input</span> : <span>↳ &nbsp; Output from step {index}</span>}<span>→&nbsp; Text</span></div><textarea className="pc-prompt" aria-label={`Prompt for ${step.name}`} value={step.prompt} onChange={(e) => setSteps(steps.map((item) => item.id === step.id ? { ...item, prompt: e.target.value } : item))} onBlur={(e) => updateStep(step, { prompt: e.target.value })} rows={3} /></div>)}{!chainSteps.length && selected && <div className="pc-empty">No steps yet. Add the first instruction below.</div>}{chainSteps.length > 0 && <div className="pc-connector" />}</div>
          {selected && <form className="pc-add-step" onSubmit={addStep}><div className="pc-add-step-title"><span className="pc-plus">＋</span><div><strong>Add a step</strong><small>Turn the previous output into the next useful thing.</small></div></div><input placeholder="Step name (optional)" value={stepName} onChange={(e) => setStepName(e.target.value)} /><textarea required placeholder="Write an instruction. Use {{input}} for the original input and {{previous}} for the previous step’s result." rows={3} value={stepPrompt} onChange={(e) => setStepPrompt(e.target.value)} /><button className="pc-outline" disabled={busy}>＋&nbsp; Add step</button></form>}
          {selected && <form className="pc-run" onSubmit={runChain}><div><span className="pc-play">▶</span><div><strong>Run this chain</strong><small>Start with text or an image.</small><select className="pc-template" aria-label="Meme template" value={template} onChange={(e) => setTemplate(e.target.value)}><option value="drake">Drake template</option><option value="distracted">Distracted Boyfriend</option><option value="onedoesnot">One Does Not Simply</option></select></div></div><div className="pc-run-input"><textarea value={input} onChange={(e) => setInput(e.target.value)} placeholder="Describe the input to start with…" rows={2} /><label className="pc-image-upload">▧&nbsp; {imageInput ? imageInput.name : "Attach an image"}<input type="file" accept="image/png,image/jpeg,image/webp" onChange={(e) => { const file = e.target.files?.[0]; if (!file) return; if (file.size > 3 * 1024 * 1024) { setMessage("Image must be smaller than 3 MB."); return; } const reader = new FileReader(); reader.onload = () => setImageInput({ data: String(reader.result), name: file.name }); reader.readAsDataURL(file); }} /></label>{imageInput && <button type="button" className="pc-clear-image" onClick={() => setImageInput(null)}>Remove image</button>}</div><button className="pc-primary pc-run-button" disabled={busy || !chainSteps.length || (!input.trim() && !imageInput)}>{busy ? "Running…" : "▶  Run chain"}</button></form>}
        </section></div> : <section className="pc-panel pc-media"><div className="pc-panel-head"><div><h2>Generated media</h2><p>Outputs created by {selected?.name ?? "this chain"}.</p></div></div>{chainRuns.map((run) => <article className="pc-run-card" key={run.id}><div><span className="pc-run-icon">✦</span><div><strong>{new Date(run.created_at).toLocaleString()}</strong><small>{run.status === "completed" ? "Completed" : run.status}</small></div></div>{run.generated_media && <div className="pc-meme-preview"><img src={`/memes/${run.generated_media.template}.jpg`} alt="Generated meme" /><span className="pc-meme-top">{run.generated_media.top_text}</span><span className="pc-meme-bottom">{run.generated_media.bottom_text}</span></div>}<div className="pc-run-content"><label>INPUT</label><p>{run.input_text}</p><label>CHAIN OUTPUT</label><pre>{run.output_text}</pre></div></article>)}{!chainRuns.length && <div className="pc-empty pc-media-empty"><span>▧</span><strong>No generated media yet</strong><p>Run this chain to save its output here.</p></div>}</section>}
      {message && <div className={`pc-toast ${message.toLowerCase().includes("error") || message.toLowerCase().includes("could not") ? "error" : ""}`}>{message}<button onClick={() => setMessage("")}>×</button></div>}
      <footer className="pc-footer"><span>Prompt Studio <i>·</i> Admin tools</span><span>Changes save directly to Supabase</span></footer>
    </main></div>
  </div>;
}
