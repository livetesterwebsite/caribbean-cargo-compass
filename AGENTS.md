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
  which are enabled; `add_connector` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Prototype conventions
- Operations demo data lives in session-only API modules alongside existing mocks; do not imply durable storage or live integrations.
- Reuse shared operations screens across explicit menu routes so creation forms and lists share one query cache and workflow.
- AI label reading runs only in server functions (src/lib/*.functions.ts) via @lovable.dev/ai-gateway; account matching/flags are deterministic code against mock customers so the model only extracts text.
- Customer demo payments use the shared order/payment mocks through a dedicated API module that validates ownership and balances before updating both; the UI never collects real card details because no payment provider is connected.
- Customer pickup requests validate in a dedicated session-only API and create shared Pending orders under the fixed portal identity; retain pickup details and photos on the order so customer and staff views use the same record.
