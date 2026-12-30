# TECHNICAL SPECIFICATION: SAO SEMI-OPEN WORLD ACTION RPG (END-TO-END)

## 0. MỤC TIÊU & RÀNG BUỘC KIẾN TRÚC BẮT BUỘC
Chuyển đổi vòng lặp gameplay hiện tại (phòng vuông kiểu Soul Knight) sang **Action RPG Bán-Thế Giới Mở (Semi-Open World) phong cách Sword Art Online**:
`Thị Trấn (An toàn / Rèn & Pha chế) ↔ Cánh Đồng Mở 64x64 (Săn bãi quái / Đập quặng / Nhặt đồ & nguyên liệu) → Đấu Trường Boss (Mở tầng mới)`.
**Bỏ hoàn toàn hệ thống tiền tệ / shop mua bán bằng tiền.** Mọi sức mạnh đến từ săn quái, phá mỏ, phân rã đồ dư và tự rèn nâng cấp.

### Ràng buộc kỹ thuật không được vi phạm:
1. **Bảo toàn 100% Combat & Bộ phím đã test tốt:**
   - `WASD` / Arrows: Di chuyển 8 hướng.
   - `LMB` / `J`: Đánh thường (3 nhịp 1 kiếm, 4 nhịp Song Kiếm).
   - `RMB`: Parry (`0.22s`, chặn 100% DMG, phản đạn, gây STAGGER `1.2s`). Bắt buộc giữ `disableContextMenu()`.
   - `Mouse 4 (button === 3)` hoặc `C`: Đỡ đòn thường (Block/Guard, giảm 70% DMG, tiêu hao thanh Guard, Guard=0 -> Guard Break).
   - `Space` / `Shift`: Dash i-frames.
   - `Q`: Sonic Leap | `E`: Horizontal Square | `R`: Ultimate (`Vorpal Strike` / `Starburst Stream`).
   - `F`: Tương tác (NPC, Rương, Nhặt trang bị, Cổng dịch chuyển, Lối ra vào khu vực).
   - `M`: Tắt/mở âm thanh | `ESC`: Menu dọc SAO (tạm dừng gameplay, giữ UI audio hoạt động).
2. **Phím bổ sung mới:**
   - `I` hoặc `Tab`: Mở/Đóng Túi đồ & Trang bị (`preventDefault()` cho `Tab`).
   - `T`: Kích hoạt Pha Lê Dịch Chuyển về Thị Trấn (tụ lực `1.5s`, chỉ dùng ở `FIELD`).
   - `1`: Uống Bình Máu tự chế (`+45% Max HP`, hồi chiêu `3s`).
3. **Kỷ luật code & File size:**
   - MỌI file trong `src/` phải `<= 300` dòng (khuyến khích `<= 250` dòng).
   - CẤM hardcode thông số cân bằng trong file logic; gom toàn bộ vào `src/config/`.
   - Giữ `pixelArt: true`, `roundPixels: true`, `antialias: false`, `640x360`, Tile `32x32 px`.
   - Sau mỗi Mốc, BẮT BUỘC chạy `npx tsc --noEmit` và `npm run build` đạt `0` lỗi, cập nhật tiến độ vào `docs/PROGRESS.md` rồi mới sang mốc kế tiếp.

---

