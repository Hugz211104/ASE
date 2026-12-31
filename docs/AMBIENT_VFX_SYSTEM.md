# AETHER SPIRE — AMBIENT VFX SYSTEM (AS-004)

**Module:** `src/world/AmbientVfxManager.ts`  
**Manifest:** `src/assets/Wave1AssetManifest.ts`  
**Settings Store:** `src/audio/AudioManager.ts` (`aether_spire_settings_v1` — single persisted store)

---

## 1. Architecture & Integration

`AmbientVfxManager` layers subtle, nearest-neighbor animated Wave 1 ambient sprites and weather visual overlays onto `GameScene` **without** replacing `WorldRenderer` or creating a competing weather simulation:

- **`WeatherSystem` remains authoritative:** `GameScene` calls `this.weather.configure(env, zone, worldW, worldH)` first, then `this.ambientVfx.configure(zone, env, worldW, worldH)` which maps the authoritative `EnvironmentState` (`biomeId`, `timeOfDay`, `weather`) + `EnvironmentProfile` to Wave 1 visual strips.
- **Depth Discipline:**
  - Water ripples (`w1_env_ripples`): `DEPTH.landmark + 1` (ground surface, below entities).
  - Ambient particles (`w1_env_fireflies`, `w1_env_pollen`, `w1_env_light_motes`, `w1_env_leaves`): `DEPTH.vfx - 2` (subtle atmosphere, never obscuring NPC prompts, enemy HP bars, or `DEPTH.popup`).
  - Weather visual overlays (`w1_wx_rain`, `w1_wx_heavy_rain`, `w1_wx_fog`, `w1_wx_snow`, `w1_wx_aurora`): `DEPTH.vfx + 2`, `scrollFactor(0)` with smooth 480ms fade-in.
- **Performance Caps:**
  - Hard cap: `MAX_AMBIENT_SPRITES = 14`, `MAX_WEATHER_TILES = 12`.
  - Zero per-frame object allocations in `update(deltaMs)` (world-space wrapping on existing sprites).
  - Immediate teardown of previous layers before spawning new ones (zero duplicate layers).

---

## 2. User Density Controls

Persisted in `localStorage` under `aether_spire_settings_v1` and exposed in the Pause Menu → Settings panel (`SaoOverlays.ts`):

| Setting | Multiplier | Behavior |
| :--- | :---: | :--- |
| `disabled` (`TẮT` / `OFF`) | `0.0×` | Clears all ambient actors & Wave 1 weather overlays immediately |
| `low` (`THẤP` / `LOW`) | `0.5×` | Minimal ambient life for low-power mobile devices |
| `medium` (`VỪA` / `MED`) — **Default** | `1.0×` | Subtle, readable fantasy atmosphere |
| `high` (`CAO` / `HIGH`) | `1.6×` | Richer woodland/village ambience (still capped at 14 sprites) |

---

## 3. Lifecycle Safety

- `AmbientVfxManager.destroy()` is strictly **idempotent** (`destroyed` guard).
- Unsubscribes `scale.off('resize', ...)` and `AudioManager.onSettingsChange(...)`.
- Kills active fade tweens (`scene.tweens.killTweensOf(...)`) before destroying sprites.
- Tested in `src/world/AmbientVfxManager.test.ts` (density scaling, weather switching, duplicate prevention, idempotent cleanup).
