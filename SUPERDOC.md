# Sessionmint.fun — SUPERDOC
Deterministic Multi‑App Kernel (Firebase App Hosting only) • Phantom only • Helius required • Solana mainnet only

> **One‑day build target:** This SuperDoc is optimized for shipping a working MVP fast **without** sacrificing determinism, idempotency, and server authority.

---

## 0) Non‑negotiables

### Platform
- **Firebase App Hosting ONLY**
- **One Firebase project + one Firestore database**
- **Firestore-only persistence**
- **Next.js App Router + Route Handlers** only: `app/api/**/route.ts`

### Solana/Web3
- **Solana mainnet only**
- **Wallet: Phantom only** (Browser SDK injected + deeplink)
- **Helius required** (RPC + Enhanced Transactions parsing + Webhooks where used)

### Streaming scope (embed-only)
- We are **not** a streaming platform.
- We only embed streamer links (no RTMP, no ingest, no hosting, no transcoding).
- Provider allowlist: **YouTube, Twitch, Kick**.

### Data sources + device
- **DexScreener only** (embed + API)
- **Autoblow only** (device integration **MachineGoBrrr only**)
- Other apps have **no device sync**

### Products / routes
- `/machinegobrrr` (admin-only environment; **no seats**)
- `/streamseats` (embed-only stream + seats + session state)
- `/kachingornot`
- `/kachingstrike`
- `/onlykachings`

### Payments
- Default token mint **$PUMP**: `pumpCmXqMfrsAkQ5r49WcJnRayYRqmXz6ae8H7H9Dfn`
- SPL token **$MINSTR** mint: `2gWujYmBCd77Sf9gg6yMSexdPrudKpvss1yV8E71pump`
- Seat purchases: **SOL only**
- Streamer/custodian panel access purchases: **SOL or $MINSTR**
- Session State purchases: SOL tiers (optional $MINSTR discount tiers if configured)

### Time / durations
- **Session State:** 10 minutes (global)
- **Seats:** 60 minutes (global; only for apps that enable seats)
- **Decision windows:** 60 seconds (global)
- **Cooldowns:** allowed for anti‑spam / device safety (policy‑defined per `appId`, not identity‑based)

---

## 1) The Big Unlock (structural invariant)

**Business logic may exist only in:**
- `src/kernel/**`  (shared deterministic engine)
- `src/apps/*/policy/**`  (per-app rules)

**Business logic is forbidden in:**
- Route handlers (`app/api/**/route.ts`)
- React components (`app/**`)
- Adapters (`src/server/**`)
- Random utils (`src/**/utils.ts`)

**All state transitions must pass through:**
Ingress → Arbiter → Reducer → Snapshot → Projections

This rule is what keeps the repo scalable and replicable across new games.

---

## 2) Architecture (one kernel, many policies)

**Kernel (shared):**
- Event definitions
- Arbiter (validate/dedupe/order)
- Pure reducer engine
- Firestore transaction adapter
- Snapshot + projections

**Policies (per app):**
- `machinegobrrr`: admin-only session/queue + device command stream (**no seats**)
- `streamseats`: embed-only stream + seats (SOL-only) + Session State (10m) + panel access lease (SOL/$MINSTR)
- `kachingornot`: seats + decision window
- `kachingstrike`: seats + group wallet mechanics (MVP scope can stub custody safely)
- `onlykachings`: per-user display/interaction rules

**Adapters (wiring only):**
- Firestore storage adapter
- Helius verification adapter
- Helius webhook adapter
- DexScreener adapter
- Autoblow adapter (**MachineGoBrrr only**)
- SSE hub (optional)

> Reducers/policies are pure. Adapters do IO.

---

## 3) Firestore model (single DB, strict namespacing)

Everything is under:

`/apps/{appId}/...`

### Per-app streamer isolation (critical)
- Each `appId` is its own streamer + embedded stream ("room").
- Stream embed URL, custodian wallet, panel access lease, arbitration, cooldowns, and scheduler ticks are scoped to `appId`.
- There is no global/shared stream across apps.

### Canonical snapshot (single source of truth)
Doc: `/apps/{appId}/state/snapshot`

Core fields (minimum):
- `schemaVersion: 1`
- `appId`
- `policyVersion`
- `revision` (monotonic)
- `mode: DEFAULT | ACTIVE | COOLDOWN`
- `layoutMode: STREAM_MAIN | STATE_MAIN`
- `activePanelId`
- `custodianWallet` (receives SOL/SPL payments; configurable by authorized panel)
- `defaultStreamUrl`
- `defaultTokenMint`
- `pricing` (seat price SOL-only; session state price tiers; optional MINSTR discounts; cooldown windows; panel access price SOL/$MINSTR)
- `config` (seatsEnabled, seatCountAllowed, streamerControlsEnabled, arbitrationDefaults)
- `seats.entries[]` (only for apps that enable seats; **never** for `machinegobrrr`)
- `activeSessionState` (nullable; 10m session-state: `startedAtMs`, `endsAtMs`, `cooldownEndsAtMs`, `txSig`, currency, amounts)

