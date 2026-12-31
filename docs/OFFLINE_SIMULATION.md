# AETHER SPIRE — OFFLINE TIME SIMULATION (AS-008)

**Source of Truth:** `WorldClockController.applyOfflineElapsed()` in [WorldClock.ts](file:///d:/projectSAO/src/world/WorldClock.ts)

## 1. Bounded Deterministic Catch-Up Rules

- **Cap:** `DEFAULT_MAX_OFFLINE_GAME_MINUTES = 720` (**12 in-game hours** max per load; configurable via `setMaxOfflineGameMinutes()`).
- **No Frame-by-Frame Simulation:** Calculates `rawGameMinutes = floor((elapsedRealMs / 60_000) * timeScale)` in O(1), clamps to `[0, maxOfflineGameMinutes]`, and advances `WorldClock` in a single atomic integer step before reconciling Havenfall NPC schedules.
- **Clock Tamper / Invalid Timestamp Safety:** If `nowWallMs <= lastSimulatedWallMs` or either timestamp is non-finite/non-positive, returns `{ appliedGameMinutes: 0, invalidTimestamp: true }` and never subtracts time or corrupts state.
- **Scope Boundary:** Offline simulation advances `WorldClock` and reconciles Havenfall NPC positions only. Resource respawns, merchant economy, monster ecology, and dynamic world events are explicitly deferred to AS-009+.
