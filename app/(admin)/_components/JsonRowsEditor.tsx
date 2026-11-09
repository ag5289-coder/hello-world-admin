"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Row = Record<string, unknown> & { id: string };

export default function JsonRowsEditor({ table, rows: initialRows, error: initialError }: { table: string; rows: Row[]; error: string | null }) {
  const [rows, setRows] = useState(initialRows);
  const [editing, setEditing] = useState<string | null>(null);
  const [draft, setDraft] = useState("");
  const [message, setMessage] = useState(initialError ?? "");
  const [busy, setBusy] = useState(false);

  async function save(id: string) {
    setBusy(true); setMessage("");
    try {
      const parsed = JSON.parse(draft) as Record<string, unknown>;
      delete parsed.id;
      const { data, error } = await createClient().from(table).update(parsed).eq("id", id).select("*").single();
      if (error) throw new Error(error.message);
      setRows(rows.map((row) => row.id === id ? data as Row : row));
      setEditing(null); setMessage("Changes saved.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Enter valid JSON."); }
    setBusy(false);
  }

  return <main className="admin-records"><div className="admin-records-heading"><div><h1>Prompt chain mix</h1><p>Edit existing mix records. Changes are saved to Supabase.</p></div></div>{message && <div className={initialError ? "admin-record-alert" : "admin-record-message"}>{message}</div>}{rows.map((row) => <article className="admin-record-card" key={row.id}><div className="admin-record-card-head"><strong>{String(row.name ?? row.id)}</strong>{editing === row.id ? <span><button onClick={() => setEditing(null)}>Cancel</button><button className="admin-record-primary" disabled={busy} onClick={() => save(row.id)}>{busy ? "Saving…" : "Save"}</button></span> : <button onClick={() => { const { id, ...rest } = row; setDraft(JSON.stringify(rest, null, 2)); setEditing(id); }}>Edit JSON</button>}</div>{editing === row.id ? <textarea className="admin-json-editor" rows={14} value={draft} onChange={(event) => setDraft(event.target.value)} spellCheck={false} /> : <pre className="admin-json-view">{JSON.stringify(row, null, 2)}</pre>}</article>)}{!rows.length && !initialError && <p className="admin-record-empty">No prompt chain mix records found.</p>}</main>;
}
