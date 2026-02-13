## USER_INSTRUCTIONS.md (Operator Setup Guide + Dev Runbook)
SessionMint.fun (Next.js App Router) on Firebase App Hosting + Firestore. Phantom Browser SDK only. Solana mainnet only. Helius required. DexScreener only. Embed-only streaming.

This doc is for you (the operator) while Codex writes code. It covers local setup, env/secrets, deployment, and the common gotchas that leak keys or break builds.

---

## 0) What we are building (quick)
- A single Next.js app deployed on Firebase App Hosting.
- Routes in the same app:
  - `/machinegobrrr` (admin-only environment; Autoblow; ChartSync; no seats)
  - `/streamseats` (embed-only stream + seats + Session State + streamer/custodian panel)
  - `/kachingornot`, `/onlykachings`, `/kachingstrike` (kernel production-ready; UI later)
- One Firebase project + one Firestore database.
- All Firestore data is namespaced: `/apps/{appId}/...`.
- Each `appId` is its own streamer + embedded stream ("room"). Do not share stream state/config across apps.
- We are not a streaming platform: we only embed streamers from YouTube/Twitch/Kick.

---

## 1) Required local tools (Windows)
- Node.js 22.x
- Yarn (via Corepack)
- Google Cloud SDK (`gcloud`) for ADC
- Firebase CLI (run via Yarn so you do not need npm globals)

### Version checks (repo root)
```powershell
node -v
yarn -v
corepack --version
gcloud -v
yarn dlx firebase-tools --version
```

---

## 2) Local auth (ADC-only) for firebase-admin
We use Application Default Credentials (ADC). Do not use service-account JSON in the repo.

```powershell
gcloud auth application-default login
```

Firebase CLI login (local operator convenience):
```powershell
yarn dlx firebase-tools login
yarn dlx firebase-tools use <YOUR_FIREBASE_PROJECT_ID>
```

---

## 3) Local setup (Yarn only)
From repo root:
```powershell
yarn install
yarn dev
```

Note: if scripts are missing, check `package.json` and run the scripts that exist.

---

## 4) Environment variables: .env.local (explicit list)
Create `./.env.local` (never commit). Keep secrets out of `NEXT_PUBLIC_*`.

### .env.local (local-only example)
```env
# Firebase
FIREBASE_PROJECT_ID=your-project-id

# Admin auth (server-only)
ADMIN_API_KEY=replace_me
CRON_SECRET=replace_me

# Admin wallet is env-only (must never be configurable via UI)
ADMIN_WALLET=YourSolanaPubkeyHere

# Helius (server-only)
HELIUS_API_KEY=replace_me
HELIUS_WEBHOOK_AUTH_TOKEN=replace_me

# App URL (client-visible; used for Twitch embed parent= and for building callback URLs)
NEXT_PUBLIC_APP_URL=http://localhost:3000

# Phantom Portal (client-visible identifier; do not put private keys client-side)
NEXT_PUBLIC_PHANTOM_APP_ID=replace_me

# Token defaults (client-visible constants are OK)
NEXT_PUBLIC_DEFAULT_TOKEN_MINT=pumpCmXqMfrsAkQ5r49WcJnRayYRqmXz6ae8H7H9Dfn
NEXT_PUBLIC_MINSTR_MINT=2gWujYmBCd77Sf9gg6yMSexdPrudKpvss1yV8E71pump

# Autoblow (MachineGoBrrr only; server-only)
AUTOBLOW_ENABLED=false
AUTOBLOW_DEVICE_TOKEN=replace_me
```

### What NEVER goes in NEXT_PUBLIC_*
Anything secret:
- `ADMIN_API_KEY`
- `CRON_SECRET`
- `HELIUS_WEBHOOK_AUTH_TOKEN`
- `AUTOBLOW_DEVICE_TOKEN`
- any private keys

If it is secret, it must NOT be `NEXT_PUBLIC_*`.

---

## 5) Generate ADMIN_API_KEY and CRON_SECRET safely (PowerShell)
Recommended (cryptographically secure):
```powershell
$bytes = New-Object byte[] 32
[System.Security.Cryptography.RandomNumberGenerator]::Fill($bytes)
[Convert]::ToBase64String($bytes)
```

Generate twice: one for `ADMIN_API_KEY`, one for `CRON_SECRET`.

Rotation rule: if you ever paste these into a public place, rotate immediately.

---

## 6) Helius RPC URLs: which one to use where
Two forms exist:

1) Secure/custom RPC host (no API key in URL), example:
`https://your-custom-name-fast-mainnet.helius-rpc.com`
Use this server-side (clean logs; best practice).

