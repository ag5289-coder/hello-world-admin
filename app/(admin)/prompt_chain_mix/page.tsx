import { createClient } from "@/lib/supabase/server";
import JsonRowsEditor from "../_components/JsonRowsEditor";

export const dynamic = "force-dynamic";

export default async function Page() {
    const supabase = await createClient();
    const { data: rows, error } = await supabase.from("prompt_chain_mix").select("*");
    return <JsonRowsEditor table="prompt_chain_mix" rows={(rows ?? []) as Record<string, unknown>[] & { id: string }[]} error={error?.message ?? null} />;
}
