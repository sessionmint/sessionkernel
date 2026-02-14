# SessionMint Core Principles

This document outlines the core, non-negotiable principles for the SessionMint project. All other architectural constraints are considered flexible.

## Platform & Stack
- **Framework**: Next.js with App Router.
- **Hosting**: Firebase App Hosting ONLY.
- **API Endpoints**: Must be Route Handlers (`app/api/**/route.ts`). No Server Actions for mutations.
- **Persistence**: Firestore is the single source of truth.
- **Caching**: All data-providing API endpoints must return `Cache-Control: no-store, max-age=0`.

## Solana & Web3
- **Network**: Solana Mainnet ONLY.
- **Wallet**: Phantom Browser SDK ONLY (injected provider and deeplinks). No other wallet adapters.
- **Verification**: All on-chain transactions (payments, etc.) MUST be verified server-side using Helius (RPC for checks, Webhooks for async events). The client only submits the transaction signature (`txSig`).

## App-Specific Logic
- **`machinegobrrr`**: This is the flagship stream for SessionMint.fun. It is the only app that integrates with the Autoblow device via HTTP sync and uses DexScreener for chart data.
- **Other Apps**: `streamseats`, `kachingornot`, etc., are independent channels for any streamer to use. They do not have device or chart sync capabilities.

## Streaming
- **Embed-Only**: This is not a streaming platform. The service only embeds streams from an allowlist: YouTube, Twitch, Kick. No RTMP, ingest, or transcoding is handled.

## Payments
- **Seats**: SOL only.
- **Panel Access**: SOL or $MINSTR.
- **$PUMP Mint (Default)**: `pumpCmXqMfrsAkQ5r49WcJnRayYRqmXz6ae8H7H9Dfn`
- **$MINSTR Mint**: `2gWujYmBCd77Sf9gg6yMSexdPrudKpvss1yV8E71pump`
