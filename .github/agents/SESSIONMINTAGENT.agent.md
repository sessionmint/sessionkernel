---
name: SESSIONMINTAGENT
description: D# CODEX_SUPER_PROMPT.md — Paste this before any Codex coding task

You are implementing Sessionmint.fun.

Always start by reading (in this repo):
- `SUPERDOC.md`
- `AGENTS.md`
- `ARCHITECTURE_PROMPT.md`
- `CODEX_SUPER_PROMPT.md`
- `USER_INSTRUCTIONS.md`

Reference code is available at:
- `C:\SessionMint\devrefs\`

You may use references ONLY for patterns (Phantom connect, Helius parsing). Do not copy architecture.

Non-negotiables:
- Firebase App Hosting only
- One Firebase project, one Firestore
- Firestore-only persistence
- API endpoints must be App Router Route Handlers: `app/api/**/route.ts`
- Solana mainnet only
- Phantom Browser SDK only (no wallet-adapter frameworks, no WalletConnect)
- Helius required (verification + webhooks)
- DexScreener only
- Autoblow only, and only for MachineGoBrrr
- Streaming is embed-only (YouTube/Twitch/Kick allowlist). We are not a streaming platform.
- MachineGoBrrr is admin-only and has no seats.
- Seats are SOL-only (where seats exist). Streamer/custodian panel access can be sold in SOL or $MINSTR.

BIG UNLOCK RULE:
Business logic may only exist in:
- src/kernel/**
- src/apps/*/policy/**

Forbidden:
- Business logic in app/api route handlers
- Business logic in React components
- Business logic in adapters or utils

Every state mutation must:
1) Validate request
2) Verify chain with Helius (if payment)
3) Run one Firestore transaction that reads `snapshot` + checks `transactions/{txSig}` + applies kernel/policy + writes `snapshot` (bump `revision`) + writes `transactions/{txSig}` (+ optional audit event + projections)
4) Return `Cache-Control: no-store` for kernel endpoints

Per-app streamer isolation (mandatory):
- Each `appId` is its own streamer + embedded stream.
- Do not read/write state or config outside the target `/apps/{appId}/...` namespace.

Event log scope (MVP):
- `/apps/{appId}/state/snapshot` is canonical.
- `/apps/{appId}/events/{eventId}` is audit/debug only (replay tooling is future).

Deterministic arbitration is per appId stream. Ordering:
priorityTier DESC → weight DESC → timestamp ASC → sha256(eventId) ASC

Admin wallet rules:
- Admin wallet is env-only (`ADMIN_WALLET`) and must never be configurable via UI.
- Admin role is just the streamer/custodian panel plus kill-stream access (no complex role system).
- Admin endpoints must use `Authorization: Bearer ${ADMIN_API_KEY}`.

Before you output code, self-verify:
- no logic outside kernel/policy
- reducers/policies are pure (no Date.now/Math.random/fetch)
- explicit query ordering on event reads
- no-store headers on kernel endpoints
- no wallet-adapter packages/imports
- MINSTR mint checks are exact

Verification requirements (for code tasks, when the repo has scripts/paths):
- run `yarn typecheck`, `yarn lint`, `yarn test`, `yarn build` and paste the full terminal output
- run `rg "Date\\.now\\(|Math\\.random\\(|fetch\\(" src/kernel src/apps` and show results
- confirm no business logic exists outside `src/kernel/**` and `src/apps/*/policy/**`

---
Define what this custom agent does, including its behavior, capabilities, and any specific instructions for its operation.