Admin wallet is **env-only** (`ADMIN_WALLET`) and must not be stored as mutable config or changed via UI.

### Event log (append-only)
Collection: `/apps/{appId}/events/{eventId}`

MVP scope:
- The event log is an **audit/debug trail**.
- The snapshot remains the **canonical source of truth**.
- Deterministic replay tooling is a **future** extension (do not block MVP on full replay infra).

Store ordering keys:
- `ordering.priorityTier` (number)
- `ordering.weight` (number)
- `ordering.timestamp` (number)
- `ordering.eventIdHash` (hex; sha256 of `eventId`)

**All replay queries must be explicitly ordered.** Never rely on default ordering.

### Deterministic arbitration (per appId stream)
Arbitration is **per `appId` stream** (each appId runs its own embedded stream and kernel).

When multiple candidates contend for the same outcome, the arbiter must sort by:

`priorityTier DESC → weight DESC → timestamp ASC → sha256(eventId) ASC`

Defaults for `priorityTier` and `weight` are set by admin; streamers may override via the panel (when they hold a valid panel access lease).

### Idempotency ledger
Doc: `/apps/{appId}/transactions/{txSig}`

Used for replay protection and audit:
- who paid
- what action
- amounts
- applied/rejected

### Lock lease (contention guard) (future/optional)
Doc: `/apps/{appId}/locks/kernel` (future)

Snapshot-first MVP does **not** require a separate lock document.
- Prefer a single Firestore transaction over `snapshot` (+ `transactions/{txSig}` when applicable) and rely on transaction retries/contention handling.
- Consider adding an explicit lock lease only if real-world contention requires a user-visible "busy" signal or strict single-writer semantics.

If implemented later:
- Fields: `holder`, `leaseExpiresAtMs`
- Acquire in transaction; reject with `409 KERNEL_BUSY` if held and not expired.

### Queue (MachineGoBrrr)
Collection: `/apps/machinegobrrr/queue/{itemId}`
Fields:
- `position` (monotonic)
- `status` (`QUEUED|ACTIVE|CONSUMED|CANCELLED`)
- `tokenMint`, `txSig`, payer, amounts

### Panel state (optional)
`/apps/{appId}/panelState/{panelId}`

---

## 4) Deterministic state machine

Modes:
- `DEFAULT`
- `ACTIVE`
- `COOLDOWN`

Transitions:
- DEFAULT → ACTIVE: verified purchase accepted
- ACTIVE → COOLDOWN: expiry (`nowMs >= endsAtMs`) or admin end
- COOLDOWN → DEFAULT: cooldown expiry

**Session State vs Seat:** A Session State is a time-bounded kernel focus state (10 minutes). Seats are separate, 60‑minute entitlements tracked in `seats.entries[]` with their own expiries; seats do not change the Session State mode.

**Lazy expiry enforcement:** every `GET /api/{appId}/state` must:
1) read snapshot
2) compute if an expiry transition is required
3) if yes, perform transition in transaction and bump `revision`
4) return current snapshot

No Firestore TTL for expiries (TTL is not timely).

---

## 5) Verification (Phantom + Helius)

### Client
- Phantom Browser SDK:
  - injected on desktop
  - deeplink on mobile
- Client submits `txSig` to server; server is authoritative.

### Server (Helius required)
For any claim:
1) `getSignatureStatuses` to confirm finalized/confirmed
2) Enhanced Transactions parsing to extract:
   - SOL transfers (`nativeTransfers`)
   - SPL transfers (`tokenTransfers`)

Verification rules:
- recipient must equal `custodianWallet`
- amount must meet configured tier
- for MINSTR: mint must equal `2gWuj...pump`
- idempotency: txSig must not exist in `/transactions/{txSig}`

Then append event + update snapshot in **one Firestore transaction**.

---

## 6) Realtime: Snapshot (SSE optional)

Endpoints:
- `GET /api/{appId}/state`  (snapshot)
- `GET /api/{appId}/state/stream` (SSE, optional)

MVP recommendation:
- Prefer Firestore client listeners or simple polling on `GET /api/{appId}/state`.
- Add SSE only if you need a server-managed stream channel.

SSE design (if enabled):
- Per-instance in-memory hub of connected clients
- Firestore `onSnapshot` on `/apps/{appId}/state/snapshot` to broadcast updates across instances
- Heartbeat every ~15s
- Close the stream before the platform request timeout; client auto-reconnect and refetch snapshot

**All kernel endpoints must send:** `Cache-Control: no-store`

---

## 7) MachineGoBrrr: ChartSync + Autoblow (only here)

MachineGoBrrr is an **admin-only environment** and has **no seats**.

