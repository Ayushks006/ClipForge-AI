# ClipForge AI — ₹0 Deployment Plan

This is the zero-investment beta deployment shape. It is suitable for a small
invite-only launch, not unlimited public scale.

## Architecture

| Layer | Service | Notes |
| --- | --- | --- |
| Frontend | Cloudflare Pages (`*.pages.dev`) | Build `frontend/` with `npm run build`; output `dist`. |
| Auth + database | Firebase Spark | Firebase Auth + Firestore only. Spark does not include Cloud Storage or Cloud Functions. |
| API + FFmpeg | Oracle Cloud Always Free VM | Run `deploy/oracle/docker-compose.yml` behind an HTTPS reverse proxy such as Caddy. |
| Media | VM volume for first beta, then object storage | Add signed URLs, quotas, and auto-deletion before wide public uploads. |
| AI | Gemini free tier / bring-your-own-key | Enforce shared daily credits; free quota is per Google project. |
| Domain | Free subdomains | No custom domain in v1. |

## Frontend: Cloudflare Pages

1. Connect the GitHub repository in Cloudflare Pages.
2. Root directory: `frontend`
3. Build command: `npm run build`
4. Output directory: `dist`
5. Environment variables:
   - `VITE_FIREBASE_API_KEY`
   - `VITE_FIREBASE_AUTH_DOMAIN`
   - `VITE_FIREBASE_PROJECT_ID`
   - `VITE_FIREBASE_STORAGE_BUCKET`
   - `VITE_FIREBASE_MESSAGING_SENDER_ID`
   - `VITE_FIREBASE_APP_ID`
   - `VITE_API_BASE_URL=https://YOUR_API_HOST/api/v1`
   - `VITE_APP_ENV=production`
6. Add the Pages domain to Firebase Authentication authorized domains.

`frontend/public/_redirects` provides the SPA fallback and
`frontend/public/_headers` sets basic security/cache headers.

## Backend: Oracle Always Free VM

1. Create an Always Free Ampere A1 VM in your home region.
2. Install Docker and the Compose plugin.
3. Clone the repository and create `backend/.env` from `backend/.env.example`.
4. Set production values, for example:

```dotenv
ENVIRONMENT=production
DEBUG=false
CORS_ORIGINS=https://YOUR_PROJECT.pages.dev
FRONTEND_URL=https://YOUR_PROJECT.pages.dev
FRONTEND_ACCOUNTS_URL=https://YOUR_PROJECT.pages.dev/accounts
PUBLIC_BASE_URL=https://YOUR_API_HOST
FIREBASE_PROJECT_ID=clipforge-ai-b0215
FIREBASE_CREDENTIALS_PATH=/run/secrets/firebase-service-account.json
TOKEN_ENCRYPTION_KEY=replace-with-a-fernet-key
YOUTUBE_CLIENT_ID=replace-me
YOUTUBE_CLIENT_SECRET=replace-me
YOUTUBE_REDIRECT_URI=https://YOUR_API_HOST/api/v1/auth/youtube/callback
GEMINI_API_KEY=replace-me
GEMINI_MODEL=gemini-3.8-flash
```

The backend refuses to start in production when required HTTPS URLs, CORS,
token encryption, or YouTube OAuth settings are missing.

5. Start the API:

```bash
docker compose -f deploy/oracle/docker-compose.yml up -d --build
curl http://127.0.0.1:8000/health
```

6. Put Caddy or another HTTPS reverse proxy in front of `127.0.0.1:8000`.
   A free dynamic-DNS hostname can be used for the first beta; do not expose
   the raw API over plain HTTP.
7. Register the exact YouTube redirect URI in Google Cloud Console.

## Firebase

Deploy Firestore rules after reviewing them:

```bash
firebase deploy --only firestore:rules
```

Enable Email/Password and Google sign-in in Firebase Authentication. The
backend needs Firebase Admin credentials on the VM to write server-owned
documents such as encrypted YouTube refresh tokens; keep that JSON file outside
Git and readable only by the deployment user/container.

## AI pipeline notes

- Transcription runs locally with faster-whisper (`WHISPER_MODEL=base` by
  default). The first job downloads the model into the persistent media
  volume (`HF_HOME=/app/media/.hf-cache` in Compose), so the VM needs
  internet access and a few hundred MB of free disk for that first run.
- Clip selection uses Gemini when `GEMINI_API_KEY` is set. Without a key
  (or if Gemini fails), the backend falls back to a clearly labelled
  transcript heuristic instead of fabricating scores or titles.
- Subtitles are burned into rendered clips with FFmpeg/ASS using the
  preset selected in Create Shorts.

## Beta guardrails

- Invite-only first; measure render time, disk use, Firestore reads/writes, and
  Gemini quota before opening signups.
- Cap uploads by size, duration, projects per user per day, and concurrent
  renders.
- Delete source videos after processing and expire clips automatically.
- Launch with download + YouTube connection. TikTok and Instagram publishing
  require separate platform reviews/audits.
- Do not promise unlimited AI processing on free tiers.
