# Aether Spire

Fantasy Pixel Art Action RPG built with **TypeScript**, **Phaser 3.90**, **Vite 8**, **Vitest**, and **Supabase**.

- **Live Game:** https://hugz211104.github.io/ASE/
- **Repository:** https://github.com/Hugz211104/ASE

## Features

- **12 Playable Hero Classes** with distinct weapons, animations, and skill trees.
- **6 Scenic Regions** (`Emerald Deepwood`, `Sakura Valley`, `Frostveil Highlands`, `Goldenwind Plains`, `Luminara Grove`, `Aetherfall`) with baked `NEAREST`-filtered terrain, unified day/night lighting (`WorldClock`), dynamic weather, and ambient wildlife/VFX.
- **Cloud Auth & Saves** powered by Supabase (`ase_profiles`, `ase_saves`, RLS) with persistent sign-in and guest/local fallback.
- **Dual-Mode Multiplayer** supporting both **Supabase Realtime** (zero-setup global co-op for mobile/laptop/PC) and an optional **Laptop WebSocket Host** (`server/multiplayerServer.mjs`), with shared `WorldClock`, **Party System (max 4)**, and **Shared XP** (`85%` same-map, `35%` cross-map, `+10%`/ally synergy).
- **Adaptive Cross-Device Performance** (`HIGH` / `BALANCED` / `LOW` + `AUTO` hysteresis, user override, tab-visibility throttling, lazy-loaded preview/editor scenes, and `@supabase` vendor splitting).

## Scripts

```bash
npm run dev       # Start local Vite dev server (port 5173)
npm run check     # Typecheck + hygiene lint + Vitest + production build
npm run typecheck # tsc --noEmit
npm run lint      # node tools/check_hygiene.mjs
npm test          # vitest run
npm run build     # Production build to dist/
npm run host:mp   # Start optional WebSocket multiplayer host (port 3001)
npm run host:all  # Start LAN dev server + WebSocket multiplayer host
```

## Directory Layout

- `src/` — Game engine, scenes, entities, combat, world systems, UI, networking, performance manager
  - `src/performance/` — Adaptive quality controller & `PerformanceManager`
  - `src/net/` — Multiplayer client, Realtime transport, room directory, Party & Shared XP system
  - `src/scenes/` — Core scenes (`Boot`, `Title`, `Game`, `UI`) + lazy-loaded preview/editor scenes
- `server/` — Optional Node WebSocket multiplayer host
- `supabase/` — SQL migrations and Supabase configuration
- `public/assets/` — Pixel-art sprites, tilesets, VFX, icons, and audio
- `tools/` — Hygiene lint and asset processing scripts
- `docs/` — Architecture, gameplay, and performance reports
- `docs/reports/` — Historical art, scenic, and asset audit reports
