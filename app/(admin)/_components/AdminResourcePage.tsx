import { createClient } from "@/lib/supabase/server";
import RecordManager, { type RecordField } from "./RecordManager";

export default async function AdminResourcePage({
  table,
  title,
  fields,
  template,
}: {
  table: string;
  title: string;
  fields: RecordField[];
  template: Record<string, unknown>;
}) {
  const supabase = await createClient();
  const { data, error } = await supabase.from(table).select("*").order("created_at", { ascending: false });
  return <RecordManager table={table} title={title} fields={fields} template={template} initialRows={(data ?? []) as Record<string, unknown>[] & { id: string }[]} loadError={error?.message ?? null} />;
}