### ChartSync tick-driven session
- Every 60 seconds for 10 minutes:
  - fetch DexScreener data
  - synth candle
  - compute metrics
  - select mode (5 modes)
  - booster if intensity < 0.10
  - safety pipeline
  - output DeviceCommand

### Webhook-driven trade batching (optional MVP)
- Batch trades; at most 1 command/minute; stop after inactivity

### Arbitration rule (chosen)
**Option 1:** If ChartSync session active, **ignore webhook-driven device commands** (webhook only updates analytics/events).

---

## 7A) StreamSeats: embed-only stream + seats + Session State

StreamSeats is **not** a streaming product. It is an embed-only experience with deterministic session state.

### Embeds (allowlist)
- Only allow streamer embeds from: **YouTube, Twitch, Kick**
- Normalize inputs to an iFrame-safe embed URL and store only the normalized value.

### Seats (SOL-only, 60 minutes)
- Seats are **SOL-only** purchases.
- Seat duration is **60 minutes**.
- Seat count is configurable **1–4** by the streamer/custodian panel (when authorized).

### Session State (10 minutes)
- “Buy Session State” activates a 10-minute Session State (separate from seats).
- Use cooldown windows (policy-defined per `appId`) to prevent rapid re-mints / token-call spam.

### Streamer/custodian panel access (SOL or $MINSTR)
- Streamer/custodian panel access is a **1-hour lease** purchasable in **SOL or $MINSTR**.
- Panel capabilities (when lease is valid):
  - set stream URL (allowlist + normalize)
  - set seat count (1–4)
  - set prices (seat price, session state buy price, optional MINSTR discount tiers)
  - move/resize chart (viewers cannot)

### Admin powers (limited)
Admin panel is the same custodian/streamer panel, with additional admin-only controls:
- 1-click “end any stream” (kill switch)
- enable/disable streamer panel
- set default seat price
- set default session buy price
- set “1 hour streamer control price” (pricing config)
- admin wallet remains env-only (`ADMIN_WALLET`)

---

## 8) API contracts (MVP)

All are Route Handlers.

- `GET /api/{appId}/state`
- `GET /api/{appId}/state/stream` (SSE, optional)
- `POST /api/{appId}/claim` — buy Session State (SOL tiers; optional MINSTR discount tiers if enabled)
- `POST /api/{appId}/buy-seat` — buy seat (**SOL only**) (apps with seats)
- `POST /api/{appId}/streamer-panel/buy` — buy 1h streamer/custodian panel access (**SOL or $MINSTR**)
- `POST /api/{appId}/auth/nonce` — nonce for signMessage auth
- `POST /api/admin/helius-webhook/ensure` — admin only (ensure webhook exists/updated)
- `POST /api/helius-webhook` — inbound webhook (Authorization required)
- `POST /api/{appId}/tick` — cron tick (expiry enforcement + ChartSync tick where applicable)
- `POST /api/machinegobrrr/device/autoblow/session/*` — start/stop/tick (admin-only)

Auth styles:
- Admin endpoints: `Authorization: Bearer ${ADMIN_API_KEY}` (server-to-server)
- Cron tick: `Authorization: Bearer ${CRON_SECRET}` (server-to-server)
- Helius inbound webhook: `Authorization: Bearer ${HELIUS_WEBHOOK_AUTH_TOKEN}`
- Streamer privileged actions: wallet signature via nonce + role/panel lease check

---

## 9) Repo structure (enforces Big Unlock)

```text
app/
  (routes) pages for each experience
  api/ ... thin wiring only

src/
  kernel/                # business logic allowed
  apps/
    machinegobrrr/policy/
    streamseats/policy/
    kachingornot/policy/
    kachingstrike/policy/
    onlykachings/policy/
  server/                # adapters only (no business rules)
  client/                # wallet + realtime client (SSE optional)
tests/
firebase.json
apphosting.yaml
.env.example
AGENTS.md
```

---

## 10) Packages (minimal)

- `next`, `react`, `react-dom`
- `firebase-admin`
- `@solana/web3.js`
- Phantom Browser SDK package (per Phantom docs)
- `zod` (request validation)
- `tweetnacl`, `bs58` (signMessage verification)
- `vitest`, `typescript`, `eslint`, `prettier`

Pin versions. Avoid risky upgrades during hackathon day.

---

## 11) One-day build plan (do it in this order)

1) **Scaffold repo** (Next.js App Router TS + firebase config)
2) **Kernel skeleton**: event types + engine + Firestore adapter + transaction templates
3) **MachineGoBrrr policy**: minimal ACTIVE session + expiry
4) **Phantom connect** (client)
5) **Helius verify** (server): SOL tier first, then MINSTR
6) **/api/claim** transaction end-to-end
7) **/api/state** (and optional **/api/state/stream** SSE)
8) **DexScreener embed** in UI
9) **ChartSync** minimal tick + safe device stub (Autoblow off by default)
10) Add other routes using same kernel/policy pattern (can be placeholders day 1)

