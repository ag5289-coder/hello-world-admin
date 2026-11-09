# Prompt Studio setup

Prompt Studio lives in the `hello-world-admin` Next.js project at `/prompt_chains`.

## Admin screens

The admin navigation includes profiles/users, votes, prompt chains and steps, prompt-chain mix, terms, generated media, generation requests, AI generation examples, LLM models/providers/responses, allowed signup domains, and whitelisted email addresses. New management tables are created by `supabase/migrations/202611080001_admin_resources.sql`; apply it after the prompt-chain migration if it has not already been applied. The admin checks `profiles.is_superadmin`, and the new tables use matching superadmin-only RLS policies.

LLM provider records store the name of a Vercel environment variable, not an API secret. Provider secrets should stay in Vercel environment variables.

## Supabase

Apply `supabase/migrations/202611070001_prompt_chain_studio.sql` to the Supabase project connected to this admin app. The migration creates or extends `prompt_chains`, `prompt_chain_steps`, and `prompt_chain_runs`, adds the ordered-step RPC, and limits row access to signed-in profiles whose `is_superadmin` value is true. The admin route also checks `profiles.is_superadmin` on the server before rendering.

Confirm the existing `prompt_chain_steps` table uses `id` as a UUID and that `prompt_chains.id` is a UUID before applying this migration. The repository did not include the current Supabase schema, so existing database columns could not be inspected here.

## Environment

Keep the admin app's existing Supabase URL and anon key configured in Vercel and the local `.env.local`. Add `GEMINI_API_KEY` to the admin app's Vercel environment variables and `.env.local`; the key is read only by the server route. Running a chain executes its text and optional image input through each ordered Gemini step, then asks Gemini for a final caption pair and inserts a meme into the existing `generations` table. The meme also appears in the generated-media panel and the existing site feed.

Supported chain placeholders are `{{input}}` and `{{previous}}`. The first step can receive a text input, an image (PNG, JPEG, or WebP, up to 3 MB), or both. Images are processed in memory and their bytes are not retained in run history.
