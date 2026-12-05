"use client";

import { useState } from "react";
import { createClient } from "@/lib/supabase/client";

export default function EditForm({
                                     generation,
                                 }: {
    generation: { id: string; prompt: string; template: string; top_text: string; bottom_text: string };
}) {
    const supabase = createClient();
    const [topText, setTopText] = useState(generation.top_text);
    const [bottomText, setBottomText] = useState(generation.bottom_text);
    const [status, setStatus] = useState("");

    const handleSave = async () => {
        setStatus("Saving...");
        const { error } = await supabase
            .from("generations")
            .update({ top_text: topText, bottom_text: bottomText })
            .eq("id", generation.id);
        setStatus(error ? `Error: ${error.message}` : "Saved!");
    };

    return (
        <div className="admin-media-edit">
            <p className="admin-media-prompt">
                {generation.template} — &quot;{generation.prompt}&quot;
            </p>
            <input
                value={topText}
                onChange={(e) => setTopText(e.target.value)}
                className="admin-term-input"
                placeholder="Top text"
            />
            <input
                value={bottomText}
                onChange={(e) => setBottomText(e.target.value)}
                className="admin-term-input"
                placeholder="Bottom text"
            />
            <div className="admin-media-actions">
                <button onClick={handleSave} className="admin-record-primary">
                    Save
                </button>
                {status && <span className="admin-media-status" role="status">{status}</span>}
            </div>
        </div>
    );
}
