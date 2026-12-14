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
2. Set the `GEMINI_API_KEY` in [.env.local](.env.local) to your Gemini API key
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
push messages while the app is closed still requires a trusted server-side Web
Push sender using the matching VAPID private key; the browser app does not hold
or use that private key. While the app is open, it checks for report updates
through Supabase Realtime with polling as a fallback, and can show in-app and
browser notifications when permission is granted. Settings controls each
reminder category, local reminder times, and optional notification sound.
Scheduled reminders run while the app is open; they are not a prayer-time
calculation. Reminder copy uses the Gemini key configured for the AI Coach and
falls back to varied local messages if the key or network is unavailable. On
iOS, web push generally requires opening the installed Home Screen web app on a
supported iOS version.