## 1. CẤU TRÚC THƯ MỤC CHUẨN (BỔ SUNG / TÁI CẤU TRÚC)
Giữ lại các module combat/audio/VFX đang chạy tốt, tổ chức mới các phần sau:
- `src/config/`: `constants.ts`, `balance.ts`, `itemsConfig.ts` (bảng nguyên liệu, công thức rèn/nâng cấp, drop table), `worldConfig.ts` (cấu hình 5 bãi quái, mỏ khoáng, màu biome từng tầng).
- `src/core/`: `EventBus.ts`, `StateMachine.ts`, `SaveSystem.ts` (lưu/tải `localStorage` có version schema).
- `src/world/`: `WorldMapGenerator.ts` (sinh layout Town / Field 64x64 / BossArena), `WorldRenderer.ts` (vẽ nền/đường/cây/tường + gộp collider tối ưu FPS), `CampSpawner.ts` (quản lý 5 bãi quái, leash, respawn), `HarvestManager.ts` (mỏ quặng, bụi thảo dược, rương ẩn), `ZoneManager.ts` (chuyển cảnh Town ↔ Field ↔ BossArena mượt kèm fade).
- `src/entities/`: `Player.ts`, `PlayerActions.ts`, `EnemyBase.ts`, `MeleeEnemy.ts`, `RangedEnemy.ts`, `ShieldEnemy.ts` (mới), `BossFloor1.ts`, `BossFloor2.ts` (mới), `NpcEntity.ts` (Thợ rèn, Đài hồi phục).
- `src/items/`: `ItemTypes.ts`, `ItemGenerator.ts` (roll phẩm chất + chỉ số), `LootDropManager.ts` (vật phẩm rớt trên đất, tia sáng, hút nguyên liệu, tooltip so sánh), `InventorySystem.ts`, `StatCalculator.ts` (tính tổng chỉ số cuối từ Base + Equip + Upgrade).
- `src/ui/`: `SaoHud.ts`, `BossHud.ts`, `WorldMinimap.ts`, `InventoryOverlay.ts`, `BlacksmithOverlay.ts`, `FloorSelectOverlay.ts`, `SaoOverlays.ts`.
- `src/scenes/`: `BootScene.ts`, `TitleScene.ts`, `GameScene.ts`, `UIScene.ts`.

---

## 2. MỐC 1 — THẾ GIỚI BÁN-MỞ (TOWN ↔ FIELD 64x64 ↔ BOSS ARENA)

### 2.1. Khu 1: Thị Trấn Khởi Đầu (`TOWN` — `30x24` tiles = `960x768 px`)
- **An toàn tuyệt đối:** Không có quái, không thể bị mất máu. Vừa đặt chân vào `TOWN`, tự động chuyển toàn bộ `tripMaterials` vào `stashedMaterials` (cất kho an toàn) và gọi `SaveSystem.save()`.
- **Bố cục cố định rõ ràng:**
  - Quảng trường lát đá ở giữa (`x: 10..20, y: 8..16`).
  - **Đài Hồi Phục (Healing Fountain)** tại `(15, 12)`: Player đứng trong bán kính `2.5` tiles tự động hồi `25 HP/s` và đầy thanh Guard (kèm hạt sáng xanh nhẹ).
  - **Khu Lò Rèn (Blacksmith)** tại `(8, 10)`: Đặt `npc_smith.png` + đe rèn, lại gần hiện gợi ý `[F] Blacksmith`, bấm `F` mở `BlacksmithOverlay`.
  - **Cổng Dịch Chuyển Tầng (Teleport Gate)** tại `(22, 10)`: Đặt `portal_crystal.png`, lại gần bấm `F` mở `FloorSelectOverlay` cho phép chọn dịch chuyển trực tiếp sang Cánh Đồng của bất kỳ tầng nào đã mở khóa (`1..maxUnlockedFloor`).
  - **Cổng Bắc Ra Đồng (North Exit)** tại `(14..16, 1)`: Đi bộ qua vùng trigger (hoặc bấm `F`) chuyển mượt sang Cổng Nam của `FIELD` tầng đang chọn.

### 2.2. Khu 2: Cánh Đồng Săn Quái (`FIELD` — `64x64` tiles = `2048x2048 px`)
- **Bỏ hoàn toàn cơ chế khóa cửa phòng kiểu Soul Knight.**
- **Thuật toán sinh map (`WorldMapGenerator.ts`):**
  - Viền ngoài dày `2` tiles là ranh giới đá/cây không thể vượt qua.
  - **Hệ thống đường mòn đất (`dirt_path_01.png`, rộng 3–4 tiles)** đảm bảo 100% thông suốt không bị cây chắn: chạy dọc trục chính từ **Cổng Nam `(32, 60)` (về Thị Trấn)** → **Ngã Tư Trung Tâm `(32, 34)`** → **Cổng Tháp Boss ở Cực Bắc `(32, 4)`**, kèm các nhánh rẽ sang 4 góc dẫn tới các Bãi Quái.
  - **Cảnh quan & Vật cản:** Rải cụm cây (`tree_obstacle.png`) và đá tảng tạo địa hình mở tự nhiên nhưng luôn chừa khoảng trống quanh trục đường và tâm bãi quái (bán kính trống `>= 5` tiles quanh tâm bãi). **Gộp các khối vật cản kề nhau thành collider hình chữ nhật lớn** (giống kỹ thuật gộp tường Chặng 1) để đảm bảo `60 FPS` ổn định.
  - **Đổi tông màu Biome theo Tầng:**
    - Tầng 1, 4, 7...: Đồng cỏ xanh sáng (tint mặc định).
    - Tầng 2, 5, 8...: Rừng rêu tối (tint xanh ngọc trầm `#9ad4c4`).
    - Tầng 3, 6, 9...: Cao nguyên tro tàn (tint đỏ xám `#d9a79c`).