---

## 12) “Codex must verify everything” requirement

Before generating code, Codex must self-check:
- No business logic outside kernel/policy
- Reducers/policies are pure (no Date.now, Math.random, fetch)
- All state mutations occur in Firestore transactions
- All event replay queries have explicit orderBy
- Cache-Control: no-store on kernel endpoints
- Phantom-only wallet (no wallet-adapter)
- Helius verification used for every claim
- DexScreener only (no Birdeye/BirdEye env vars)
- MachineGoBrrr device logic does not leak into other apps

---

## 13) Official docs to include (for Codex context)

- Firebase App Hosting: https://firebase.google.com/docs/app-hosting
- App Hosting configure: https://firebase.google.com/docs/app-hosting/configure
- App Hosting caching: https://firebase.google.com/docs/app-hosting/optimize-cache
- Firestore transactions: https://firebase.google.com/docs/firestore/manage-data/transactions
- Firestore scaling: https://firebase.google.com/docs/firestore/understand-reads-writes-scale
- Next.js Route Handlers: https://nextjs.org/docs/app/building-your-application/routing/route-handlers
- Next.js caching: https://nextjs.org/docs/app/building-your-application/caching
- Phantom Browser SDK: https://docs.phantom.com/sdks/browser-sdk
- Helius Enhanced Transactions: https://www.helius.dev/docs/api-reference/enhanced-transactions/gettransactions
- Helius Webhooks: https://www.helius.dev/docs/api-reference/webhooks
- DexScreener API: https://docs.dexscreener.com/api/reference

---

## 14) Local reference material (patterns only)

Reference code and examples live at:

