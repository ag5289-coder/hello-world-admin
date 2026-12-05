import { createClient } from "@/lib/supabase/server";
import TermsManager from "./TermsManager";

export const dynamic = "force-dynamic";

export default async function TermsPage() {
    const supabase = await createClient();
    const { data: terms, error } = await supabase.from("terms").select("*").order("term");

    return (
        <main className="admin-page">
            <div className="admin-page-heading"><div><p className="admin-eyebrow">CONFIGURATION</p><h1>Terms</h1><p className="admin-page-subtitle">Manage the terms and labels used by the application.</p></div><span className="admin-page-count">{terms?.length ?? 0} terms</span></div>
            {error && <div className="admin-record-alert">Could not load terms: {error.message}</div>}
            <TermsManager initialTerms={terms ?? []} />
        </main>
    );
}
