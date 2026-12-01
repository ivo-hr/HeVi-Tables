# Setting up Tablazo online (Netlify + Supabase + Google sign-in + push)

This guide puts Tablazo online at **`https://tablazo.netlify.app`**, or the
closest free name. It assumes you have never used Netlify, Supabase or Google
Cloud. Follow the parts in order; the first time takes about **60–75
minutes**.

All the services have a free tier, and none asks for a card for what Tablazo
Tables needs.

---

## What each service does

| Service | What it is | What Tablazo uses it for |
|---|---|---|
| **Netlify** | Website host | Runs the app: its pages, its server code (Server Actions, the login callback, image processing) and its static files. |
| **Supabase** | Database, login, file storage | Stores groups, tables, entries and rankings. It also handles email and Google sign-in, stores avatars, covers and evidence photos, and runs the push-notification function. |
| **Google Cloud** | Google's developer console | Enables **"Sign in with Google"**. |

```
 Phone / laptop ──▶ Netlify (Tablazo, Next.js)
       │                   │  server code talks to ▼
       │              Supabase: Postgres + Auth + Storage + Realtime
       │                   │  new notification ▼
       └◀── Web Push ◀── Supabase Edge Function "send-push"
```

### Why deploys run inside WSL (Linux on Windows)

Petalli builds on Windows and uploads a static folder. Tablazo can't do
that, for two reasons:

* It is a Next.js app with server code. Netlify's Next.js adapter
  fails to bundle the login middleware on Windows: it mixes up `C:\` paths.
* The image library `sharp` must ship its **Linux** binary to Netlify's
  servers.

`npm run deploy` therefore still runs from PowerShell, but the build happens in
your **Ubuntu (WSL)**:

1. It copies the project to `~/.tablazo-build` inside Ubuntu.
2. It installs dependencies there.
3. It runs `netlify deploy --build`.

You never need to open Ubuntu yourself.

---

## Words you'll see

* **Terminal:** open **PowerShell** and go to the project folder:

  ```powershell
  cd C:\Users\EnriqueJuanGamboa\Documents\HeVi-Tables
  ```

* **Public values** (safe in the app and in Netlify's settings): the Supabase
  **Project URL**, the **publishable/anon key** and the **VAPID public key**.

> ### 🔐 Secrets: never put these in the app, in a `NEXT_PUBLIC_` variable, a chat or a committed file
> 1. The Supabase **secret key** (`sb_secret_…`) or **service_role** key.
> 2. The Supabase **database password**.
> 3. The Google **client secret** (`GOCSPX-…`). It only goes into Supabase (Part 4).
> 4. The **VAPID private key** and the **push webhook secret**. They only go into
>    Supabase secrets and one SQL statement (Part 6).
> 5. The **health-check secret**. It only goes into Netlify's environment
>    variables (Part 5).

---

## Before you start: write down your values

Keep a note **outside** the project folder (or in your password manager):

```
Netlify site address:     https://tablazo.netlify.app       (or what you got)
Supabase Project URL:     https://______________.supabase.co
Supabase project ref:     ______________   (the part before .supabase.co)
Supabase callback URL:    https://______________.supabase.co/auth/v1/callback
Supabase publishable key: sb_publishable_______________
Google Client ID:         ______________.apps.googleusercontent.com
Google Client secret:     (password manager only)
Database password:        (password manager only)
VAPID public key:         ______________
VAPID private key:        (password manager only)
Push webhook secret:      (password manager only)
Health-check secret:      (password manager only)
```

---

# Part 0 — One-time setup on this computer (≈5 min)

Node.js 22 is already installed inside Ubuntu (WSL) for this project. To check
it, or to set it up on another computer:

```powershell
wsl -d Ubuntu -- bash -lc "node -v"
```

It should print `v22.x`. If it doesn't, install it once inside Ubuntu:

```bash
curl -fsSL https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
. ~/.nvm/nvm.sh && nvm install 22 && nvm alias default 22
```

If your WSL distribution isn't called `Ubuntu`, set
`$env:TABLAZO_WSL_DISTRO = "<name>"` before running the `npm run …` commands.

---

# Part 1 — Create the Netlify site (≈10 min)

### 1.1 Create an account

Go to <https://app.netlify.com/signup> and sign up. GitHub or email both work.
When it offers to import a project from Git, **skip it**: the site is created
from the terminal.

### 1.2 Log in from the terminal

```powershell
npm run netlify -- login
```

A browser tab opens. Click **Authorize**. The login is stored inside Ubuntu,
so you only do this once.

### 1.3 Create the site named `tablazo`

```powershell
npm run netlify -- create tablazo
```

* If it asks for a **team**, pick yours.
* If the name is taken, Netlify picks one with a number on the end (e.g.
  `tablazo-491`). Rename it in **Project configuration → General → Change
  project name**. The site and its link stay the same.

It prints the **Site URL** (e.g. `https://tablazo.netlify.app`).
➜ Write it in your note as **Netlify site address**. The link to the site is
saved in `.netlify/state.json`. That folder is git-ignored.