- **5 Bãi Quái (`CampSpawner.ts`) phân tầng độ khó từ Nam lên Bắc:**
  1. `Camp 1 (Tây Nam, ~16,48)`: 3 `MeleeEnemy` (dễ, tập luyện & farm Nanh Quái).
  2. `Camp 2 (Đông Nam, ~48,48)`: 2 `MeleeEnemy` + 2 `RangedEnemy`.
  3. `Camp 3 (Tây Trung, ~14,28)`: 2 `ShieldEnemy` + 2 `RangedEnemy`.
  4. `Camp 4 (Đông Trung, ~50,28)`: 2 `MeleeEnemy` + 2 `ShieldEnemy` + 1 `RangedEnemy`.
  5. `Camp 5 — Bãi Elite Mini-Boss (Bắc-Tây hoặc Bắc-Đông, ~18,12)`: 1 **Elite Monster** (kích thước `1.35x`, viền hào quang tím, HP `3x`, ATK `1.5x`, chắc chắn rớt đồ `Rare/Epic` + `Boss Core`) + 2 quái hộ vệ.
- **Cơ chế Tuần tra, Leash & Hồi sinh:**
  - `PATROL`: Quái đi bộ chậm ngẫu nhiên quanh tâm bãi (`radius <= 4 tiles`).
  - `AGGRO`: Phát hiện Player trong tầm `7.5 tiles` (hoặc bị đánh trúng) -> báo hiệu `!` và đuổi đánh (các quái trong cùng bãi cách nhau `< 5 tiles` hỗ trợ theo).
  - `LEASH_RETURN`: Nếu bị kéo ra xa tâm bãi `> 13 tiles`, quái ngừng tấn công, bật trạng thái miễn nhiễm sát thương, chạy về tâm bãi tốc độ `1.5x` và hồi đầy máu để tránh bug kéo cả map về 1 chỗ.
  - `RESPAWN`: Quái chết sẽ đếm ngược `25s` rồi hồi sinh tại bãi (nếu Player đang đứng cách điểm sinh `< 8 tiles` thì trì hoãn thêm `3s` để không đẻ đè lên mặt người chơi).
- **Mỏ Khoáng, Thảo Dược & Rương Ẩn (`HarvestManager.ts`):**
  - Sinh `6` Mỏ Quặng (`ore_node.png`) gần các cụm đá/rìa bãi quái: Player vung kiếm chém `3` nhát (có rung nhẹ + tia lửa + SFX kim loại) sẽ vỡ ra rớt `1–3 Iron Ore` (và `35%` rớt `1 Crystal Shard`). Tự mọc lại sau `40s`.
  - Sinh `5` Bụi Thảo Dược (vẽ pixel cụm lá phát sáng xanh lá nhẹ): chém `1` nhát hoặc bấm `F` hái được `1–2 Healing Herb`. Tự mọc lại sau `40s`.
  - Sinh `2` Rương Ẩn (`chest_closed.png`) ở góc khuất map: bấm `F` mở 1 lần mỗi lượt vào tầng, chắc chắn rớt `1` trang bị `Rare/Epic` + nguyên liệu.
- **Cổng Tháp Boss (`(32, 4)`):** Lại gần bấm `F` để bước vào `BOSS_ARENA` của tầng hiện tại.

