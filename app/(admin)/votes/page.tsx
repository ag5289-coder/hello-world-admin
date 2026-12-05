import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function VotesPage() {
  const supabase = await createClient();
  const { data: votes, error } = await supabase.from("votes").select("*").order("created_at", { ascending: false });
  const rows = votes ?? [];
  const generationIds = [...new Set(rows.map((vote) => vote.generation_id).filter(Boolean))];
  const userIds = [...new Set(rows.map((vote) => vote.user_id).filter(Boolean))];
  const [{ data: generations }, { data: profiles }] = await Promise.all([
    generationIds.length ? supabase.from("generations").select("id, prompt, template, top_text, bottom_text").in("id", generationIds) : Promise.resolve({ data: [] }),
    userIds.length ? supabase.from("profiles").select("id, first_name, last_name").in("id", userIds) : Promise.resolve({ data: [] }),
  ]);
  const generationById = new Map((generations ?? []).map((generation) => [generation.id, generation]));
  const profileById = new Map((profiles ?? []).map((profile) => [profile.id, profile]));
  const upvotes = rows.filter((vote) => vote.value === 1).length;
  const downvotes = rows.filter((vote) => vote.value === -1).length;

  return <main className="admin-page">
    <div className="admin-page-heading"><div><p className="admin-eyebrow">COMMUNITY ACTIVITY</p><h1>Votes & ratings</h1><p className="admin-page-subtitle">A clear view of how people are rating generated media.</p></div><span className="admin-page-count">{rows.length} total votes</span></div>
    {error && <div className="admin-record-alert">Could not load votes: {error.message}</div>}
    <section className="admin-stat-grid admin-vote-stats" aria-label="Vote summary">
      <div className="admin-stat-card"><span className="admin-stat-icon positive">↑</span><div><p>Upvotes</p><strong>{upvotes}</strong></div><small>Positive ratings</small></div>
      <div className="admin-stat-card"><span className="admin-stat-icon negative">↓</span><div><p>Downvotes</p><strong>{downvotes}</strong></div><small>Negative ratings</small></div>
      <div className="admin-stat-card"><span className="admin-stat-icon neutral">Σ</span><div><p>Net score</p><strong>{upvotes - downvotes > 0 ? "+" : ""}{upvotes - downvotes}</strong></div><small>Upvotes minus downvotes</small></div>
    </section>
    <section className="admin-panel">
      <div className="admin-panel-heading"><div><h2>Recent votes</h2><p>Newest ratings first, with the related media and voter.</p></div><span className="admin-panel-count">{rows.length} records</span></div>
      {rows.length ? <div className="admin-table-scroll"><table className="admin-table"><thead><tr><th>Rating</th><th>Generated media</th><th>Voter</th><th>Submitted</th><th>Vote ID</th></tr></thead><tbody>
        {rows.map((vote) => {
          const generation = generationById.get(vote.generation_id);
          const profile = profileById.get(vote.user_id);
          const voter = [profile?.first_name, profile?.last_name].filter(Boolean).join(" ");
          const positive = vote.value === 1;
          return <tr key={vote.id}>
            <td><span className={`admin-vote-badge ${positive ? "up" : "down"}`}><b>{positive ? "↑" : "↓"}</b>{positive ? "Upvote" : vote.value === -1 ? "Downvote" : `Score ${vote.value}`}</span></td>
            <td><div className="admin-vote-media"><strong>{generation?.prompt || generation?.template || "Media record"}</strong><span>{generation?.template ? `${generation.template} template` : `Generation ${String(vote.generation_id ?? "").slice(0, 8) || "unavailable"}`}{generation?.top_text ? ` · ${generation.top_text}` : ""}</span></div></td>
            <td><div className="admin-vote-voter"><span className="admin-mini-avatar">{(voter || "U").slice(0, 1).toUpperCase()}</span><span><strong>{voter || "User"}</strong><small>{String(vote.user_id ?? "").slice(0, 8) || "Unknown user"}</small></span></div></td>
            <td className="admin-date-cell">{vote.created_at ? new Intl.DateTimeFormat("en", { dateStyle: "medium", timeStyle: "short" }).format(new Date(vote.created_at)) : "—"}</td>
            <td><code className="admin-id-chip">{String(vote.id ?? "").slice(0, 8) || "—"}</code></td>
          </tr>;
        })}
      </tbody></table></div> : !error && <div className="admin-empty-state"><span>↕</span><strong>No votes yet</strong><p>Ratings will appear here as people interact with generated media.</p></div>}
    </section>
  </main>;
}
