import AdminResourcePage from "../_components/AdminResourcePage";

export const dynamic = "force-dynamic";

export default function WhitelistedEmailsPage() {
  return <AdminResourcePage table="whitelisted_emails" title="Whitelisted email addresses" fields={[
    { key: "email", label: "Email address", required: true },
    { key: "note", label: "Note" },
    { key: "is_active", label: "Enabled", type: "boolean" },
  ]} template={{ email: "", note: "", is_active: true }} />;
}