### 2.3. Khu 3: Đấu Trường Boss (`BOSS_ARENA` — `24x18` tiles) & Minimap
- Phòng đấu kín hình chữ nhật rộng thoáng, có cột đá trang trí ở 4 góc. Khi bước vào sâu `2` tiles sẽ hiện tên Boss, khóa lối lui và bật nhạc Boss.
- **Minimap thế giới mở (`WorldMinimap.ts`):**
  - Ở `TOWN`: hiện khung làng, chấm vàng (Thợ rèn), xanh lá (Đài hồi máu), xanh dương (Cổng dịch chuyển), trắng (Player).
  - Ở `FIELD`: vẽ thu nhỏ địa hình đường mòn + đánh dấu màu từng điểm: Trắng (Player), Xanh cyan (Cổng về làng), Cam (Bãi quái còn sống), Xám mờ (Bãi đã dọn), Tím (Elite Mini-Boss), Đỏ (Cổng Tháp Boss), Vàng nhạt (Mỏ quặng gần).

---

## 3. MỐC 2 — QUÁI KHIÊN & BOSS TẦNG 2 (`THE GLEAM EYES`)

### 3.1. Quái Khiên (`src/entities/ShieldEnemy.ts`)
- Sprite `enemy_shield.png` (`32x32`). Lưu vector hướng nhìn (`facingAngle`) xoay chậm theo Player.
- **Cơ chế Khiên mặt trước:** Mọi đòn đánh thường từ góc lệch `<= 60°` so với hướng mặt của nó sẽ bị **BLOCKED** (chỉ nhận `20%` sát thương, không bị knockback, hiện chữ `"BLOCKED"`, bật tia lửa + tiếng kim loại).
- **3 cách khắc chế chuẩn Action RPG:**
  1. Dash vòng ra sau lưng (`góc > 60°`) đánh gây `100%` sát thương.
  2. Dùng `Q` (Sonic Leap) hoặc `R` (Ultimate): xuyên khiên gây `100%` sát thương và **PHÁ KHIÊN** trong `2.5s` (tắt giảm sát thương).
  3. Dùng `RMB` Parry đúng lúc nó bổ rìu -> kích hoạt `STAGGER 1.5s`, hạ khiên và nhận `+50%` sát thương.

### 3.2. Boss Tầng 2 — The Gleam Eyes (`src/entities/BossFloor2.ts`)
- Luân phiên Boss: Tầng lẻ (`1, 3, 5...`) gặp `BossFloor1` (*Illfang*); Tầng chẵn (`2, 4, 6...`) gặp `BossFloor2` (*The Gleam Eyes*). Scale máu & sát thương `+25%` mỗi tầng.
- Sprite `boss_gleameyes.png` (`48x48`), State Machine chặt chẽ, mọi đòn đều có vùng báo đỏ (`telegraph`):
  1. **Sweeping Slash:** Báo đỏ hình quạt `160°` (bán kính `88px`) trong `0.55s` -> vung đại đao 2 nhịp trái–phải liên tiếp (nhịp 2 nhanh hơn `0.35s`).
  2. **Blue Flame Breath:** Tụ sáng xanh + báo hình nón `60°` dài `180px` trong `0.7s` -> phun `3` loạt, mỗi loạt `5` cầu lửa xanh (`135 px/s`). Player có thể chém rụng đạn bằng kiếm/E/R hoặc Parry phản ngược lại Boss.
  3. **Leap Crush:** Khóa tọa độ Player, vẽ vòng tròn đỏ (`radius 56px`, `0.65s`) -> nhảy đáp xuống gây AoE lớn + rung màn hình mạnh.
  4. **Phase 2 (`<= 45% HP`):** Gầm đẩy lùi Player xung quanh, bật hào quang xanh–đỏ nhấp nháy (nhớ giữ màu nền khi flash trúng đòn, không `clearTint()` xóa mất), tốc độ tăng `25%`, mở khóa đòn **Chasing Eruptions**: sinh liên tiếp `3` vòng nổ đỏ ngay dưới chân Player cách nhau `0.45s` (mỗi vòng nổ sau `0.6s`).
- **Phần thưởng hạ Boss:**
  - Nổ pha lê 36 mảnh + banner `"CONGRATULATIONS - FLOOR X CLEARED"`.
  - Mở khóa tầng kế tiếp (`maxUnlockedFloor = Math.max(maxUnlockedFloor, floor + 1)`). Nếu là lần đầu hạ Boss Tầng 1 -> mở khóa ô **Off-Hand (Song Kiếm)** và báo `"DUAL BLADES SLOT UNLOCKED"`.
  - Rớt trực tiếp `1–2 Boss Core` + `1` trang bị **Epic** ngay tại đấu trường.
  - Hiện 2 Cổng: Cổng Trắng (`[F] Return to Town`) và Cổng Xanh (`[F] Advance to Floor X+1`).

