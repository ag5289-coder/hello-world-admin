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
        <main className="admin-page">
            <div className="admin-page-heading"><div><p className="admin-eyebrow">COMMUNITY CONTENT</p><h1>Generated media</h1><p className="admin-page-subtitle">Review and manage media created in the app.</p></div><span className="admin-page-count">{generations?.length ?? 0} items</span></div>
            {error && <div className="admin-record-alert">Could not load generated media: {error.message}</div>}
            <CreateForm />
            <div className="admin-media-list">
                {generations?.map((g) => (
                    <div key={g.id} className="admin-media-card">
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
