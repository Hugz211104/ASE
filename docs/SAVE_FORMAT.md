# AETHER SPIRE — SAVE FORMAT V3 (AS-007)

**Storage Backend:** `window.localStorage` (current serialized payload is `< 15 KB`, well below the 5 MB browser quota — IndexedDB is not needed yet).  
**Source of Truth:** [SaveSystem.ts](file:///d:/projectSAO/src/core/SaveSystem.ts), [WorldSaveValidator.ts](file:///d:/projectSAO/src/world/persistence/WorldSaveValidator.ts)

## 1. Storage Keys

| Key | Role |
| :--- | :--- |
| `aether_spire_save_v1` | Active validated save (`SAVE_VERSION = 3`) |
| `aether_spire_save_v1_tmp` | Atomic staging write key (read-back verified, deleted after promotion) |
| `aether_spire_save_v1_backup` | Previous known-good save preserved automatically before overwriting active key |
| `sao_openworld_save_v1` | Read-only legacy fallback key |

## 2. Atomic Write Procedure (`SaveSystem.saveSnapshot`)

1. Attach `WorldManager.exportWorldSave()` into `snapshot.worldState` and stamp `version: 3`.
2. Validate full payload with `validateSaveSnapshot()`.
3. Serialize JSON and write to `aether_spire_save_v1_tmp`.
4. Read back `_tmp`, parse JSON, and re-validate schema.
5. If an existing valid save is present in `aether_spire_save_v1`, copy it into `aether_spire_save_v1_backup`.
6. Promote serialized payload to `aether_spire_save_v1` and remove `_tmp`.
7. On quota/storage exception, clean up `_tmp` and return `false` without corrupting the existing active save.
