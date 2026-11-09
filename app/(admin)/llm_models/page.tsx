import { createClient } from "@/lib/supabase/server";
import RecordManager, { type RecordField } from "../_components/RecordManager";

export const dynamic = "force-dynamic";

export default async function ModelsPage() {
  const supabase = await createClient();
  const [{ data: rows, error }, { data: providers }] = await Promise.all([
    supabase.from("llm_models").select("*").order("created_at", { ascending: false }),
    supabase.from("llm_providers").select("id, name"),
  ]);
  const fields: RecordField[] = [
    { key: "name", label: "Display name", required: true },
    { key: "provider_id", label: "Provider", type: "select", required: true, options: (providers ?? []).map((provider) => ({ label: provider.name, value: provider.id })) },
    { key: "model_id", label: "Model identifier", required: true },
    { key: "description", label: "Description", type: "textarea" },
    { key: "default_parameters", label: "Default parameters (JSON)", type: "json" },
    { key: "is_active", label: "Enabled", type: "boolean" },
  ];
  return <RecordManager table="llm_models" title="LLM models" fields={fields} template={{ name: "", provider_id: "", model_id: "", description: "", default_parameters: {}, is_active: true }} initialRows={(rows ?? []) as Record<string, unknown>[] & { id: string }[]} loadError={error?.message ?? null} />;
}