Don't deploy yet: the app needs Supabase first (Parts 2–5).

---

# Part 2 — Create the Supabase project (≈15 min)

### 2.1 Account and project

1. Go to <https://supabase.com/dashboard/sign-up> and sign up.
2. Create an **organization** (`Tablazo`, Personal, **Free**).
3. Click **New project**:
   * **Project name:** `tablazo`
   * **Database password:** **Generate a password**, then copy it into your
     password manager.
   * **Region:** an EU region, e.g. **Central EU (Frankfurt)**.
   * Leave *Data API* **on**.
4. Wait 1–2 minutes for the dashboard to load.

### 2.2 Copy the public details

**Project Settings → API Keys / Data API**:

* **Project URL**, e.g. `https://abcdefghijklmnop.supabase.co`. The
  `abcdefghijklmnop` part is the **project ref**.
* **Publishable key** (`sb_publishable_…`). If only *Legacy API keys* show,
  use **anon**.
* **Don't copy** the secret / service_role key.

Your **Supabase callback URL** is the Project URL plus `/auth/v1/callback`.

### 2.3 Create the database (all migrations)

Tablazo has 20 migration files, so use the Supabase CLI that ships with the
project instead of copy-pasting them:

```powershell
npx supabase login
npx supabase link --project-ref <project-ref>
npx supabase db push
```

* `login` opens a browser tab. Approve it.
* `link` asks for the **database password** from 2.1.
* `db push` lists the migrations and asks to apply them. Answer `Y`. The
  last one is `20261201010000_tablazo_webhook_header.sql`.

Check the result: **Table Editor** should show `perfiles`, `grupos`,
`grupo_miembros`, `tablas`, `tabla_filas`, `notificaciones` and
`push_subscriptions`. None of them should be marked **RLS disabled** or
**Unrestricted**. **Storage** should show the buckets `avatars`,
`tablas_disenos` and `tabla_evidencias`.

### 2.4 Turn off email confirmation

Tablazo doesn't send confirmation emails: new accounts can be used
straight away. Supabase sends them by default, and on the free tier its
built-in sender only reaches your own team's addresses anyway.

1. **Authentication → Sign In / Providers → Email**.
2. Leave **Enable Email provider** **on**.
3. Switch **Confirm email** **off** → **Save**.

After this, signing up with email logs the person in immediately. Email
addresses aren't verified, so anyone can sign up with any address. Group
invite codes still keep groups private.

---

# Part 3 — Tell Google about Tablazo (≈15 min)

> Google's console moves menus around. If a name doesn't match, search for
> **"Google Auth Platform"** in the top bar.

### 3.1 Project

<https://console.cloud.google.com/> → project picker → **New project** →
name `Tablazo` → **Create**. Then select it in the picker.

### 3.2 Consent screen

**APIs & Services → OAuth consent screen** (or **Google Auth Platform → Get
started**):

1. **App name:** `Tablazo`. **Support email:** yours.
2. **Audience:** **External**.
3. **Contact:** your email. Accept the policy and click **Create**.
4. **Branding → Authorized domains**: add
   * `<project-ref>.supabase.co`
   * `tablazo.netlify.app` (your Netlify address, without `https://`)

   **Don't upload a logo yet.** A logo triggers a review that takes days.
5. **Audience → Test users**: add your Gmail and your friends' addresses.
   While the app is in **Testing**, only these people can sign in (up to
   100). Click **Publish app** when you want anyone to be able to sign in.
   With only the basic scopes, Google normally doesn't require a review.

### 3.3 OAuth client

**Clients → + Create client → Web application**, name `Tablazo web`:

* **Authorized JavaScript origins:**
  * `https://tablazo.netlify.app`
  * `http://localhost:3000`
* **Authorized redirect URIs:** **only** the Supabase callback URL,
  `https://<project-ref>.supabase.co/auth/v1/callback`.
  The Netlify address does **not** go here.

Click **Create**, then copy the **Client ID** into your note and the **Client
secret** straight into your password manager.

---

# Part 4 — Connect Google and URLs in Supabase (≈5 min)

### 4.1 Google provider

**Authentication → Sign In / Providers → Google** → enable it. Paste the
**Client ID** and **Client secret**, then **Save**.

### 4.2 Redirect URLs

**Authentication → URL Configuration**:

* **Site URL:** `https://tablazo.netlify.app`
* **Redirect URLs** (add each one):
  * `https://tablazo.netlify.app/**`
  * `https://*--tablazo.netlify.app/**` (preview deploys)
  * `http://localhost:3000/**`

Use the `/**` form: the app's callback carries a `?locale=…` query, which an
exact `/auth/callback` entry may not match. When the redirect isn't allowed,
Supabase silently falls back to the Site URL, and a new project's default Site
URL is `http://localhost:3000`, so Google sign-in lands on localhost.

**Save**. Keep **Allow new users to sign up** **on**.

---

# Part 5 — Give Netlify the app settings (≈5 min)

These are environment variables on the Netlify site. The `NEXT_PUBLIC_` ones
are public by design: they end up in the browser.

