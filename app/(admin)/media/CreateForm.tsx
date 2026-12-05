"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

const templates = ["drake", "distracted", "onedoesnot", "button"] as const;

export default function CreateForm() {
  const router = useRouter();
  const [template, setTemplate] = useState<(typeof templates)[number]>("drake");
  const [prompt, setPrompt] = useState("");
  const [topText, setTopText] = useState("");
  const [bottomText, setBottomText] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);

  async function createMedia(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");

    const supabase = createClient();
    const { data: { user }, error: userError } = await supabase.auth.getUser();
    if (userError || !user) {
      setMessage("Your admin session expired. Sign in again and retry.");
      setBusy(false);
      return;
    }

    const { error } = await supabase.from("generations").insert({
      user_id: user.id,
      template,
      prompt: prompt.trim(),
      top_text: topText.trim(),
      bottom_text: bottomText.trim(),
    });

    if (error) setMessage(`Could not create media: ${error.message}`);
    else {
      setPrompt("");
      setTopText("");
      setBottomText("");
      setMessage("Media created.");
      router.refresh();
    }
    setBusy(false);
  }

  return (
    <form className="admin-record-form" onSubmit={createMedia}>
      <div className="admin-record-form-title">Create meme media</div>
      <div className="admin-record-fields">
        <label>Template
          <select value={template} onChange={(event) => setTemplate(event.target.value as (typeof templates)[number])}>
            {templates.map((item) => <option key={item} value={item}>{item}</option>)}
          </select>
        </label>
        <label>Generation prompt
          <input required value={prompt} onChange={(event) => setPrompt(event.target.value)} />
        </label>
        <label>Top caption
          <input required value={topText} onChange={(event) => setTopText(event.target.value)} />
        </label>
        <label>Bottom caption
          <input required value={bottomText} onChange={(event) => setBottomText(event.target.value)} />
        </label>
      </div>
      {message && <p className={message.startsWith("Could not") || message.includes("expired") ? "admin-record-error" : "admin-record-message"}>{message}</p>}
      <button className="admin-record-primary" disabled={busy}>{busy ? "Creating…" : "Create media"}</button>
    </form>
  );
}
