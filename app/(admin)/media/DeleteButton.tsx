"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function DeleteButton({ id }: { id: string }) {
    const supabase = createClient();
    const router = useRouter();
    const [message, setMessage] = useState("");
    const [busy, setBusy] = useState(false);

    const handleDelete = async () => {
        if (!confirm("Delete this meme?")) return;
        setBusy(true);
        const { error } = await supabase.from("generations").delete().eq("id", id);
        if (error) setMessage(`Could not delete: ${error.message}`);
        else router.refresh();
        setBusy(false);
    };

    return (
        <>
        <button
            onClick={handleDelete}
            disabled={busy}
            style={{
                background: "#c0392b",
                color: "white",
                border: "none",
                borderRadius: 6,
                padding: "6px 14px",
                fontSize: 13,
                cursor: "pointer",
            }}
        >
            {busy ? "Deleting…" : "Delete"}
        </button>
        {message && <span className="admin-record-error" role="status">{message}</span>}
        </>
    );
}
