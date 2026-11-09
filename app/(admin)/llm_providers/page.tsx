import AdminResourcePage from "../_components/AdminResourcePage";

export const dynamic = "force-dynamic";

export default function ProvidersPage() {
  return <AdminResourcePage table="llm_providers" title="LLM providers" fields={[
    { key: "name", label: "Display name", required: true },
    { key: "slug", label: "Provider key", required: true },
    { key: "base_url", label: "API base URL" },
    { key: "api_key_env", label: "API key environment variable name", required: true },
    { key: "settings", label: "Settings (JSON)", type: "json" },
    { key: "is_active", label: "Enabled", type: "boolean" },
  ]} template={{ name: "", slug: "", base_url: "", api_key_env: "", settings: {}, is_active: true }} />;
}
