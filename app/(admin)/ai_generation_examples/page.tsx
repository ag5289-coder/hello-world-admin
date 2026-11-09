import AdminResourcePage from "../_components/AdminResourcePage";

export const dynamic = "force-dynamic";

export default function ExamplesPage() {
  return <AdminResourcePage table="ai_generation_examples" title="AI generation examples" fields={[
    { key: "name", label: "Name", required: true },
    { key: "prompt", label: "Input prompt", type: "textarea", required: true },
    { key: "expected_output", label: "Expected output", type: "textarea" },
    { key: "is_active", label: "Enabled", type: "boolean" },
  ]} template={{ name: "", prompt: "", expected_output: "", is_active: true }} />;
}
