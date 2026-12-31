# AETHER SPIRE — ENVIRONMENT PROFILES (AS-004)

**Module:** `src/config/environmentProfiles.ts`  
**Scope:** Data-driven visual & audio presentation profiles for existing zones (`TOWN`, `FIELD`, `BOSS_ARENA`). Does not alter map generation or add new Regions.

---

## 1. Profile Schema

```ts
export interface EnvironmentProfile {
  readonly id: 'havenfall' | 'emerald_deepwood' | 'dungeon_arena';
  readonly label: string;
  readonly ambientVfx: readonly string[];
  readonly nightAmbientVfx: readonly string[];
  readonly weatherEffects: Partial<Record<WeatherType, string>>;
  readonly allowAuroraAtNight?: boolean;
  readonly musicTrack?: string;
  readonly ambienceTrack?: string;
  readonly particleDensity: number;
  readonly environmentTint?: number;
}
```

---

## 2. Configured Presentation Profiles

| Profile ID | Target Zones / Biomes | Day Ambient VFX | Dusk / Night Ambient VFX | Weather Overlays | Music Track | Ambience Track | Density |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :---: |
| **`havenfall`** | `TOWN` | Light beam motes, soft pollen | Fireflies (ADD), light motes | `rain`, `thunderstorm`, `mystic_fog` | `w1_bgm_havenfall` *(Soft Rooms OGG; fallback `BgmSynth`)* | `w1_amb_hearth` *(AustralWaves MP3)* | `0.85` |
| **`emerald_deepwood`** | `FIELD` (outdoor biomes: `emerald_forest`, `azure_coast`, `ashen_ruins`, `frost_sanctum`) | Falling leaves, pollen, light motes (+ rain ripples in rain) | Fireflies, pollen, falling leaves (+ optional night aurora in clear sky) | `rain`, `thunderstorm`, `mystic_fog`, `blizzard` *(snow only in blizzard/frost)* | `w1_bgm_deepwood` *(Soft Rooms OGG; fallback `BgmSynth`)* | *(None yet — FLAC nature beds await FFmpeg)* | `1.0` |
| **`dungeon_arena`** | `BOSS_ARENA` & underground `FIELD` (`shadow_cavern`, `crystal_grotto`) | Minimal light motes | Minimal light motes | `mystic_fog`, `blizzard` | Procedural `BgmSynth` (`BOSS` / `DUNGEON`) | None | `0.45` |

---

## 3. Audio Transition Rules (`AmbientAudioController.ts`)

- Smooth **450ms fade-in** on zone transitions (`update(deltaMs)`).
- Separate user volume sliders for **BGM** (`bgmVolume`) and **Ambience** (`ambientVolume`), both obeying `AudioManager.isMuted`.
- Duplicate playback prevention: calling `applyProfile` with the same active track never spawns a second `Phaser.Sound` instance.
- Graceful fallback: if OGG is unsupported or missing from cache, falls back seamlessly to procedural `BgmSynth`.
