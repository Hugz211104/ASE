# AETHER SPIRE — SAVE MIGRATION & FAILURE RECOVERY (AS-008)

**Source of Truth:** [WorldSaveMigration.ts](file:///d:/projectSAO/src/world/persistence/WorldSaveMigration.ts), [SaveSystem.ts](file:///d:/projectSAO/src/core/SaveSystem.ts)

## 1. Migration Path (`v1 / v2 / v3 → v4`)

- **Pure & Idempotent:** `migrateSaveSnapshot(raw)` never mutates storage directly and returns `{ status: 'ok' | 'migrated' | 'corrupt' | 'unsupported_version', snapshot, migratedFromVersion?, error? }`.
- **Zero Progression Loss:** Preserves `currentFloor`, `maxUnlockedFloor`, `dualBladesUnlocked`, `potions`, `equipped`, `bag`, `stashedMaterials`, `tripMaterials`, `runes`, `level`, `xp`, `talentPoints`, `talents`, `learnedSkills`, `equippedSkills`, `skillScrolls`, `skillRanks`, `openedChests`, and `stats`.
- **Legacy Container Migration:** Existing Floor 1 `openedChests` entries (`"1:tx,ty"`) are automatically mapped to `worldState.regions.emerald_deepwood.openedContainers` (`"chest:tx,ty"`) and mark `emerald_deepwood` discovered.
- **Deterministic Legacy World Seed:** Derived from existing `totalKills`, `maxUnlockedFloor`, and `level` so migrated worlds receive stable Region seeds.
- **v3 → v4 Clock Attachment:** Preserves 100% of existing `worldState`, `worldSeed`, and `regions`, attaching default `WorldClockState` (Day 1, `08:00`, `timeScale: 5`) if absent.
- **Duplicate Migration Guard:** Already-v4 valid saves return `status: 'ok'` without re-migrating or altering `worldSeed` or `clock`.

## 2. Failure Recovery Rules

- **Corrupted Primary Save / Corrupted Clock:** `SaveSystem.loadSnapshotDetailed()` validates `clock` bounds and automatically falls back to `aether_spire_save_v1_backup` (`status: 'recovered_from_backup'`).
- **Unknown Future Schema (`version > 4`) or Unrecoverable Corruption:** Returns `unsupported_version` / `corrupt` with an explicit error message and **never** silently wipes the user's raw save key.
