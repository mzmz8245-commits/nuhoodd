<div align="center">
<img width="1200" height="475" alt="GHBanner" src="https://ai.google.dev/static/site-assets/images/share-ais-513315318.png" />
</div>

# Run and deploy your AI Studio app

This contains everything you need to run your app locally.

View your app in AI Studio: https://ai.studio/apps/e8698f88-93c1-4acd-af92-44e0bab3572f

## Run Locally

**Prerequisites:**  Node.js


1. Install dependencies:
   `npm install`
2. Set `GEMINI_API_KEY` in an ignored server-side `.env` file when using the
   local Node server. Never name it `VITE_GEMINI_API_KEY`.
3. Run the app:
   `npm run dev`

## Feedback conversations and notifications

The feedback screen reads and writes report conversations in the Supabase
`feedback_messages` table. Configure `VITE_SUPABASE_URL` and
`VITE_SUPABASE_ANON_KEY` as usual, and ensure the table's Row Level Security
policies allow the intended app users to read and write messages.

To enable browser push subscriptions, set `VITE_VAPID_PUBLIC_KEY` to the public
key for your Web Push application before building the app. The app registers
`/sw.js` and saves the browser subscription in `push_subscriptions`. Sending
push messages while the app is closed uses the Supabase Edge Function at
`supabase/functions/send-push-notification`. Deploy it with
`supabase functions deploy send-push-notification`, then configure these
server-side secrets with `supabase secrets set`:

- `GEMINI_API_KEY`
- `VAPID_PUBLIC_KEY` (must match the public key used to build the app)
- `VAPID_PRIVATE_KEY`
- `VAPID_SUBJECT` (a valid `mailto:` or HTTPS contact)
- `PUSH_TRIGGER_SECRET` (a long random value used only by trusted server jobs)

Set those values in the Supabase project dashboard or CLI; do not commit them.

`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are provided to deployed Edge
Functions by Supabase. Keep the VAPID private key, Gemini key, service-role key,
and trigger secret out of the frontend and source control. The function requires
the default Supabase JWT verification plus `x-push-trigger-secret`, accepts a
category (`asr`, `worship`, `academics`, `fitness`, `routine`, `projects`, or
`motivation`) and optional language (`ar` or `en`), then generates one message
per invocation and sends it to saved subscriptions. Invoke it from a trusted
server-side scheduler with the service-role bearer token and trigger secret;
never call it from browser code. Gemini failures use varied local copy, and
subscriptions whose push service returns 404/410 are deleted. Only recognized
HTTPS push-provider endpoints are contacted.

The public VAPID key is the only VAPID value that belongs in the frontend.
Do not set `VITE_GEMINI_API_KEY`; the iOS build does not pass a Gemini secret to
Vite. The optional user-provided AI Coach key is stored in browser localStorage
and is not a confidential server-side secret; do not enter a privileged
production key there.

Capacitor IPA builds use `@capacitor/local-notifications`: the Settings button
requests native OS permission, and enabled reminder categories are scheduled
daily on-device with their current generated message, so they can fire while
the app is closed without `Notification` or `PushManager`. After changing
native plugins, run `npx cap sync ios` before building the IPA. Internal
in-app alerts and the configured sound remain active while the app is open.

While the app is open, it checks for report updates
through Supabase Realtime with polling as a fallback, and can show in-app and
browser notifications when permission is granted. Settings controls each
reminder category, local reminder times, and optional notification sound.
Scheduled reminders run while the app is open; they are not a prayer-time
calculation. These local reminder messages use the optional AI Coach key saved
on the device and fall back to varied local messages if it is unavailable. The
server-sent push function uses its separate Supabase `GEMINI_API_KEY` secret.
The Home Screen requirement applies only to browser-based web push, not local
notifications in the native IPA.
