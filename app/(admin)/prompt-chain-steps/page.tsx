import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function Page() {
    const supabase = await createClient();
    const { data: rows, error } = await supabase.from("prompt_chain_steps").select("*").order("prompt_chain_id").order("step_order");
    return <main className="admin-records">
        <h1>Prompt Chain Steps</h1>
        {error && <div className="admin-record-alert">Could not load prompt-chain steps: {error.message}</div>}
        <pre className="admin-json-editor" style={{ background: "white" }}>{JSON.stringify(rows ?? [], null, 2)}</pre>
    </main>;
}
