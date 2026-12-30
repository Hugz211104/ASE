---
name: phaser-sao-dungeon
description: Conventions for the SAO x Soul Knight 2D pixel dungeon game built with Phaser 3, TypeScript, and Vite.
---

# Phaser SAO Dungeon Conventions

## Grid & Dungeon Topology
- **Tile size**: `32x32 px` (`TILE_SIZE = 32`).
- **Room matrix**: `5x5` grid (`GRID_SIZE = 5`), starting from center `(2, 2)` (`START`).
- **Room count**: `7–9` connected rooms per floor.
  - `START`: always `(2, 2)`.
  - `BOSS`: room farthest from `START` via BFS.
  - `CHEST`: a dead-end room (degree 1, not `START` or `BOSS`; fallback to any remaining room).
  - `COMBAT`: all remaining rooms.
- **Room geometry**: `15x11` tiles outer footprint (`13x9` walkable interior + `1`-tile outer wall).
- **Corridors**: `3` tiles wide (`CORRIDOR_WIDTH = 3`) with `1`-tile side walls, carved **only** between connected neighbor rooms.
- **Room anti-stuck trigger**: lock doors in `COMBAT`/`BOSS` rooms only after the player hitbox center is at least `1.5` tiles (`48 px`) inside the inner room floor boundary on all four sides.

## Scene & Architecture Separation
- `BootScene`: loads static assets from `public/assets/generated/` (with procedural `Graphics` fallbacks on load error) and generates placeholder textures, then starts `GameScene` and launches `UIScene`.
- `GameScene`: owns world generation, physics colliders, camera (`lerp 0.12`, `roundPixels = true`), and player control.
- `UIScene`: overlays the Soul Knight-style minimap (top-right) and SAO-style notifications. Never directly queries entity internals; listen to `EventBus` events (`dungeon:generated`, `room:changed`, `room:locked`, `room:unlocked`).
- Keep all numbers in `src/config/constants.ts` and `src/config/balance.ts`.
- Keep every file under 300 lines.

## Verification
Always run TypeScript checking after edits:
```powershell
npx.cmd tsc --noEmit
npm.cmd run build
```
