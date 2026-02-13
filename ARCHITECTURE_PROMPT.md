# ARCHITECTURE_PROMPT.md — Sessionmint.fun (copy/paste into Codex)

Build Sessionmint.fun as a single Next.js App Router TypeScript repo deployed ONLY via Firebase App Hosting. Use one Firebase project and one Firestore database.

Hard rules:
- Route Handlers only (app/api/**/route.ts). No Server Actions for mutations.
- All kernel endpoints return Cache-Control: no-store, max-age=0.
- Firestore-only persistence.
- Solana mainnet only.
- Phantom wallet only (Browser SDK injected + deeplink).
- Helius required for verification + webhooks.
- DexScreener only for charts.
- Autoblow only for device integration (MachineGoBrrr only).
- We are not a streaming platform: embed-only (YouTube/Twitch/Kick only). No RTMP/ingest/transcoding.
- Admin scope is intentionally small: streamer/custodian panel + kill-stream access only.

Big unlock rule (structural invariant):
- Business logic may only live in src/kernel/** and src/apps/*/policy/**.
- Route handlers, UI, adapters are thin plumbing only.

Routes:
- /machinegobrrr (admin-only; no seats)
- /streamseats (embed-only stream + seats + session state)
- /kachingornot
- /kachingstrike
- /onlykachings

Firestore namespacing:
- /apps/{appId}/state/snapshot
- /apps/{appId}/transactions/{txSig}
- /apps/{appId}/events/{eventId}
- /apps/{appId}/queue/{itemId} (machinegobrrr only)
- /apps/{appId}/panelState/{panelId} (optional)

MVP note:
- Snapshot is canonical; events are audit/debug (replay tooling is future).

Per-app streamer isolation:
- Each `appId` is its own streamer + embedded stream. No cross-app shared stream state.

State machine:
DEFAULT → ACTIVE → COOLDOWN → DEFAULT
- session state=10m (global)
- seats=60m (apps that enable seats; never machinegobrrr)
- decision windows=60s (global)
- cooldowns allowed (anti-spam / device safety; policy-defined per appId)
- transitions enforced lazily on GET /api/{appId}/state and via POST /api/{appId}/tick

Deterministic arbitration (per appId stream):
priorityTier DESC → weight DESC → timestamp ASC → sha256(eventId) ASC

Realtime:
- GET /api/{appId}/state
- GET /api/{appId}/state/stream (SSE, optional)
Use heartbeat and reconnect. Do not depend on long-lived server timers.

MVP note: Firestore client listeners or polling are acceptable; do not over-build SSE early.

Payments:
- Seats: SOL only
- Streamer/custodian panel access: SOL or $MINSTR
- Default token mint ($PUMP): pumpCmXqMfrsAkQ5r49WcJnRayYRqmXz6ae8H7H9Dfn
- $MINSTR mint: 2gWujYmBCd77Sf9gg6yMSexdPrudKpvss1yV8E71pump
All verification is server-side using Helius enhanced transactions. Client only submits txSig.

Deliverables:
- Repo scaffold enforcing module boundaries
- Kernel engine types and interfaces
- Snapshot-first Firestore transaction templates (snapshot + revision bump + idempotency + optional audit event)
- Minimal MachineGoBrrr flow end-to-end (Phantom → pay → verify → session active → SSE update → expiry)
