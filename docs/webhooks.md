# Orbit Chat webhooks

This change adds real **server-to-server webhook delivery** to Orbit, preserving the existing credential UI and moderation. **Merging the PR alone will not deploy the backend.**

## Enable delivery

1. Merge the GitHub PR.
2. Open **Supabase Dashboard → SQL Editor** for the existing Orbit project. Run the complete SQL file [2026-12-08_webhook_delivery.sql](../supabase/2026-12-08_webhook_delivery.sql) once, after the previously installed integration and moderation migrations.
3. Deploy [supabase/functions/orbit-webhook/index.ts](../supabase/functions/orbit-webhook/index.ts) as an **Edge Function named \`orbit-webhook\`**, with JWT verification **disabled**. This is necessary because incoming requests use the private webhook token instead of a Supabase user JWT. The function validates each token in SQL.
   - Via CLI from repository root, after signing in and linking the project: \`supabase functions deploy orbit-webhook --no-verify-jwt\`
   - In Supabase Dashboard's Edge Functions area, create/deploy an \`orbit-webhook\` function using the same source and disable **Verify JWT** in its settings.
4. Supabase provides \`SUPABASE_URL\` and \`SUPABASE_SERVICE_ROLE_KEY\` to its Edge Functions. Verify these are set **only** in the function's server-side environment; never include the service key in client files.
5. In Orbit: **Server Settings → Webhooks → Create webhook**. Copy the **URL and token** from the one-time credential modal. Existing webhook credentials remain valid; their tokens cannot be retrieved again because only hashes are stored. Delete and re-create a credential if you no longer have its token.

### Test

In Windows PowerShell (replace both placeholders with your own values):

\`\`\`powershell
$uri = "https://jsjlffmpirdgrxdfwsso.supabase.co/functions/v1/orbit-webhook/WEBHOOK_ID"
$token = "WEBHOOK_SECRET"
$body = @{ content = "Hello from an Orbit webhook!" } | ConvertTo-Json
Invoke-RestMethod -Method Post -Uri $uri -Headers @{ "x-orbit-webhook-token" = $token } -ContentType "application/json" -Body $body
\`\`\`

Successful response: HTTP 201 with \`{"ok":true,"id":123}\`. A successful post shows the webhook's chosen name and **APP** badge. A revoked credential returns HTTP 401. Sending repeatedly too quickly returns HTTP 429.

### Security / limits

- Only the Edge Function can call the SQL delivery function (service-role-only RPC); secrets are hashed at rest. No service credentials are exposed in the website.
- Deleting a webhook invalidates it immediately. The webhook's owner must remain a member of the server and not be banned or timed out.
- Webhooks are restricted to **normal, non-private, writable text channels**. They cannot impersonate a member, upload attachments, or issue mass mentions.
- The database enforces blocked words, an atomic minimum one-second cooldown (or longer channel slowmode), and existing insert triggers.
- A webhook message carries its name in immutable database fields; normal users cannot forge or edit webhook attribution. Existing messages remain after deleting a webhook.
- Keep webhook URLs and tokens secret. Rotate any previously shared secret by deleting that webhook and creating a new one.
