"use client";

import { useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

export type RecordField = {
  key: string;
  label: string;
  type?: "text" | "textarea" | "boolean" | "json" | "select";
  required?: boolean;
  options?: { label: string; value: string }[];
};

type RecordRow = Record<string, unknown> & { id: string };

export default function RecordManager({
  table,
  title,
  fields,
  initialRows,
  loadError,
  template,
}: {
  table: string;
  title: string;
  fields: RecordField[];
  initialRows: RecordRow[];
  loadError: string | null;
  template: Record<string, unknown>;
}) {
  const supabase = useMemo(() => createClient(), []);
  const [rows, setRows] = useState(initialRows);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draft, setDraft] = useState<Record<string, unknown>>(template);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");

  function startCreate() {
    setEditingId("new");
    setDraft({ ...template });
    setMessage("");
  }

  function startEdit(row: RecordRow) {
    setEditingId(row.id);
    setDraft(Object.fromEntries(fields.map((field) => [field.key, row[field.key] ?? (field.type === "boolean" ? false : "")])));
    setMessage("");
  }

  async function saveRecord(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setMessage("");
    const payload: Record<string, unknown> = {};
    try {
      for (const field of fields) {
        const value = draft[field.key];
        if (field.required && (value === null || value === undefined || value === "")) throw new Error(`${field.label} is required.`);
        if (field.type === "json" && typeof value === "string" && value.trim()) payload[field.key] = JSON.parse(value);
        else payload[field.key] = value === "" ? null : value;
      }
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Please check the values and try again.");
      setBusy(false);
      return;
    }

    const query = editingId === "new"
      ? supabase.from(table).insert(payload).select("*").single()
      : supabase.from(table).update(payload).eq("id", editingId).select("*").single();
    const { data, error } = await query;
    if (error) setMessage(error.message);
    else if (data) {
      setRows(editingId === "new" ? [data as RecordRow, ...rows] : rows.map((row) => row.id === editingId ? data as RecordRow : row));
      setEditingId(null);
      setMessage("Saved.");
    }
    setBusy(false);
  }

  async function deleteRecord(row: RecordRow) {
    if (!window.confirm(`Delete this ${title.toLowerCase()} record?`)) return;
    setBusy(true);
    const { error } = await supabase.from(table).delete().eq("id", row.id);
    if (error) setMessage(error.message);
    else { setRows(rows.filter((item) => item.id !== row.id)); setMessage("Deleted."); }
    setBusy(false);
  }

  return <main className="admin-records">
    <div className="admin-records-heading"><div><h1>{title}</h1><p>{rows.length} record{rows.length === 1 ? "" : "s"}</p></div><button className="admin-record-primary" onClick={startCreate}>＋ Add record</button></div>
    {loadError && <div className="admin-record-alert">Could not load <code>{table}</code>: {loadError}</div>}
    {message && <div className="admin-record-message">{message}</div>}
    {editingId && <form className="admin-record-form" onSubmit={saveRecord}><div className="admin-record-form-title">{editingId === "new" ? "New record" : "Edit record"}<button type="button" onClick={() => setEditingId(null)}>Cancel</button></div><div className="admin-record-fields">{fields.map((field) => <label key={field.key}>{field.label}{field.type === "boolean" ? <input type="checkbox" checked={Boolean(draft[field.key])} onChange={(event) => setDraft({ ...draft, [field.key]: event.target.checked })} /> : field.type === "select" ? <select required={field.required} value={String(draft[field.key] ?? "")} onChange={(event) => setDraft({ ...draft, [field.key]: event.target.value })}><option value="">Choose…</option>{field.options?.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select> : field.type === "textarea" || field.type === "json" ? <textarea required={field.required} rows={field.type === "json" ? 5 : 3} value={typeof draft[field.key] === "string" ? draft[field.key] as string : JSON.stringify(draft[field.key] ?? "", null, 2)} onChange={(event) => setDraft({ ...draft, [field.key]: event.target.value })} placeholder={field.type === "json" ? "{}" : ""} /> : <input required={field.required} value={String(draft[field.key] ?? "")} onChange={(event) => setDraft({ ...draft, [field.key]: event.target.value })} />}</label>)}</div>{message && <p className="admin-record-error">{message}</p>}<button className="admin-record-primary" disabled={busy}>{busy ? "Saving…" : "Save"}</button></form>}
    <div className="admin-record-list">{rows.map((row) => <article className="admin-record-card" key={row.id}><div className="admin-record-card-head"><strong>{String(row.name ?? row.domain ?? row.email ?? row.model_id ?? row.slug ?? row.term ?? row.id)}</strong><span><button onClick={() => startEdit(row)}>Edit</button><button className="admin-record-delete" onClick={() => deleteRecord(row)} disabled={busy}>Delete</button></span></div><dl>{fields.map((field) => <div key={field.key}><dt>{field.label}</dt><dd>{typeof row[field.key] === "boolean" ? (row[field.key] ? "Yes" : "No") : typeof row[field.key] === "object" && row[field.key] !== null ? JSON.stringify(row[field.key]) : String(row[field.key] ?? "—")}</dd></div>)}</dl></article>)}</div>
    {!rows.length && !loadError && !editingId && <p className="admin-record-empty">No records yet. Use the button above to add one.</p>}
  </main>;
}
