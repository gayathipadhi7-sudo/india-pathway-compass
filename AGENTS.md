<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- AI calls go through `src/lib/ai.server.ts` (`runJson` for structured results, streamed to the end). Why: one place for the model, the safety rules in `BASE_RULES` and error wording.
- Each AI result is saved as a row in `ai_reports` (`kind` + JSON `content`); its shape lives in `src/lib/reports.ts` and its prompt/schema in `REPORT_SPECS`. Why: a new result type needs no new table.
- Pages read and write the student's own rows with the browser client under RLS (`src/lib/queries.ts`); server functions are only for AI and account deletion. Why: RLS already limits every row to its owner.
- App tables reference `public.profiles(id) ON DELETE CASCADE`. Why: deleting the account removes all of a student's data.
- Opportunities are links built in `src/lib/opportunities.ts` to hosts in `ALLOWED_HOSTS`; never render AI-written vacancies, employers, salaries or URLs. Why: the owner forbids fabricated listings. Add a portal only after its URL was checked to load.
- `/api/chat` is a raw streaming route, so it verifies the bearer token itself with `userFromRequest`. Why: server-function middleware does not run on server routes.
