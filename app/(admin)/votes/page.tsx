import { createClient } from "@/lib/supabase/server";
import DataViewer from "../_components/DataViewer";

export const dynamic = "force-dynamic";

export default async function VotesPage() {
  const { data, error } = await (await createClient()).from("votes").select("*");
  return <DataViewer title="Votes" rows={(data ?? []) as Record<string, unknown>[]} error={error?.message ?? null} />;
}
