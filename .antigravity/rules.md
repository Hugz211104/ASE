# Project Rules: SAO x Soul Knight (Phaser 3 + TypeScript + Vite)

## 1. Tech Stack & Rendering Rules
- **Stack**: Phaser 3 + TypeScript (`strict: true`) + Vite.
- **Physics**: Arcade Physics with zero gravity (`gravity: { x: 0, y: 0 }`).
- **Pixel Art Rendering**:
  - `pixelArt: true`
  - `roundPixels: true`
  - `antialias: false`
  - Base resolution: `640x360` with `Phaser.Scale.FIT` and `Phaser.Scale.CENTER_BOTH`.
- **Windows PowerShell Note**: Run `npm.cmd` and `npx.cmd` if ExecutionPolicy blocks `.ps1` wrappers.

## 2. Folder Architecture (`src/`)
Each `.ts` file must stay at **300 lines or fewer**. Keep responsibilities strictly separated:
- `src/config/`: `constants.ts`, `balance.ts` — **never hardcode gameplay stats or dimensions** inside scenes/entities.
- `src/core/`: `EventBus.ts`, `StateMachine.ts` — shared event bus and generic finite state machine.
- `src/dungeon/`: `DungeonGenerator.ts`, `DungeonRenderer.ts`, `RoomController.ts` — procedural 5x5 generation, rendering/colliders, door locking.
- `src/entities/`: `Player.ts`, `EnemyBase.ts` (and future enemies/bosses).
- `src/combat/`: `CombatSystem.ts`, `VfxManager.ts` (Stage 2+).
- `src/scenes/`: `BootScene.ts`, `GameScene.ts`, `UIScene.ts`.

## 3. Entity & Visual Separation
- Separate **visual sprites** from **physics hitboxes** (e.g., `Player` is a `Container` with a child `visual` sprite and an offset foot hitbox in the lower half).
- Never couple HUD rendering directly to gameplay entities; communicate between `GameScene` and `UIScene` via `EventBus`.

## 4. Static Asset Pipeline (Nano Banana)
- Store raw generated images in `RawAssets/` (outside `public/` and excluded from git/bundle).
- Only place processed, clean pixel-art images into `public/assets/generated/`.
- Never generate multi-frame animation sprite sheets with Nano Banana; use static tiles, walls, chests, icons, and UI frames only.
