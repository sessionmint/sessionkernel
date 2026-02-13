# AGENTS.md — Sessionmint.fun (Single Agent, Big Unlock)

## Workflow (mandatory)
- Always start by reading: `SUPERDOC.md`, `AGENTS.md`, `ARCHITECTURE_PROMPT.md`, `CODEX_SUPER_PROMPT.md`, `USER_INSTRUCTIONS.md`.
- Use Ask/Plan first (write a short plan), then implement.
- After code changes (when repo scripts exist), run: `yarn typecheck`, `yarn lint`, `yarn test`, `yarn build`.

## Where to Load These Docs (VS Code + Codex)
VS Code:
- Open folder: `C:\SessionMint\sessionkernel`
- The core `.md` files live at repo root.
- Pin these five docs:
  - `SUPERDOC.md`
  - `AGENTS.md`
  - `ARCHITECTURE_PROMPT.md`
  - `CODEX_SUPER_PROMPT.md`
  - `USER_INSTRUCTIONS.md`
- Markdown preview: `Ctrl+Shift+V`

Codex / other LLM coding agents:
- Paste `CODEX_SUPER_PROMPT.md` at the top of every new coding task prompt.
- Instruct the agent: Start by reading `SUPERDOC.md`, `AGENTS.md`, `ARCHITECTURE_PROMPT.md`, `USER_INSTRUCTIONS.md` from the repo.
- Treat `SUPERDOC.md` as the authoritative architecture spec and `AGENTS.md` as enforcement rules.

## After Every Refactor (mandatory docs)
If a refactor touches kernel/policy boundaries or mutation flows, create **both** of these files:
- `docs/refactors/YYYY-MM-DD_<slug>.md`: what changed, why, next steps, known issues/risks, and the commands that should be run (when scripts exist).
- `docs/symbols/YYYY-MM-DD_<slug>_SYMBOL_INDEX.md`: key classes/functions/types/constants with file paths and **1-based line numbers** plus short descriptions.

How to generate line numbers:
- Unix: `nl -ba path/to/file.ts`
- PowerShell: `$i=0; Get-Content path\to\file.ts | % { $i++; "{0,4}: {1}" -f $i, $_ }`

How to find symbols quickly:
- `rg -n "^(export\\s+)?(class|function|type|interface|const)\\b" src app`

## Big Unlock Rule (non‑negotiable)
**Business logic may only exist in:**
- `src/kernel/**`
- `src/apps/*/policy/**`

**Forbidden locations for business logic:**
- `app/api/**/route.ts`
- `app/**` React components
- `src/server/**` adapters
- `src/client/**`
- random `src/**/utils.ts`

Route Handlers and UI are *thin plumbing* only.

---

## Determinism rules
- Reducers/policies must be **pure**:
  - ❌ no `Date.now()` / `new Date()` inside reducer/policy
  - ❌ no `Math.random()` inside reducer/policy
  - ❌ no network calls inside reducer/policy (`fetch`, SDK calls)
- Time enters the system as:
  - request input validated by server OR
  - cron tick event OR
  - chain-provided timestamps (via Helius)

---

## Platform constraints
- Firebase App Hosting only
- One Firestore database
- Route Handlers only: `app/api/**/route.ts`
- Kernel endpoints must return `Cache-Control: no-store`

For all kernel GET endpoints:
- set `export const dynamic = 'force-dynamic'` when needed to avoid accidental caching/static output.

---

## Admin auth + wallet rules
- Admin wallet is env-only (`ADMIN_WALLET`) and must never be configurable via UI.
- Admin scope is intentionally small: streamer/custodian panel + kill-stream access only.
- Admin endpoints use `Authorization: Bearer ${ADMIN_API_KEY}`.
- Cron tick uses `Authorization: Bearer ${CRON_SECRET}`.
- Helius inbound webhook uses `Authorization: Bearer ${HELIUS_WEBHOOK_AUTH_TOKEN}`.

---

## Solana constraints
- Mainnet only
- Phantom Browser SDK only (injected + deeplink)
- Helius required for verification + webhooks
- Default token mint ($PUMP): `pumpCmXqMfrsAkQ5r49WcJnRayYRqmXz6ae8H7H9Dfn`
- $MINSTR mint: `2gWujYmBCd77Sf9gg6yMSexdPrudKpvss1yV8E71pump`
- Seats are SOL-only (where seats exist)
- Streamer/custodian panel access can be sold in SOL or $MINSTR

No wallet-adapter. No WalletConnect.

---

## Streaming scope (embed-only)
- We are not a streaming platform.
- Each `appId` is its own streamer + embedded stream (no cross-app shared stream state).
- Embed-only; allowlist: YouTube, Twitch, Kick.
- No RTMP, no ingest, no hosting, no transcoding.

---

## Charts + device
- DexScreener only
- Autoblow only
- Device logic exists only for `/machinegobrrr` (admin-only; no seats)
- Other apps must not import device modules

---

## Arbitration (deterministic, per appId stream)
Arbitration is per `appId` stream. Ordering:

priorityTier DESC → weight DESC → timestamp ASC → sha256(eventId) ASC

Defaults are set by admin; streamer overrides are allowed only via authorized panel access.

---

## Cooldowns (allowed)
- Cooldowns are allowed for anti-spam and device safety.
- Cooldowns must be policy-defined per `appId` (not identity-based).

---

## Firestore rules
- All state mutations must happen via **Firestore transactions**
- Idempotency ledger required: `/apps/{appId}/transactions/{txSig}`
- Event log required: `/apps/{appId}/events/{eventId}`
- Snapshot required: `/apps/{appId}/state/snapshot`
- All event replay queries must use explicit `orderBy(...)`

---

## Codex self‑verification (mandatory)
Before outputting code, the agent must verify:
1) No business logic outside kernel/policy
2) Reducers/policies pure (no time/random/network)
3) All writes in Firestore transactions
4) Explicit query ordering for event reads
5) `Cache-Control: no-store` on kernel endpoints
6) Phantom only
7) Helius verification for all claims
8) DexScreener only
9) MachineGoBrrr device code isolated

If any item fails: stop and refactor.

---

## Commands (repo root)
- `yarn`
- `yarn dev`
- `yarn typecheck`
- `yarn lint`
- `yarn test`
- `yarn format:check`

---

## PR checklist (one-day shipping)
- [ ] Business logic only in `src/kernel/**` or `src/apps/*/policy/**`
- [ ] `/api/{appId}/claim` and `/api/{appId}/buy-seat` are fully server-verified (Helius)
- [ ] `transactions/{txSig}` idempotency is enforced
- [ ] Snapshot has `revision` bump on every mutation
- [ ] Realtime updates work (SSE optional; Firestore listener or polling acceptable)
- [ ] No cached kernel responses

---
