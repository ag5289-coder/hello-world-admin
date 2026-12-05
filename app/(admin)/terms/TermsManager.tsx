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
            <div className="admin-term-create">
                <input
                    value={newTerm}
                    onChange={(e) => setNewTerm(e.target.value)}
                    placeholder="New term"
                    className="admin-term-input"
                />
                <input
                    value={newDef}
                    onChange={(e) => setNewDef(e.target.value)}
                    placeholder="Definition"
                    className="admin-term-input"
                />
                <button onClick={handleCreate} disabled={busy} className="admin-record-primary">
                    Add term
                </button>
            </div>
            {message && <p role="status" className={message.startsWith("Could not") || message.startsWith("Enter") || message.startsWith("Term cannot") ? "admin-record-error" : "admin-record-message"}>{message}</p>}

            <div className="admin-term-list">
                {terms.map((t) => (
                    <div key={t.id} className="admin-term-card">
                        <input
                            value={t.term}
                            onChange={(e) => setTerms(terms.map((term) => term.id === t.id ? { ...term, term: e.target.value } : term))}
                            className="admin-term-input"
                        />
                        <input
                            value={t.definition ?? ""}
                            onChange={(e) => setTerms(terms.map((term) => term.id === t.id ? { ...term, definition: e.target.value } : term))}
                            className="admin-term-input"
                        />
                        <button onClick={() => handleUpdate(t)} disabled={busy} className="admin-record-primary">
                            Save
                        </button>
                        <button onClick={() => handleDelete(t.id)} disabled={busy} className="admin-term-delete">
                            Delete
                        </button>
                    </div>
                ))}
            </div>
        </div>
    );
}