---

## 4. MỐC 3 — HỆ THỐNG TRANG BỊ, RỚT ĐỒ, TÚI ĐỒ & TÍNH CHỈ SỐ

### 4.1. Cấu trúc Dữ liệu (`src/items/ItemTypes.ts`, `src/config/itemsConfig.ts`)
- **5 Nguyên liệu (stack không giới hạn):**
  - `iron_ore` (Quặng Sắt — đập mỏ, phân rã đồ).
  - `monster_fang` (Nanh Quái — rớt từ mọi quái).
  - `healing_herb` (Thảo Dược — hái bụi cây ngoài đồng, rớt nhẹ từ quái).
  - `crystal_shard` (Mảnh Pha Lê — đập mỏ hiếm, quái mạnh, phân rã đồ Rare/Epic).
  - `boss_core` (Lõi Boss — chắc chắn rớt từ Elite Mini-Boss & Boss Tầng).
- **3 Ô Trang bị (`EquipSlot`):** `mainHand` (Kiếm chính), `offHand` (Kiếm phụ — mở sau Boss Tầng 1 hoặc rèn *Dark Repulser*), `armor` (Áo choàng / Giáp).
- **Phẩm chất (`Rarity`) & Bảng Roll chỉ số (`ItemGenerator.ts`):**
  - `common` (Trắng `#e2e8f0`): Hệ số `1.0x`, `1` dòng chỉ số chính (`ATK` cho kiếm, `Max HP` cho giáp).
  - `rare` (Xanh dương `#38bdf8`): Hệ số `1.3x`, `1` chỉ số chính + `1` chỉ số phụ (`Crit%`, `Max Guard`, hoặc `CDR%`).
  - `epic` (Tím `#c084fc`): Hệ số `1.65x`, `1` chỉ số chính + `2` chỉ số phụ + tên đặc biệt.
  - Scale nhẹ theo số tầng rơi đồ (`1 + (floor - 1) * 0.18`).
- **Tỷ lệ rớt (`balance.ts`):**
  - Quái thường: `80%` rớt `1–2 Monster Fang`, `22%` rớt trang bị (`75% Common / 22% Rare / 3% Epic`).
  - Quái Khiên: `100%` rớt `2 Monster Fang`, `30%` rớt `1 Crystal Shard`, `35%` rớt trang bị (`50% Common / 40% Rare / 10% Epic`).
  - Elite Mini-Boss: `100%` rớt `1 Boss Core` + `2 Crystal Shard` + `1` trang bị (`70% Rare / 30% Epic`).

### 4.2. Rớt đồ ngoài thế giới (`LootDropManager.ts`)
- Vật phẩm rớt ra nhảy cong nhẹ (`tween`) xuống đất kèm cột sáng theo phẩm chất (nguyên liệu màu vàng/xanh nhẹ, trang bị màu trắng/xanh/tím).
- **Nguyên liệu:** Tự động bay hút vào Player khi vào tầm `60px` kèm tiếng leng keng + dòng thông báo nổi nhỏ (`+2 Iron Ore`). Cộng vào `tripMaterials` (đang mang trên người).
- **Trang bị:** Nằm trên đất; khi Player đứng gần (`<= 44px`), hiện **Popup So Sánh nhanh** (tên, phẩm chất, chỉ số kèm mũi tên xanh `▲` tăng / đỏ `▼` giảm so với món đang mặc ở slot đó) và nút `[F] Pick Up` (tự động đưa vào kho nếu túi chưa đầy `24` ô).

### 4.3. Tổng hợp Chỉ số & Túi đồ SAO (`StatCalculator.ts`, `InventoryOverlay.ts`)
- `StatCalculator.ts` là nguồn sự thật duy nhất tính chỉ số cuối:
  - `upgradeMultiplier = 1 + item.upgradeLevel * 0.12`.
  - Khi trang bị cả `mainHand` và `offHand`: kích hoạt tự động chế độ **Dual Blades** (combo 4 nhịp nhanh hơn 25%, `R` chuyển sang *Starburst Stream*, cộng thêm `60%` chỉ số của kiếm phụ để không phá vỡ cân bằng).
