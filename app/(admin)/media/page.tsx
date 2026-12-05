import { createClient } from "@/lib/supabase/server";
import DeleteButton from "./DeleteButton";
import EditForm from "./EditForm";
import CreateForm from "./CreateForm";

export const dynamic = "force-dynamic";

const TEMPLATE_SRC: Record<string, string> = {
    drake: "/memes/drake.jpg",
    distracted: "/memes/distracted.jpg",
    onedoesnot: "/memes/onedoesnot.jpg",
    button: "/memes/button.jpg",
};

export default async function MediaPage() {
    const supabase = await createClient();
    const { data: generations, error } = await supabase
        .from("generations")
        .select("id, prompt, template, top_text, bottom_text, created_at")
        .order("created_at", { ascending: false });

    return (
        <main style={{ maxWidth: 700, margin: "0 auto" }}>
            <h1 style={{ fontSize: 28, margin: "0 0 24px" }}>Media</h1>
            {error && <div className="admin-record-alert">Could not load generated media: {error.message}</div>}
            <CreateForm />
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                {generations?.map((g) => (
                    <div key={g.id} style={{ background: "white", borderRadius: 12, padding: 16 }}>
                        {TEMPLATE_SRC[g.template] && <div className="admin-meme-preview"><img src={TEMPLATE_SRC[g.template]} alt={`${g.template} meme template`} /><span className="admin-meme-top">{g.top_text}</span><span className="admin-meme-bottom">{g.bottom_text}</span></div>}
                        <EditForm generation={g} />
                        <div style={{ marginTop: 10, display: "flex", justifyContent: "flex-end" }}>
                            <DeleteButton id={g.id} />
                        </div>
                    </div>
                ))}
                {(!generations || generations.length === 0) && (
                    <p style={{ color: "#888" }}>No media yet.</p>
                )}
            </div>
        </main>
    );
}
