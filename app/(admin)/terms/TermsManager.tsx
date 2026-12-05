"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

type Term = { id: string; term: string; definition: string | null };

export default function TermsManager({ initialTerms }: { initialTerms: Term[] }) {
    const supabase = createClient();
    const [terms, setTerms] = useState(initialTerms);
    const [newTerm, setNewTerm] = useState("");
    const [newDef, setNewDef] = useState("");
    const [message, setMessage] = useState("");
    const [busy, setBusy] = useState(false);

    const handleCreate = async () => {
        if (!newTerm.trim()) { setMessage("Enter a term first."); return; }
        setBusy(true);
        setMessage("");
        const { data, error } = await supabase
            .from("terms")
            .insert({ term: newTerm.trim(), definition: newDef.trim() || null })
            .select()
            .single();
        if (error) setMessage(`Could not create term: ${error.message}`);
        else if (data) {
            setTerms([...terms, data]);
            setNewTerm("");
            setNewDef("");
            setMessage("Term created.");
        }
        setBusy(false);
    };

    const handleUpdate = async (term: Term) => {
        if (!term.term.trim()) { setMessage("Term cannot be empty."); return; }
        setBusy(true);
        setMessage("");
        const { error } = await supabase.from("terms").update({ term: term.term.trim(), definition: term.definition?.trim() || null }).eq("id", term.id);
        setMessage(error ? `Could not save term: ${error.message}` : "Term saved.");
        setBusy(false);
    };

    const handleDelete = async (id: string) => {
        if (!confirm("Delete this term?")) return;
        setBusy(true);
        const { error } = await supabase.from("terms").delete().eq("id", id);
        if (error) setMessage(`Could not delete term: ${error.message}`);
        else { setTerms(terms.filter((t) => t.id !== id)); setMessage("Term deleted."); }
        setBusy(false);
    };

    return (
        <div>
            <div style={{ background: "white", borderRadius: 12, padding: 16, marginBottom: 16 }}>
                <input
                    value={newTerm}
                    onChange={(e) => setNewTerm(e.target.value)}
                    placeholder="New term"
                    style={inputStyle}
                />
                <input
                    value={newDef}
                    onChange={(e) => setNewDef(e.target.value)}
                    placeholder="Definition"
                    style={{ ...inputStyle, marginTop: 8 }}
                />
                <button onClick={handleCreate} disabled={busy} style={{ ...btn, marginTop: 8 }}>
                    Add term
                </button>
            </div>
            {message && <p role="status" className={message.startsWith("Could not") || message.startsWith("Enter") || message.startsWith("Term cannot") ? "admin-record-error" : "admin-record-message"}>{message}</p>}

            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                {terms.map((t) => (
                    <div key={t.id} style={{ background: "white", borderRadius: 12, padding: 16 }}>
                        <input
                            value={t.term}
                            onChange={(e) => setTerms(terms.map((term) => term.id === t.id ? { ...term, term: e.target.value } : term))}
                            style={inputStyle}
                        />
                        <input
                            value={t.definition ?? ""}
                            onChange={(e) => setTerms(terms.map((term) => term.id === t.id ? { ...term, definition: e.target.value } : term))}
                            style={{ ...inputStyle, marginTop: 8 }}
                        />
                        <button onClick={() => handleUpdate(t)} disabled={busy} style={{ ...btn, marginTop: 8, marginRight: 8 }}>
                            Save
                        </button>
                        <button onClick={() => handleDelete(t.id)} disabled={busy} style={{ ...deleteBtn, marginTop: 8 }}>
                            Delete
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
}

const inputStyle: React.CSSProperties = {
    width: "100%",
    padding: "8px 10px",
    borderRadius: 8,
    border: "1px solid #ccc",
    fontSize: 14,
    boxSizing: "border-box",
};

const btn: React.CSSProperties = {
    background: "#1a1a2e",
    color: "white",
    border: "none",
    borderRadius: 6,
    padding: "6px 14px",
    fontSize: 13,
    cursor: "pointer",
};

const deleteBtn: React.CSSProperties = { ...btn, background: "#c0392b" };