- **Giao diện Túi đồ (`I` / `Tab`):**
  - Tạm dừng `GameScene`, giữ nguyên UI SFX.
  - **Cột trái:** 3 ô đang mặc (`Main Hand`, `Off Hand` hiện ổ khóa nếu chưa mở, `Cloak/Armor`) + bảng tổng chỉ số (`ATK`, `Max HP`, `Crit %`, `Max Guard`, `CDR %`).
  - **Cột phải (2 Tab):**
    - *Tab Gear (tối đa 24 ô):* Click vào món đồ để xem chi tiết so sánh, bấm **`[EQUIP]`** để mặc/đổi ngay hoặc **`[SALVAGE]`** để phân rã món dư lấy `Iron Ore` (`2/4/7` theo phẩm chất + hoàn trả `50%` quặng đã cường hóa) và `Crystal Shard` (`0/1/2`).
    - *Tab Materials:* Hiển thị rõ số lượng `Stashed (An toàn)` và `Trip (Đang mang theo)` của cả 5 loại nguyên liệu.

---

## 5. MỐC 4 — LÒ RÈN THỊ TRẤN, PHA CHẾ, PHA LÊ DỊCH CHUYỂN & LƯU GAME

### 5.1. Giao diện Lò Rèn (`src/ui/BlacksmithOverlay.ts` — bấm `F` cạnh Thợ Rèn)
Gồm 3 Tab sạch sẽ mang phong cách cửa sổ kính mờ SAO:
1. **Tab 1 — Upgrade (`+0` → `+10`, tỷ lệ thành công 100%):**
   - Chọn 1 trong các món đang mặc để cường hóa. Hiển thị rõ chỉ số trước → sau (`ATK 24 → 27`) và nguyên liệu yêu cầu:
     - Cấp `+1` đến `+4`: `3 * nextLvl` `Iron Ore` + `2 * nextLvl` `Monster Fang`.
     - Cấp `+5` đến `+7`: `4 * nextLvl` `Iron Ore` + `2 * nextLvl` `Monster Fang` + `2 * (nextLvl - 4)` `Crystal Shard`.
     - Cấp `+8` đến `+10`: `5 * nextLvl` `Iron Ore` + `3 * nextLvl` `Monster Fang` + `4` `Crystal Shard` + `1` `Boss Core`.
   - Đạt `+5` và `+8` tăng độ rực của hiệu ứng vệt chém kiếm trong chiến đấu.
2. **Tab 2 — Forge Special (Rèn Trang Bị Huyền Thoại cố định):**
   - **Elucidator (Epic Main Sword):** `12 Iron Ore + 6 Crystal Shard + 2 Boss Core` (ATK cực cao + `+15% Crit`).
   - **Dark Repulser (Epic Off-Hand Sword):** `12 Iron Ore + 6 Crystal Shard + 2 Boss Core` (rèn xong tự mở khóa luôn ô Song Kiếm nếu chưa mở + `+15% CDR`).
   - **Blackwyrm Coat (Epic Armor):** `10 Iron Ore + 8 Monster Fang + 2 Boss Core` (`+60 Max HP`, `+35 Max Guard`, tăng khung Parry thêm `+0.04s`).
3. **Tab 3 — Alchemy (Pha chế Bình Máu):**
   - Công thức: `2 Healing Herb + 1 Crystal Shard → +1 HP Potion` (mang tối đa `5` bình, bấm `1` uống hồi `45% Max HP`, hồi chiêu `3s`). Hiển thị ô Bình Máu nhỏ kèm số lượng cạnh 3 ô chiêu `Q-E-R` trên HUD.

### 5.2. Pha Lê Dịch Chuyển (`T`), Cơ chế Chết & Lưu Game (`SaveSystem.ts`, `TitleScene.ts`)
- **Pha Lê Dịch Chuyển (`T`):**
  - Chỉ kích hoạt khi ở `FIELD` (ở `TOWN` hoặc `BOSS_ARENA` hiện toast cảnh báo ngắn).
  - Bắt đầu kênh tụ lực `1.5s` (hiện thanh tiến trình + vòng pha lê xanh xoay quanh chân Player). Di chuyển quá nhanh, Dash hoặc nhận sát thương sẽ hủy tụ lực (`"Teleport Interrupted!"`).
  - Tụ lực xong: phát tiếng pha lê dịch chuyển, chuyển thẳng về Quảng Trường `TOWN`, cất an toàn toàn bộ `tripMaterials` và tự động lưu game.
