import { createClient } from "@/lib/supabase/server";

export default async function UsersPage() {
  const { data: profiles, error } = await (await createClient())
    .from("profiles")
    .select("id, first_name, last_name, is_superadmin, avatar_url")
    .order("first_name");

  return <main className="admin-page">
    <div className="admin-page-heading"><div><p className="admin-eyebrow">COMMUNITY</p><h1>Users</h1><p className="admin-page-subtitle">Profiles and access levels for this workspace.</p></div><span className="admin-page-count">{profiles?.length ?? 0} profiles</span></div>
    {error && <div className="admin-record-alert">Could not load users: {error.message}</div>}
    <section className="admin-panel"><div className="admin-panel-heading"><div><h2>All profiles</h2><p>Superadmin access is marked for each account.</p></div></div>
      <div className="admin-table-scroll"><table className="admin-table admin-users-table"><thead><tr><th>Profile</th><th>First name</th><th>Last name</th><th>Access</th><th>Profile ID</th></tr></thead><tbody>
        {profiles?.map((profile) => <tr key={profile.id}>
          <td>{profile.avatar_url ? <img className="admin-user-photo" src={profile.avatar_url} alt="" width={32} height={32} /> : <span className="admin-mini-avatar">{(profile.first_name || "U").slice(0, 1).toUpperCase()}</span>}</td>
          <td>{profile.first_name || "—"}</td><td>{profile.last_name || "—"}</td>
          <td><span className={`admin-access-badge${profile.is_superadmin ? " is-admin" : ""}`}><i />{profile.is_superadmin ? "Superadmin" : "Member"}</span></td>
          <td><code className="admin-id-chip">{profile.id.slice(0, 8)}</code></td>
        </tr>)}
      </tbody></table></div>
      {!profiles?.length && !error && <div className="admin-empty-state"><span>◉</span><strong>No profiles found</strong><p>Profiles will appear here after users sign in.</p></div>}
    </section>
  </main>;
}
