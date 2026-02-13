# sessionkernel

SessionMint.fun kernel + docs (Firebase App Hosting + Firestore, deterministic Big Unlock).

## Firebase App Hosting (Only)
- This repo targets **Firebase App Hosting** (not Firebase Hosting).
- App Hosting auto-selects **Yarn** when `yarn.lock` is present.
- The `app/` directory is kept at repo root by design (no `src/app` migration).
- Firebase Admin SDK is initialized with `initializeApp()` (no args) per App Hosting docs.
- Firebase JS SDK client helper uses `initializeApp()` (no args). For local installs/emulation, set `FIREBASE_WEBAPP_CONFIG` as documented by App Hosting.

## Firebase Config (App Hosting)
- App Hosting supports `FIREBASE_WEBAPP_CONFIG` for client SDK defaults.
- The current config values are set in `apphosting.yaml` and `apphosting.emulator.yaml`.

## Local Emulation (App Hosting)
- Emulator config lives in `apphosting.emulator.yaml` and `firebase.json`.
- Example commands (do not run here):
  - `firebase init emulators`
  - `firebase emulators:start`

## Start Here (Docs)
- `SUPERDOC.md` (authoritative architecture + MVP scope)
- `AGENTS.md` (enforcement rules)
- `ARCHITECTURE_PROMPT.md` (copy/paste prompt for new agents)
- `CODEX_SUPER_PROMPT.md` (copy/paste prompt for Codex)
- `USER_INSTRUCTIONS.md` (operator setup + runbook)

## VS Code
- Open folder: `C:\SessionMint\sessionkernel`
- Use Markdown preview: `Ctrl+Shift+V`
- Pin the five core docs listed above in the editor.

## Codex / LLM Agents
- Paste `CODEX_SUPER_PROMPT.md` at the top of every coding task.
- Instruct the agent to read the five core docs first (especially `SUPERDOC.md` + `AGENTS.md`).

## Refactor Reports + Symbol Index
- Template: `docs/refactors/TEMPLATE.md`
- Template: `docs/symbols/TEMPLATE_SYMBOL_INDEX.md`