2) Generic endpoint with `?api-key=...`, example:
`https://mainnet.helius-rpc.com/?api-key=...`
Use this server-side only if you do not have a custom host.

Gotcha: if you put a Helius API key in `NEXT_PUBLIC_*`, it becomes public. Prefer server-side verification and server-side RPC usage.

---

## 7) Phantom Portal configuration (mandatory)
Allowed Origins (no paths):
- `http://localhost:3000`
- `https://sessionmint.fun`

Redirect URLs (path-specific; add each route you use):
- `http://localhost:3000/machinegobrrr`
- `https://sessionmint.fun/machinegobrrr`
- `http://localhost:3000/streamseats`
- `https://sessionmint.fun/streamseats`
- `http://localhost:3000/kachingornot`
- `https://sessionmint.fun/kachingornot`
- `http://localhost:3000/onlykachings`
- `https://sessionmint.fun/onlykachings`
- `http://localhost:3000/kachingstrike`
- `https://sessionmint.fun/kachingstrike`

Twitch embed gotcha: Twitch embeds require a `parent=` param that matches your domain. This depends on `NEXT_PUBLIC_APP_URL`.

---

## 8) Firebase App Hosting deployment (required)
We deploy via Firebase App Hosting (not static hosting).

Initialize (once):
```powershell
yarn dlx firebase-tools init apphosting
```

Deploy:
```powershell
yarn dlx firebase-tools deploy --only apphosting
```

Secrets:
- Local: `.env.local`
- Production: Secret Manager bindings via App Hosting configuration (`apphosting.yaml`)

Do not commit secrets to git.

---

## 9) Cloud Scheduler: deterministic tick (every minute)
We do not rely on background timers in the server runtime.

Create a scheduler job:
- Method: `POST`
- URL: `https://sessionmint.fun/api/<appId>/tick`
- Header: `Authorization: Bearer <CRON_SECRET>`
- Frequency: every 1 minute

Example appIds:
- `machinegobrrr`
- `streamseats`
- `kachingornot`
- `onlykachings`
- `kachingstrike`

---

## 10) Helius webhooks: automatic ensure + inbound receiver
Admin-only ensure endpoint (server-to-server):
- `POST /api/admin/helius-webhook/ensure`
- Header: `Authorization: Bearer <ADMIN_API_KEY>`

Inbound webhook receiver:
- `POST /api/helius-webhook`
- Header: `Authorization: Bearer <HELIUS_WEBHOOK_AUTH_TOKEN>`

Gotcha: webhook deliveries can be retried/duplicated. Handlers must be idempotent (dedupe using `/apps/{appId}/transactions/{txSig}`).

---

## 11) Streaming scope (embed-only)
- We are not a streaming platform.
- Only embed from: YouTube, Twitch, Kick.
- No RTMP, no ingest, no hosting, no transcoding.

---

## 12) While Codex writes code: your checklist
Run these after each patch (when scripts exist):
```powershell
yarn typecheck
yarn lint
yarn test
yarn build
```

Scan determinism violations (reducers/policies must be pure):
```powershell
rg "Date\\.now\\(|new Date\\(|Math\\.random\\(|fetch\\(" src/kernel src/apps
```

Scan for secret leaks:
```powershell
rg "ADMIN_API_KEY|CRON_SECRET|HELIUS_WEBHOOK_AUTH_TOKEN|AUTOBLOW_DEVICE_TOKEN" -S .
rg "NEXT_PUBLIC_.*(KEY|SECRET|TOKEN)" -S .
```

Confirm Big Unlock:
- no business logic outside `src/kernel/**` and `src/apps/*/policy/**`
- Snapshot-first MVP: do not require `/apps/{appId}/locks/kernel`; rely on Firestore transactions + `snapshot.revision` + `/transactions/{txSig}`.

---

## 13) Common gotchas that break builds or leak keys
- Never commit `.env.local`.
- Never commit service-account JSON.
- Do not put secrets in `NEXT_PUBLIC_*`.
- Do not put business logic in Route Handlers or components.
- Do not call network/time/random inside reducers/policies.

---

## 14) If something fails, diagnose in this order
1) `yarn build` error output (first ~30 lines)
2) Route Handler paths are correct (`app/api/**/route.ts`)
3) Env vars present (local: `.env.local`, prod: Secret Manager)
4) Phantom Portal allowlists
5) Helius webhook auth header matches
6) Firestore permissions / ADC auth
7) Scheduler calling `/api/<appId>/tick` with `CRON_SECRET`
