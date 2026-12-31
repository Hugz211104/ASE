# AETHER SPIRE — LIVING NPC SCHEDULE SYSTEM (AS-008)

**Source of Truth:** [NpcScheduleTypes.ts](file:///d:/projectSAO/src/world/npc/NpcScheduleTypes.ts), [NpcScheduleDefinitions.ts](file:///d:/projectSAO/src/world/npc/NpcScheduleDefinitions.ts), [NpcScheduleValidator.ts](file:///d:/projectSAO/src/world/npc/NpcScheduleValidator.ts), [NpcScheduleManager.ts](file:///d:/projectSAO/src/world/npc/NpcScheduleManager.ts), [TownScheduleNpc.ts](file:///d:/projectSAO/src/entities/TownScheduleNpc.ts)

## 1. Havenfall Scheduled Residents (4 Authored 24-Hour Schedules)

All home, workplace, destination, and waypoint coordinates are verified walkable against `generateWorldMap('TOWN', 1).solidGrid` in [NpcScheduleValidator.test.ts](file:///d:/projectSAO/src/world/npc/NpcScheduleValidator.test.ts).

| NPC ID | Display Name | Home | Workplace | Daily Routine Summary |
| :--- | :--- | :---: | :---: | :--- |
| `npc_blacksmith` | **Thợ Rèn Brom** | `(8, 17)` | `(8, 10)` | `00:00` Sleep → `05:30` Wake → `06:30` Travel → `07:00` Forge Work → `12:00` Plaza Lunch → `13:00` Forge Work → `18:00` Inn Socialize → `19:00` Return Home → `22:00` Sleep |
| `npc_guild_receptionist` | **Lễ Tân Hội Aria** | `(22, 17)` | `(23, 6)` | `00:00` Sleep → `06:30` Travel to Guild → `07:30` Guild Desk → `12:30` Plaza Rest → `13:30` Quest Board → `18:30` Plaza Evening → `20:30` Return Home |
| `npc_innkeeper` | **Chủ Quán Trọ Mira** | `(5, 6)` | `(5, 6)` | `00:00` Night Desk → `06:00` Market Street Shopping `(15,19)` → `08:00` Host at Inn → `17:00` Lantern Socialize `(7,6)` → `22:00` Night Rest |
| `npc_town_guard` | **Đội Trưởng Vance** | `(15, 3)` | `(15, 4)` | `00:00` North Gate Watch → `06:00` Central Plaza Patrol `(15,9)` → `12:00` Market Street Patrol `(15,19)` → `17:00` Sunset Gate Watch `(15,4)` |

## 2. Movement, Collision & Interaction Preservation

- **No Mid-Gameplay Teleporting:** During live play, schedule transitions push authored collision-free waypoints into `waypointQueue` and `stepMovement()` advances smoothly while checking `solidGrid`.
- **Region Load / Offline Reconciliation:** When entering Havenfall or loading a save after offline elapsed time, `reconcileAllForClock(minuteOfDay, true)` places NPCs at their logical schedule destination before rendering.
- **Interaction Pause/Resume:** Talking to a scheduled NPC (`[F]`) pauses its schedule movement via `pauseNpcForInteraction(npcId)` and resumes safely once the player walks away. Existing `BlacksmithNpc` forging & alchemy services remain 100% accessible.
