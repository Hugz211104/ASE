---
trigger: always_on
---

# Aether Spire — Engineering Standards & Quality Gates

## 1. Standard Patterns

- **Error handling**:
  - Logic/IO modules return a discriminated `Result` union (like `SaveLoadResult` in `src/core/SaveSystem.ts`: `{ status, ..., error? }`) instead of throwing for expected data errors.
  - At trust boundaries (`JSON.parse`, `localStorage`, future network responses), parse to `unknown` and validate explicitly before use. Never use `catch {}` or blind `as` casts.
  - Fatal unhandled errors stay centralized in `handleFatalCrash` (`src/main.ts`).
- **API calls** *(when backend is added)*:
  - Route all HTTP requests through a single wrapper (`src/core/ApiClient.ts`) using native `fetch` with `AbortController` timeout, `res.ok` checks, and `unknown` validation. Never call `fetch()` directly from scenes/UI (enforced by `tools/check_hygiene.mjs`).
- **Forms** *(when added)*:
  - Use native `<form>` + `FormData` with a pure validator function returning field-keyed error messages. Disable submit while pending and show errors inline.
- **Authentication** *(when added)*:
  - Prefer `HttpOnly` + `SameSite` cookies (never store sensitive tokens in `localStorage`). Centralize any auth SDK/session in `src/core/AuthService.ts`, and emit `401` handling via `EventBus`.

## 2. Hard Gates (fail-fast)

Before claiming work is done, run:
- `npm run check` (PowerShell with blocked `npm.ps1`: `npm.cmd run check`)
  - `typecheck`: `tsc --noEmit` (`strict`, `noUnusedLocals`, `noUnusedParameters`, `noFallthroughCasesInSwitch`)
  - `lint`: `node tools/check_hygiene.mjs` — fails on:
    - `no-any` (`: any` / `as any`)
    - `no-console-log` (`console.log(`)
    - `no-todo-marker` (`TODO` / `FIXME` / `HACK` / `XXX`)
    - `no-empty-catch` (`catch {}`)
    - `no-raw-fetch-outside-api` (`fetch(` outside `src/core/ApiClient.ts`)
    - `max-lines` (`> 550` lines in non-test `.ts`)
    - `no-orphan-file` (unimported non-test `.ts` outside `src/main.ts`)
  - `test`: `vitest run`
  - `build`: `vite build`

## 3. Testing & CI

- Any new non-trivial logic, migration, validator, or bug fix must include a focused `*.test.ts` Vitest test.
- Never disable, skip, or loosen `tools/check_hygiene.mjs`, `tsconfig.json`, or `.github/workflows/ci.yml` to make a change pass. Fix the root cause instead.
- Do not remove legacy save migration (`src/world/persistence/WorldSaveMigration.ts`) or active `?preview=` routes without verifying dependents first.
