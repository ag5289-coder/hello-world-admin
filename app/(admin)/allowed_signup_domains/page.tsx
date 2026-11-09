import AdminResourcePage from "../_components/AdminResourcePage";

export const dynamic = "force-dynamic";

export default function AllowedSignupDomainsPage() {
  return <AdminResourcePage table="allowed_signup_domains" title="Allowed signup domains" fields={[
    { key: "domain", label: "Domain (example.com)", required: true },
    { key: "is_active", label: "Enabled", type: "boolean" },
  ]} template={{ domain: "", is_active: true }} />;
}
