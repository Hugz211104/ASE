# AETHER SPIRE — SAVE MIGRATION & FAILURE RECOVERY (AS-010)

**Source of Truth:** [WorldSaveMigration.ts](file:///d:/projectSAO/src/world/persistence/WorldSaveMigration.ts), [SaveSystem.ts](file:///d:/projectSAO/src/core/SaveSystem.ts)

## 1. Migration Path (`v1 / v2 / v3 / v4 / v5 → v6`)

- **Pure & Idempotent:** `migrateSaveSnapshot(raw)` never mutates storage directly and returns `{ status: 'ok' | 'migrated' | 'corrupt' | 'unsupported_version', snapshot, migratedFromVersion?, error? }`.
- **Zero Progression Loss:** Preserves `currentFloor`, `maxUnlockedFloor`, `dualBladesUnlocked`, `potions`, `equipped`, `bag`, `stashedMaterials`, `tripMaterials`, `runes`, `level`, `xp`, `talentPoints`, `talents`, `learnedSkills`, `equippedSkills`, `skillScrolls`, `skillRanks`, `openedChests`, and `stats`.
- **Legacy Container Migration:** Existing Floor 1 `openedChests` entries (`"1:tx,ty"`) are automatically mapped to `worldState.regions.emerald_deepwood.openedContainers` (`"chest:tx,ty"`) and mark `emerald_deepwood` discovered.
- **Deterministic Legacy World Seed:** Derived from existing `totalKills`, `maxUnlockedFloor`, and `level` so migrated worlds receive stable Region seeds.
- **v3 / v4 / v5 → v6 Events Attachment:** Preserves 100% of existing `worldState`, `worldSeed`, `regions`, `clock`, and `ecology`, initializing `events` cursor at `clock.totalGameMinutes` if absent.
- **Duplicate Migration Guard:** Already-v6 valid saves return `status: 'ok'` without re-migrating or altering `worldSeed`, `clock`, `ecology`, or `events`.

## 2. Failure Recovery Rules

- **Corrupted Primary Save / Corrupted Clock, Ecology or Events:** `SaveSystem.loadSnapshotDetailed()` validates `clock`, `ecology`, and `events` payloads and automatically falls back to `aether_spire_save_v1_backup` (`status: 'recovered_from_backup'`).
- **Unknown Future Schema (`version > 6`) or Unrecoverable Corruption:** Returns `unsupported_version` / `corrupt` with an explicit error message and **never** silently wipes the user's raw save key.
