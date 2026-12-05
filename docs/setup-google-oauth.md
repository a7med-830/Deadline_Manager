# Google sign-in setup (Supabase + Google Cloud)

Project ref: `ezzzuujjphayjdyystnl`
Supabase callback URL: `https://ezzzuujjphayjdyystnl.supabase.co/auth/v1/callback`

Do this once. Never paste the Google client secret into the app, this doc, or git —
it only goes into the Supabase dashboard.

## 1. Google Cloud Console

1. Open <https://console.cloud.google.com/> and select (or create) a project.
2. Go to **APIs & Services → OAuth consent screen**.
   - User type: **External**.
   - App name: `Deadlines`, user support email: your email.
   - Scopes: the defaults (`openid`, `email`, `profile`) are enough. Do not add
     sensitive scopes.
   - While the app is in **Testing**, add both Google accounts under **Test users**:
     `a2006830@gmail.com` and `crbank830@gmail.com`.
3. Go to **APIs & Services → Credentials → Create credentials → OAuth client ID**.
   - Application type: **Web application**.
   - Name: `Deadlines web`.
   - **Authorised redirect URIs**: add exactly
     `https://ezzzuujjphayjdyystnl.supabase.co/auth/v1/callback`
   - You do **not** need Authorised JavaScript origins for the Supabase server flow.
4. Copy the **Client ID** and **Client secret**.

## 2. Supabase dashboard

1. **Authentication → Providers → Google**: enable it, paste the Client ID and
   Client secret, save.
2. **Authentication → URL Configuration**:
   - **Site URL**: `http://localhost:5173` for now.
   - **Redirect URLs** (one per line):
     - `http://localhost:5173/**`
     - `https://<your-vercel-domain>/**` (add once Vercel assigns the domain)
3. **Authentication → Providers → Email**: keep **Enable email provider** on
   (magic links use it). Email confirmations can stay on; it does not affect
   OAuth or magic-link sign-in.
4. Optional: **Authentication → Rate Limits** — the built-in email sender is
   limited to a few messages per hour. For repeated magic-link testing, configure
   custom SMTP later.

## 3. Verify

1. Run the app: `npm run dev`.
2. Open <http://localhost:5173>.
3. Click **Continue with Google** → choose a test account → you should land back
   on the app signed in.
4. Click **Continue with email** → enter one of the two addresses → open the
   emailed link in the same browser → you should be signed in.

If Google returns `redirect_uri_mismatch`, the Google Cloud redirect URI does not
match step 1.3 exactly. If you return to the app signed out, add the current
origin and `/**` to Supabase Redirect URLs.
