import { createClient } from "@/lib/supabase/server";
import PromptChains from "./PromptChains";

export const dynamic = "force-dynamic";

export default async function PromptChainsPage() {
  const supabase = await createClient();
  const [{ data: chains, error: chainError }, { data: runs, error: runError }] = await Promise.all([
    supabase.from("prompt_chains").select("*").order("created_at", { ascending: false }),
    supabase.from("prompt_chain_runs").select("*").order("created_at", { ascending: false }).limit(100),
  ]);

  const { data: steps, error: stepError } = chains?.length
    ? await supabase.from("prompt_chain_steps").select("*").in("prompt_chain_id", chains.map((chain) => chain.id)).order("step_order")
    : { data: [], error: null };

  return <PromptChains initialChains={chains ?? []} initialSteps={steps ?? []} initialRuns={runs ?? []} loadError={chainError?.message ?? stepError?.message ?? runError?.message ?? null} />;
}