Generate a health-check secret first:

```powershell
node -e "console.log(require('crypto').randomBytes(32).toString('base64url'))"
```

Then run each line, replacing the `<…>` parts:

```powershell
npm run netlify -- env set NEXT_PUBLIC_SUPABASE_URL https://<project-ref>.supabase.co
npm run netlify -- env set NEXT_PUBLIC_SUPABASE_ANON_KEY <publishable-key>
npm run netlify -- env set NEXT_PUBLIC_SITE_URL https://tablazo.netlify.app
npm run netlify -- env set HEALTHCHECK_SECRET <health-check-secret>
npm run netlify -- env set NEXT_PUBLIC_LEGAL_CREATOR "Ivo (ivo-hr)"
npm run netlify -- env set NEXT_PUBLIC_LEGAL_CONTACT https://github.com/ivo-hr/HeVi-Tables/issues
npm run netlify -- env set NEXT_PUBLIC_LEGAL_REPOSITORY https://github.com/ivo-hr/HeVi-Tables
```

The VAPID public key is added in Part 6. Check the list with
`npm run netlify -- env list`.

> `NEXT_PUBLIC_*` values are baked in at **build time**. After changing one,
> deploy again (Part 7).

---

# Part 6 — Device notifications (Web Push) (≈10 min)

1. **Make the key pair** (PowerShell, in the project folder):

   ```powershell
   npm run push:keys
   ```

   Copy the **Public Key** into your note and the **Private Key** into your
   password manager.

2. **Make a webhook secret** with the same `node -e …` command as in Part 5.
   Store it in your password manager.

3. **Store the secrets in Supabase and deploy the function:**

   ```powershell
   npx supabase secrets set VAPID_SUBJECT=https://github.com/ivo-hr/HeVi-Tables VAPID_PUBLIC_KEY=<public-key> VAPID_PRIVATE_KEY=<private-key> PUSH_WEBHOOK_SECRET=<webhook-secret>
   npx supabase functions deploy send-push --no-verify-jwt --use-api
   ```

   `--no-verify-jwt` is intentional: the database calls this function, and
   the function checks the webhook secret itself.

4. **Point the database at the function.** In **SQL Editor → New query**,
   paste this, fill in both values and click **Run**:

   ```sql
   insert into private.push_delivery_config (singleton, webhook_url, webhook_secret)
   values (
     true,
     'https://<project-ref>.supabase.co/functions/v1/send-push',
     '<webhook-secret>'
   )
   on conflict (singleton) do update set
     webhook_url = excluded.webhook_url,
     webhook_secret = excluded.webhook_secret,
     updated_at = now();
   ```

5. **Give the app the public key:**

   ```powershell
   npm run netlify -- env set NEXT_PUBLIC_VAPID_PUBLIC_KEY <public-key>
   ```

On iPhone and iPad, notifications only work after **Share → Add to Home
Screen** (iOS 16.4+).

---

# Part 7 — Deploy

```powershell
npm run deploy
```

The first run takes 2–4 minutes because it installs dependencies inside
Ubuntu. At the end it prints **Production URL: https://tablazo.netlify.app**.

* **Preview without touching production:** `npm run deploy:preview` prints a
  unique `https://<id>--tablazo.netlify.app` address.
* **Try the build without uploading:** `npm run netlify -- build`.

### Make production public (first deploy only)

New Netlify sites can inherit a team setting that hides **every** deploy
behind a Netlify login: visitors get `401 Login Redirect`. To fix it:

1. **Project configuration → Access & security → Visitor access**
   (older screens: **Site protection**).
2. Under **Netlify login protection** (or *Password / SSO protection*),
   choose **Non-production deploys only** → **Save**.

Production (`https://tablazo.netlify.app`) becomes public, and preview deploys
stay visible only to your Netlify team. To change the default for future
sites, use **Team settings → Visitor access**.

### Check it

1. Open the site. The login page should show the Tablazo table mascot.
2. Create an account (email or Google), then create a group and a table, and
   add an entry with a photo.
3. **Profile → notifications → enable**, then use the test button.
4. Health check (replace the secret):

   ```powershell
   curl.exe -H "Authorization: Bearer <health-check-secret>" https://tablazo.netlify.app/api/health
   ```

   Expected: `{"ok":true,…}`. If the site sees little use, a free monitor
   (e.g. cron-job.org) calling this every 4–5 days stops the free Supabase
   project from pausing. Send the secret in the header, never in the URL.

---

## Updating later

* **Code changes:** `npm run deploy`.
* **New migration files:** `npx supabase db push`, then `npm run deploy`.
* **send-push changes:** `npx supabase functions deploy send-push --no-verify-jwt --use-api`.

## Known limits on Netlify's free tier

* **Request size:** about 6 MB per request. The app already shrinks photos to
  ≤1 MB WebP in the browser, and the server accepts at most 4 MB per original
  image.
* **Server time:** functions stop after about 10 seconds. Saving an entry with
  three photos normally takes well under that. If you ever see "Function
  timed out", try fewer photos per save.
