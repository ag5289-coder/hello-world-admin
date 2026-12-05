import { createClient } from "@/lib/supabase/server";
import DataViewer from "../_components/DataViewer";

export const dynamic = "force-dynamic";

export default async function Page() {
    const supabase = await createClient();
    const { data: rows, error } = await supabase.from("prompt_chain_steps").select("*").order("prompt_chain_id").order("step_order");
    return <DataViewer title="Prompt-chain steps" rows={(rows ?? []) as Record<string, unknown>[]} error={error?.message ?? null} />;
}