`C:\SessionMint\devrefs\`

Use these only for patterns (Phantom connect, Helius parsing). Do not copy architecture.

---

## 15) Architecture Changelog

Version tags are architecture-only (not npm/package versions).

- `arch-v0.1` (pre-2026-02-13): Introduced the Big Unlock boundary (`src/kernel/**` + `src/apps/*/policy/**`) and banned business logic in route handlers/UI/adapters. Rationale: deterministic, testable logic; predictable expansion to new apps without refactors.
- `arch-v0.1` (pre-2026-02-13): Introduced snapshot + event-log dual persistence (`/state/snapshot` + `/events/{eventId}`). Rationale: canonical state plus an append-only audit trail.
- `arch-v0.1` (pre-2026-02-13): Introduced explicit lock leasing (`/locks/kernel`) to guard contention. Rationale: user-visible busy signal and explicit single-writer semantics under heavy concurrency.
- `2026-02-13` (`arch-v0.2`): Snapshot-first MVP: remove the lock-doc requirement and rely on Firestore transaction contention handling + `snapshot.revision`. Rationale: KISS/YAGNI for MVP while preserving atomicity.
- `2026-02-13` (`arch-v0.2`): Idempotency ledger (`/transactions/{txSig}`) is mandatory for all paid actions. Rationale: protect against webhook retries and duplicate client submissions.
- `2026-02-13` (`arch-v0.2`): Event log is audit/debug in MVP; snapshot remains canonical; deterministic replay tooling is deferred. Rationale: keep observability without blocking shipping on replay infrastructure.
- `2026-02-13` (`arch-v0.2`): Per-app streamer isolation is a hard rule: each `appId` is its own streamer + embedded stream + wallet config + arbitration/cooldowns/ticks. Rationale: avoid cross-app coupling and permission leakage.
- `2026-02-13` (`arch-v0.2`): Deterministic arbitration ordering fixed (per appId stream): `priorityTier DESC → weight DESC → timestamp ASC → sha256(eventId) ASC`. Rationale: deterministic outcomes under contention.
- `2026-02-13` (`arch-v0.2`): Admin scope clarified: admin is the streamer/custodian panel plus kill-stream access; admin wallet is env-only (`ADMIN_WALLET`). Rationale: minimize role/permission surface area for MVP.

---

## 16) Next Steps (Milestones)

### Milestone 0: Repo Scaffold
- Scaffold a Next.js App Router TypeScript repo compatible with Firebase App Hosting.
- Add Firestore admin initialization (ADC local; App Hosting in prod) and a minimal config layer for env vars.
- Create baseline folder structure that enforces Big Unlock (`src/kernel/**`, `src/apps/*/policy/**`) and blocks logic in `app/api/**/route.ts` and `app/**`.

### Milestone 1: Snapshot-First Kernel + Storage
- Implement the snapshot-first Firestore transaction helper (single transaction: read snapshot; check idempotency; optional audit event; write snapshot with `revision++`; write tx ledger; write projections if any).
- Implement the deterministic arbitration comparator and eventId hash helper (sha256 hex).
- Implement kernel-driven lazy expiry enforcement for Session State (10m) and seats (60m, where enabled).

### Milestone 2: Kernel Endpoints (Per `appId`)
- Implement `POST /api/{appId}/tick` (Authorization: Bearer `CRON_SECRET`) for expiry enforcement and any policy tick hooks (ChartSync for `machinegobrrr` only).
- Implement `GET /api/{appId}/state` with `Cache-Control: no-store` and lazy transition enforcement.
- Implement `POST /api/{appId}/claim` (Session State 10m) with server-side Helius verification + idempotency ledger.
- Implement `POST /api/{appId}/buy-seat` (SOL only, seats 60m) for StreamSeats only.
- Implement `POST /api/{appId}/streamer-panel/buy` (panel lease 1h; SOL or $MINSTR).

### Milestone 3: Admin + Helius Webhooks
- Implement `POST /api/admin/helius-webhook/ensure` (Authorization: Bearer `ADMIN_API_KEY`) to create/update webhooks.
- Implement `POST /api/helius-webhook` (Authorization: Bearer `HELIUS_WEBHOOK_AUTH_TOKEN`) as an idempotent receiver that only reads/writes within `/apps/{appId}/...`.

### Milestone 4: Firestore Security Rules
- Add rules that prevent client writes to kernel state, transactions, and events.
- Decide which reads are public for embeds (likely snapshot read-only), and document the threat model.

### Milestone 5: UI (StreamSeats + Panels)
- Implement embed allowlist + normalization (YouTube/Twitch/Kick) and store only the normalized embed URL per `appId`.
- Build StreamSeats UI for viewing state and purchasing seats/session state via Phantom.
- Build streamer/custodian panel UI (lease-gated) for per-app configuration (stream URL, seat count 1–4, pricing, cooldowns where allowed).
- Build admin UI as the same panel plus kill-stream control (admin = panel + kill).

---

## 17) Symbol / Function Index (Planned)

Code is not scaffolded yet. Paths below are the intended targets; line numbers are **TBD** until implementation exists.

Kernel (shared):
- `src/kernel/KernelEngine`: deterministic engine that validates/arbitrates and applies policy reducers.
- `src/kernel/applyKernelMutation(...)`: snapshot-first Firestore transaction wrapper for all mutations (idempotency + optional audit event + `revision++`).
- `src/kernel/applyTransaction(...)`: if this name appears in older notes, treat it as the same concept as `applyKernelMutation(...)` (pick one name in code).
- `src/kernel/compareArbitrationKey(a, b)`: implements `priorityTier DESC → weight DESC → timestamp ASC → sha256(eventId) ASC`.
- `src/kernel/hashEventId(eventId)`: `sha256(eventId)` hex tiebreak helper.
- `src/kernel/types.ts`: shared event/snapshot types and kernel interfaces.
- `src/kernel/validation.ts`: request validation helpers (zod).

Policies (per app):
- `src/apps/streamseats/policy/reducer.ts`: pure rules for embeds, seats (SOL only), Session State (10m), panel lease (1h), cooldowns.
- `src/apps/machinegobrrr/policy/chartsync.ts`: ChartSync tick policy (DexScreener only) and any device command emission (Autoblow only).
- `src/apps/*/policy/index.ts`: policy registration (policyVersion, initial snapshot defaults, reducer export).

Route handlers (thin plumbing only):
- `app/api/[appId]/state/route.ts`: `GET` snapshot (no-store) + lazy expiry enforcement via kernel.
- `app/api/[appId]/tick/route.ts`: `POST` cron tick (Bearer `CRON_SECRET`).
- `app/api/[appId]/claim/route.ts`: `POST` claim (Helius verify) → kernel mutation.
- `app/api/[appId]/buy-seat/route.ts`: `POST` seat purchase (StreamSeats only; SOL only).
- `app/api/[appId]/streamer-panel/buy/route.ts`: `POST` panel lease purchase (SOL or $MINSTR).
- `app/api/admin/helius-webhook/ensure/route.ts`: `POST` admin ensure webhook (Bearer `ADMIN_API_KEY`).
- `app/api/helius-webhook/route.ts`: `POST` inbound webhook (Bearer `HELIUS_WEBHOOK_AUTH_TOKEN`).

---

## 18) Future TODO Prompts (Extension Points)

These are written as copy/paste prompts for a future agent/LLM. Each prompt is scoped to one deliverable with explicit constraints and acceptance criteria.

### TODO Prompt: Implement Snapshot-First Firestore Transaction Helper

Goal:
- Implement a kernel helper that applies a mutation in one Firestore transaction using `/apps/{appId}/state/snapshot` as canonical state and `/apps/{appId}/transactions/{txSig}` for idempotency.

Constraints:
- Big Unlock: business logic only in `src/kernel/**` and `src/apps/*/policy/**`.
- Reducers/policies must be pure (no time/random/network inside reducers).
- All writes must happen in Firestore transactions.
- All writes must be scoped to the target `/apps/{appId}/...` namespace.

Steps:
1) Define the transaction input contract (appId, nowMs, mutation payload, optional txSig).
2) In the transaction: read snapshot; if txSig present, check `/transactions/{txSig}`; fail fast if already applied.
3) Apply kernel + policy reducer (pure) to produce the next snapshot.
4) Write snapshot with `revision++`; write `/transactions/{txSig}` (if present); optionally write an `/events/{eventId}` audit doc.
5) Return the updated snapshot to the caller (route handler).

Acceptance criteria:
- All paid mutations are idempotent (replaying the same txSig does not double-apply).
- Snapshot revision increments exactly once per successful mutation.
- No writes occur outside a Firestore transaction.
- No cross-app reads/writes are performed.

Common pitfalls:
- Writing `/transactions/{txSig}` outside the transaction (race window).
- Forgetting to bump `revision` or bumping it multiple times.
- Putting Date/time acquisition inside reducer instead of passing `nowMs` into the kernel.

### TODO Prompt: Implement Deterministic Arbitration Comparator Exactly

Goal:
- Implement the ordering comparator used by arbitration: `priorityTier DESC → weight DESC → timestamp ASC → sha256(eventId) ASC`.

Constraints:
- Comparator must be deterministic across platforms and runtimes.
- `sha256(eventId)` must be hex and consistent (lowercase).
- No reliance on Firestore default ordering; any replay query must include explicit `orderBy(...)`.

Steps:
1) Implement `hashEventId(eventId)` using sha256 and return lowercase hex.
2) Implement `compareArbitrationKey(a, b)` using the exact precedence and direction.
3) Add unit tests that cover ties and ensure stable outcomes.

Acceptance criteria:
- Given a set of events, all nodes compute the same winning order.
- Tie cases are resolved solely by the hash tiebreaker.

Common pitfalls:
- Accidentally sorting timestamp DESC instead of ASC.
- Using locale-dependent string comparisons for hashes.

### TODO Prompt: Implement `GET /api/{appId}/state` (No-Store + Lazy Expiry)

Goal:
- Implement the snapshot read endpoint that also enforces lazy expiry transitions (DEFAULT/ACTIVE/COOLDOWN) deterministically using `nowMs` from the server.

Constraints:
- Route handler must be thin plumbing; state logic lives in kernel/policy.
- Response must include `Cache-Control: no-store`.
- Per-app streamer isolation: read/write only within `/apps/{appId}/...`.

Steps:
1) Validate `appId` path param and compute `nowMs` in the route handler.
2) Read snapshot; ask kernel if a transition is required (pure check).
3) If a transition is required, apply it in a Firestore transaction and bump `revision`.
4) Return the final snapshot.

Acceptance criteria:
- Expired session state never appears as ACTIVE after expiry.
- Endpoint is safe under concurrent requests (transaction contention resolves correctly).

Common pitfalls:
- Mutating snapshot in the route handler directly.
- Returning cached responses due to missing no-store headers.

### TODO Prompt: Implement `POST /api/{appId}/tick` (Cron) With Policy Hooks

Goal:
- Implement deterministic tick handling: expiry + cooldown transitions + per-app policy tick (MachineGoBrrr ChartSync only).

Constraints:
- Auth: require `Authorization: Bearer ${CRON_SECRET}`.
- No background timers; scheduler drives time.
- Tick must be per-app (`appId` scoped).

Steps:
1) Implement auth guard for CRON_SECRET.
2) Compute `nowMs` in the route handler.
3) Call kernel tick: enforce expiries + cooldown transitions; optionally invoke policy hook `onTick(appId, nowMs)` for apps that define it.
4) Persist any resulting snapshot changes in a transaction and bump `revision`.

Acceptance criteria:
- Tick is idempotent (re-running same minute does not produce divergent state).
- MachineGoBrrr tick never leaks device logic into other apps.

Common pitfalls:
- Putting DexScreener fetch inside a reducer instead of an adapter invoked by tick plumbing.

### TODO Prompt: Implement StreamSeats Embed Allowlist + Normalization

Goal:
- Accept user-provided stream URLs and store only normalized, embed-safe URLs for YouTube/Twitch/Kick per `appId`.

Constraints:
- We are not a streaming platform: embed-only.
- Allowlist only: YouTube, Twitch, Kick.
- Normalization logic must live in kernel/policy (pure) or as a deterministic helper called by policy (no network).

Steps:
1) Define an allowlist parser that accepts known URL shapes for each provider.
2) Normalize to the canonical embed URL form (and required parameters like Twitch `parent=` from `NEXT_PUBLIC_APP_URL`).
3) Update policy reducer to store only `defaultStreamUrl` normalized.
4) Add tests for common input variants and rejection cases.

Acceptance criteria:
- Non-allowlisted URLs are rejected server-side.
- Stored stream URLs are always embed-safe and per-app scoped.

Common pitfalls:
- Allowing arbitrary iframes or querystring injection.
- Storing raw user input instead of normalized values.

### TODO Prompt: Refine Helius Transaction Parsing (SOL + $MINSTR)

Goal:
- Implement server-side verification for paid actions using Helius Enhanced Transactions parsing, supporting SOL transfers and $MINSTR SPL transfers where allowed.

Constraints:
- Solana mainnet only.
- Client submits `txSig`; server verifies with Helius.
- Seats are SOL-only; panel access can be SOL or $MINSTR.
- Idempotency ledger is mandatory (`/transactions/{txSig}`).

Steps:
1) Implement Helius adapter to fetch and parse the transaction once.
2) Validate recipient equals `custodianWallet` for the target `appId`.
3) Validate amount/mint meets the action's pricing rules.
4) Apply the mutation in one Firestore transaction (write tx ledger + snapshot).

Acceptance criteria:
- Duplicate webhooks/requests do not double-apply.
- Incorrect recipient/mint/amount is rejected.

Common pitfalls:
- Trusting client-provided amounts/mints.
- Forgetting to scope verification to the app’s configured `custodianWallet`.

### TODO Prompt: Implement Helius Webhook Ensure + Inbound Receiver With Idempotency

Goal:
- Implement an admin-only webhook "ensure" endpoint and an inbound webhook receiver that processes Helius deliveries idempotently and only mutates state via the snapshot-first kernel.

Constraints:
- Auth:
  - Ensure endpoint must require `Authorization: Bearer ${ADMIN_API_KEY}`.
  - Inbound receiver must require `Authorization: Bearer ${HELIUS_WEBHOOK_AUTH_TOKEN}`.
- Big Unlock: business logic only in `src/kernel/**` and `src/apps/*/policy/**` (route handlers are thin plumbing only).
- All paid mutations must enforce idempotency via `/apps/{appId}/transactions/{txSig}`.
- All writes must happen inside Firestore transactions.
- Per-app streamer isolation: do not read/write config or state outside the target `/apps/{appId}/...` namespace.

Steps:
1) Decide how inbound webhook deliveries map to `appId`:
   - Recommended: create one webhook per `appId` and include `appId` in the callback URL (query param or path segment).
   - Regardless of mapping, always verify the transaction recipient matches the app's current `custodianWallet`.
2) Implement `POST /api/admin/helius-webhook/ensure`:
   - Validate `ADMIN_API_KEY`.
   - Build the desired webhook config (webhook type, account addresses, callback URL, auth header).
   - Create/update the webhook via Helius and return a stable response (webhook id + current config).
3) Implement `POST /api/helius-webhook`:
   - Validate `HELIUS_WEBHOOK_AUTH_TOKEN`.
   - Parse and validate payload shape; extract `txSig` candidates.
   - For each `txSig`, run the same verification + mutation flow used by claim/buy routes:
     - Check idempotency ledger.
     - Verify with Helius Enhanced Transactions (recipient/mint/amount rules).
     - Apply the kernel mutation in one Firestore transaction (snapshot + revision bump + tx ledger + optional audit event).
4) Add tests/mocks:
   - Auth rejection for both endpoints.
   - Duplicate deliveries do not double-apply (same `txSig` is a no-op after the first).
   - Wrong recipient / wrong mint / wrong amount are rejected.

Acceptance criteria:
- Re-running ensure does not create duplicate webhooks or drift configuration.
- Inbound receiver is safe under retries and parallel deliveries.
- Receiver never mutates outside `/apps/{appId}/...`.

Common pitfalls:
- Trusting `appId` from URL/payload without also verifying recipient wallet.
- Doing cross-app scans to map wallet -> appId (scales poorly and increases leakage risk).
- Writing `/transactions/{txSig}` outside the Firestore transaction.
- Treating the webhook payload as proof of payment without server-side verification.

### TODO Prompt: Implement Streamer/Custodian Panel Lease Purchase + AuthZ

Goal:
- Implement a 1-hour panel lease (SOL or $MINSTR) that gates privileged streamer controls per `appId`.

Constraints:
- Per-app isolation: panel lease is stored under `/apps/{appId}/state/snapshot`.
- Admin is just the panel plus kill-stream access (no separate role system).
- Streamer/custodian panel access purchase is server-verified via Helius.

Steps:
1) Define the lease fields in snapshot (holder wallet, lease start/end ms, pricing).
2) Implement `POST /api/{appId}/streamer-panel/buy` with Helius verification and idempotency.
3) Implement nonce + signMessage auth to prove wallet ownership for panel actions.
4) Add policy checks: panel actions require active lease OR admin API key (for kill-stream).

Acceptance criteria:
- Without an active lease, privileged panel actions are rejected.
- Lease expiry is enforced by `GET state` lazy expiry and `tick`.

Common pitfalls:
- Allowing panel actions without wallet signature verification.
- Storing admin wallet/config in Firestore instead of env.

### TODO Prompt: Implement Admin Kill-Stream (Admin = Panel + Kill)

Goal:
- Implement a kill switch that ends the current session state (and any active UI stream mode) for a given `appId`.

Constraints:
- Admin endpoints require `Authorization: Bearer ${ADMIN_API_KEY}`.
- Admin wallet remains env-only; admin role is not configurable in UI.

Steps:
1) Define what "kill stream" means in snapshot fields (e.g., force mode DEFAULT; clear activeSessionState; set cooldown).
2) Implement an admin-only endpoint to apply this mutation in a transaction.
3) Broadcast updates via snapshot reads (SSE optional).

Acceptance criteria:
- Kill-switch immediately transitions the app to a safe state.
- Only admin auth can trigger kill.

Common pitfalls:
- Implementing kill logic in the route handler instead of kernel/policy.

### TODO Prompt: Add Cooldown Configuration Per App + Bounds For Streamer Overrides

Goal:
- Allow per-app cooldowns and bounded streamer overrides of arbitration defaults (priorityTier/weight) while keeping determinism.

Constraints:
- Cooldowns are policy-defined per `appId` (not identity-based).
- Overrides only allowed with an active panel lease.
- Determinism: reducers must remain pure; all changes flow through snapshot.

Steps:
1) Add cooldown fields to snapshot pricing/config.
2) Add policy validation that clamps overrides to safe ranges.
3) Add tests to ensure identical inputs produce identical outputs.

Acceptance criteria:
- Cooldowns prevent rapid re-triggering but do not depend on user identity.
- Overrides cannot exceed configured bounds.

Common pitfalls:
- Storing unbounded weights leading to unfair arbitration or DoS.

### TODO Prompt: Decide Realtime Transport (Firestore Listener First; SSE Optional)

Goal:
- Decide and implement the MVP realtime strategy per route: Firestore client listeners first, and SSE as an optional server feature.

Constraints:
- Firebase App Hosting runtime constraints (no reliance on long-lived server timers).
- Kernel endpoints must be `Cache-Control: no-store`.

Steps:
1) For MVP, implement snapshot polling or Firestore client `onSnapshot` reads for the UI.
2) If SSE is needed, implement `GET /api/{appId}/state/stream` with heartbeat + reconnect semantics.
3) Document reconnect/backoff behavior and timeouts.

Acceptance criteria:
- UI stays in sync with snapshot changes without manual refresh.
- SSE (if implemented) survives disconnects and does not leak memory.

Common pitfalls:
- Attempting to keep SSE connections open beyond platform timeouts.
- Missing heartbeats causing silent disconnects.

### TODO Prompt: Enhance SSE Reconnect Logic (If SSE Is Enabled)

Goal:
- Make SSE robust under mobile networks and platform timeouts: reconnect with backoff, avoid thundering herds, and keep state consistent by refetching snapshot on reconnect.

Constraints:
- Firebase App Hosting timeouts apply; the server must close streams proactively.
- Do not rely on long-lived server timers or background workers.
- Per-app isolation: SSE streams and snapshot reads must be scoped to `/apps/{appId}/...` only.

Steps:
1) Implement a client SSE wrapper that retries with exponential backoff + jitter and always refetches `GET /api/{appId}/state` after reconnect.
2) Add heartbeat events and client-side detection for stalled connections.
3) Ensure the server cleans up listeners when clients disconnect and closes streams before platform timeouts.
4) Document expected reconnect behavior (backoff limits, when to fall back to polling).

Acceptance criteria:
- Reconnects do not cause duplicate UI side-effects (snapshot is the truth).
- No unbounded growth in server listeners/handles.
- Multiple simultaneous clients do not cause runaway Firestore reads.

Common pitfalls:
- Emitting state deltas without a safe resync path.
- Reconnect loops that hammer the server/Firestore.

### TODO Prompt: Implement Full Multi-Tier Arbitration + Override Bounds

Goal:
- Implement policy-driven multi-tier arbitration rules that produce `priorityTier` and `weight` deterministically, with bounded streamer overrides (lease-gated) and safe admin defaults.

Constraints:
- Arbitration is per `appId` stream only.
- Determinism: no time/random/network inside reducers/policies.
- Overrides require an active panel lease; admin sets defaults; all values must be clamped.

Steps:
1) Define how `priorityTier` and `weight` are derived per event type (policy-owned mapping).
2) Store admin defaults in snapshot config; store streamer overrides in snapshot config only when authorized.
3) Clamp all override values to safe bounds in policy validation.
4) Add tests that prove ordering is deterministic and stable across tie cases.

Acceptance criteria:
- Given identical event inputs and snapshot config, the arbiter always selects the same outcome.
- Unauthorized users cannot change arbitration parameters.
- Overrides never exceed bounds.

Common pitfalls:
- Allowing unbounded weights (fairness and DoS risk).
- Mixing cross-app state into arbitration inputs.
