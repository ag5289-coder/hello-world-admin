import { createClient } from "@/lib/supabase/server";
import DataViewer from "../_components/DataViewer";

export const dynamic = "force-dynamic";

export default async function Page() {
    const supabase = await createClient();
    const { data: rows, error } = await supabase.from("generation_requests").select("*");
    return <DataViewer title="Generation requests" rows={(rows ?? []) as Record<string, unknown>[]} error={error?.message ?? null} />;
}