- **Cơ chế Chết hợp lý cho RPG (không xóa sạch tiến độ):**
  - Khi HP về `0`: nổ pha lê + màn hình `"YOU ARE DEAD"` hiện thống kê chuyến đi.
  - Bấm `RESPAWN IN TOWN`: giữ nguyên toàn bộ trang bị đã mặc, túi đồ, tầng đã mở và `stashedMaterials`; chỉ rơi mất `30%` số lượng `tripMaterials` vừa farm chưa kịp đem về làng. Hồi sinh đầy máu tại Đài Hồi Phục trong `TOWN`.
- **Save System (`localStorage`, key `sao_openworld_save_v1`):**
  - Lưu: `version`, `currentFloor`, `maxUnlockedFloor`, `dualBladesUnlocked`, `potions`, `equipped`, `bag`, `stashedMaterials`, `stats` (`bestFloor`, `totalKills`).
  - Tự động lưu khi: về `TOWN`, cường hóa/rèn/pha chế, trang bị/phân rã đồ, hoặc hạ Boss.
  - Có nút `Save & Title` trong menu `ESC`.
- **Màn hình Mở đầu (`TitleScene.ts`):**
  - Khởi động game luôn vào `TitleScene` (nền tối + hiệu ứng cột dữ liệu xanh cyan bay lên).
  - Nút **`LINK START`** (tiếp tục file save nếu có, hoặc tạo mới với 1 kiếm khởi đầu + 1 áo choàng khởi đầu + 2 Bình Máu).
  - Nút **`NEW GAME`** (nếu đã có save thì bấm 2 lần xác nhận `"CONFIRM RESET?"` để tránh xóa nhầm).
  - Hiển thị góc dưới: `Best Floor` và `Total Kills`.

---

## 6. MỐC 5 — ASSET TĨNH NANO BANANA & KIỂM THỬ END-TO-END

### 6.1. Sinh đúng 7 Asset tĩnh mới (qua `image-generator` + `tools/process_pixel.py`)
Chỉ gọi sinh **1 frame tĩnh duy nhất** mỗi ảnh, nền `#FF00FF`, chạy `process_pixel.py` khử viền hồng + resize `NEAREST` vào `public/assets/generated/`, luôn giữ fallback Graphics trong `FallbackTextures.ts`:
1. `grass_tile_01.png` (`32x32`): Nền cỏ xanh top-down 2D pixel liền mạch cho Cánh Đồng.
2. `dirt_path_01.png` (`32x32`): Đường mòn đất sỏi top-down 2D pixel.
3. `tree_obstacle.png` (`32x32`): Cây xanh tán tròn top-down pixel làm vật cản.
4. `ore_node.png` (`32x32`): Khối đá quặng gắn tinh thể pha lê xanh dương.
5. `npc_smith.png` (`32x32`): NPC thợ rèn tóc hồng cầm búa rèn.
6. `enemy_shield.png` (`32x32`): Hiệp sĩ/quái giáp nặng cầm khiên lớn.
7. `boss_gleameyes.png` (`48x48`): Quái thú quỷ xanh dương cầm đại đao.

### 6.2. Cổng kiểm thử bắt buộc trước khi bàn giao
1. **Audit ảnh:** Script Python xác nhận 100% ảnh trong `public/assets/generated/` đúng kích thước (`32x32` / `48x48`) và `magenta = 0`.
2. **Audit code:** 100% file trong `src/` `<= 300` dòng; `npx tsc --noEmit` -> `0` lỗi; `npm run build` -> thành công.
3. **Audit chạy thật trên Chrome DevTools (`http://localhost:5173/`):**
   - Kiểm tra `TitleScene` hiển thị đẹp, không lỗi console/404.
   - Click `LINK START` -> xác nhận vào `TOWN`, thấy NPC Thợ Rèn, Đài Hồi Phục, Cổng Dịch Chuyển, HUD `Q-E-R` + ô Bình Máu `1` + Minimap.
   - Mở thử Túi đồ (`I`) và Lò Rèn (`F`) đảm bảo không văng lỗi null reference.
   - Ghi nhận mọi rủi ro hoặc phần chưa bấm test tay trong báo cáo cuối.