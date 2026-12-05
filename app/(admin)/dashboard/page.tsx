import { createClient } from "@/lib/supabase/server";

export default async function DashboardPage() {
  const supabase = await createClient();
  const [
    { count: userCount, error: usersError },
    { count: mediaCount, error: mediaError },
    { count: voteCount, error: votesError },
    { data: generations, error: generationsError },
    { data: votes, error: voteRowsError },
    { data: profiles, error: profilesError },
  ] = await Promise.all([
    supabase.from("profiles").select("*", { count: "exact", head: true }),
    supabase.from("generations").select("*", { count: "exact", head: true }),
    supabase.from("votes").select("*", { count: "exact", head: true }),
    supabase.from("generations").select("id, prompt, template, user_id"),
    supabase.from("votes").select("generation_id, value"),
    supabase.from("profiles").select("id, first_name, last_name"),
  ]);

  const scoreByGeneration = new Map<string, number>();
  votes?.forEach((vote) => scoreByGeneration.set(vote.generation_id, (scoreByGeneration.get(vote.generation_id) ?? 0) + vote.value));
  const topMedia = generations?.map((generation) => ({ ...generation, score: scoreByGeneration.get(generation.id) ?? 0 })).sort((a, b) => b.score - a.score)[0];
  const mediaByUser = new Map<string, number>();
  generations?.forEach((generation) => mediaByUser.set(generation.user_id, (mediaByUser.get(generation.user_id) ?? 0) + 1));
  const topCreatorId = [...mediaByUser.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  const topCreator = profiles?.find((profile) => profile.id === topCreatorId);
  const templateCounts = new Map<string, number>();
  generations?.forEach((generation) => templateCounts.set(generation.template, (templateCounts.get(generation.template) ?? 0) + 1));
  const favoriteTemplate = [...templateCounts.entries()].sort((a, b) => b[1] - a[1])[0];
  const upvotes = votes?.filter((vote) => vote.value === 1).length ?? 0;
  const downvotes = votes?.filter((vote) => vote.value === -1).length ?? 0;
  const errors = [usersError, mediaError, votesError, generationsError, voteRowsError, profilesError];

  return <main className="admin-page">
    <div className="admin-page-heading"><div><p className="admin-eyebrow">WORKSPACE OVERVIEW</p><h1>Dashboard</h1><p className="admin-page-subtitle">A quick read on community activity and generated media.</p></div><span className="admin-page-count">Live database snapshot</span></div>
    {errors.some(Boolean) && <div className="admin-record-alert">Some dashboard data could not be loaded. Check table permissions and schema.</div>}
    <section className="admin-stat-grid admin-dashboard-stats">
      <div className="admin-stat-card"><span className="admin-stat-icon neutral">◉</span><div><p>Registered users</p><strong>{userCount ?? 0}</strong></div><small>Profiles in the workspace</small></div>
      <div className="admin-stat-card"><span className="admin-stat-icon neutral">▧</span><div><p>Generated media</p><strong>{mediaCount ?? 0}</strong></div><small>Items created by the community</small></div>
      <div className="admin-stat-card"><span className="admin-stat-icon positive">↑</span><div><p>Upvote ratio</p><strong>{voteCount ? Math.round((upvotes / voteCount) * 100) : 0}%</strong></div><small>{voteCount ?? 0} total ratings</small></div>
      <div className="admin-stat-card"><span className="admin-stat-icon negative">↓</span><div><p>Downvotes</p><strong>{downvotes}</strong></div><small>Ratings to keep an eye on</small></div>
    </section>
    <section className="admin-insight-grid">
      <article className="admin-insight-card"><span className="admin-insight-label">TOP RATED MEDIA</span><strong>{topMedia?.prompt || topMedia?.template || "No media yet"}</strong><p>{topMedia ? `Net score ${topMedia.score > 0 ? "+" : ""}${topMedia.score}` : "Generated media will show here."}</p></article>
      <article className="admin-insight-card"><span className="admin-insight-label">MOST ACTIVE CREATOR</span><strong>{topCreator ? [topCreator.first_name, topCreator.last_name].filter(Boolean).join(" ") || "Community member" : "No creators yet"}</strong><p>{topCreator ? `${mediaByUser.get(topCreatorId!) ?? 0} generated items` : "Creator activity will show here."}</p></article>
      <article className="admin-insight-card"><span className="admin-insight-label">FAVORITE TEMPLATE</span><strong>{favoriteTemplate?.[0] ?? "No template data"}</strong><p>{favoriteTemplate ? `${favoriteTemplate[1]} generations` : "Template use will show here."}</p></article>
      <article className="admin-insight-card"><span className="admin-insight-label">VOTE BALANCE</span><strong>{upvotes} up · {downvotes} down</strong><p>{upvotes + downvotes ? `${Math.round((upvotes / (upvotes + downvotes)) * 100)}% positive ratings` : "No ratings yet."}</p></article>
    </section>
  </main>;
}
