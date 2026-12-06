# GAME DESIGN DOCUMENT — PROJECT CORE PEEL / Crust & Core

Nguồn: người dùng cung cấp trong chat ngày 2026-12-07. Tài liệu này ghi lại đặc tả MVP; các chỗ thiếu hoặc mâu thuẫn đã được hỏi và quyết định trong [DECISIONS.md](DECISIONS.md). Không suy rộng sang multiplayer hoặc game desktop trong MVP.

## 1. Tổng quan

Incremental / Resource Collection & Processing, 2D top-down pixel art. Web prototype Vite + TypeScript + HTML5 Canvas 2D thuần, không game engine bên thứ ba. Logic/render tách biệt để có thể đóng gói Tauri/Electron về sau.
Người chơi điều phối máy thu thập từ trạm ở tâm tiểu hành tinh, tách Geode trong trạm và nâng cấp công nghệ. Bề mặt được gọt từ từng ô nhỏ đến các mảng Macro biến mất khi zoom out. Mục tiêu 12–15 phút để dọn 100% hành tinh đầu tiên.

## 2. Kiến trúc và hiệu năng

- Mục tiêu ổn định 60–120 FPS với hàng nghìn ô và hàng trăm hạt.
- Lưới 64×64, mỗi ô 8×8 pixel thế giới. Dùng Uint8Array phẳng type/hp/maxHp; không object/class riêng cho từng ô.
- OffscreenCanvas lưu bề mặt; chỉ cập nhật ô dirty khi nhận sát thương hoặc bị phá.
- Mọi context đặt imageSmoothingEnabled=false.
- Object pool cho bụi vỡ, resource orbs và sóng xung kích.
- Cấu trúc: core (loop, state, economy, save), world (grid/map/LOD), entities (harvester/beacon/pools), station (Geode/auto/manual), audio (WebAudio thuần), render (canvas/buffer/camera), ui (HUD/drawer/lab).

## 3. Cơ chế

### 3.1 Ba mắt xích

1. Máy từ trạm bay đến mục tiêu, đào ô và hút hạt vào khoang. Đầy khoang thì về trạm với tốc độ 2,5× chiều đi.
2. Kho Thô bắt đầu chứa 5 đơn vị. Khi đầy, máy về lơ lửng kèm FULL, giữ hàng và ngưng khai thác cho đến khi có chỗ.
3. Khoáng thô vào buồng Geode, tinh luyện thành tiền nâng cấp.

### 3.2 Khoang Geode

Bấm trạm/Space chuyển mượt sang nội thất, dùng split screen hoặc nội thất phóng lớn nhưng vẫn quan sát được tiến độ ngoài hành tinh.
Khoáng rơi lên bàn rung thành Geode pixel, vỏ xám bọc lõi sáng. Rê/vuốt ngang 2–3 lần làm vỡ; tạo bụi pixel, rung nhẹ 2px, âm pha lê tăng cao độ theo combo. Lõi trượt vào phễu trước khi cộng tiền.
Có búa/laser tự động chậm chạy nền. Phá thủ công liên tiếp 10 Geode cho cả đội +50% tốc độ đào trong 15 giây.

### 3.3 Cờ mục tiêu

Click trái trên hành tinh để đặt cờ có vòng quét sáng. Máy ưu tiên ô tiếp xúc khoảng trống gần cờ nhất; chưa có cờ thì gần trạm nhất.

### 3.4 Camera và Macro LOD

- Cuộn chuột zoom mượt về con trỏ 0,8×–6×.
- Giữ chuột phải/giữa pan có quán tính.
- > 3×: lưới từng ô; 1,5×–3×: mờ viền nhỏ, chuyển sang 2×2; <1,5×: lưới 4×4.
- Cụm 4×4 đã dọn trên 75% tự mờ rồi thu gom phần còn lại khi zoom out.

## 4. Hành tinh Bụi

Hình tròn bán kính 32 ô trong lưới 64×64. Vùng 5×5 quanh tâm được dọn sẵn làm trạm.

| Loại           | Màu             |  HP | Phân bố              | Hành vi / tinh luyện                                                 |
| -------------- | --------------- | --: | -------------------- | -------------------------------------------------------------------- |
| DUST_TILE      | nâu ấm/hổ phách |  10 | bán kính 18–32       | 1 Bụi                                                                |
| STONE_TILE     | xanh xám        |  30 | bán kính 5–18        | 2 Bụi                                                                |
| HEAVY_CORE     | tím sẫm sáng    |  45 | cụm 2–3 ô vành trong | chiếm 3 khoang, giảm 50% tốc độ về, 6 Bụi +1 Lõi                     |
| ZERO_G_CRYSTAL | cyan            |  20 | ngoài và trung       | hạt trôi ra không gian; cần hút từ tính hoặc người chơi rê/click tóm |
| RESONANT_NODE  | vàng sáng       |  80 | chôn trong đá dày    | khi vỡ AoE phá/làm nứt 8 ô thường xung quanh                         |

## 5. Kinh tế

Bụi Năng Lượng nâng ba mắt xích; Lõi Tinh Khiết mở công nghệ. Bản GDD gửi ban đầu để trống công thức tăng giá; xem quyết định đã xác nhận.

| Nhánh    | Nâng cấp             | Giá gốc | Hiệu quả/cấp                        |              Max ghi trong GDD gốc |
| -------- | -------------------- | ------: | ----------------------------------- | ---------------------------------: |
| Thu thập | Động cơ              |  10 Bụi | +15% bay                            |                                 15 |
| Thu thập | Mũi cắt              |  12 Bụi | +5 HP/s                             |                                 15 |
| Thu thập | Khoang máy           |  15 Bụi | 1→2→4→7→12→20                       | 6 (đã hỏi và sửa thành 5 lần nâng) |
| Thu thập | Thêm máy             |  80 Bụi | +1, mua tối đa 3 lần                |                                  3 |
| Sức chứa | Kho Thô              |  15 Bụi | 5→12→25→45→80→150                   | 6 (đã hỏi và sửa thành 5 lần nâng) |
| Xử lý    | Búa tự động          |  20 Bụi | +25% tốc độ                         |                                 12 |
| Xử lý    | Bán kính vuốt        |  18 Bụi | +20%                                |                                  8 |
| Xử lý    | Hiệu suất tinh luyện |  35 Bụi | +15% Bụi                            |                                 10 |
| Tech     | Con trỏ từ tính      |   2 Lõi | hút Zero-G và sát thương phụ vỏ bụi |                                  1 |
| Tech     | Relay                |   4 Lõi | cờ thành điểm nộp hàng              |                                  1 |

Cột mốc:

- 25%: sóng toàn bản đồ, mở rộng tầm nhìn sương mù, +1 máy miễn phí.
- 50%: ×2 tốc độ bay về.
- 75%: Siêu Cộng Hưởng, tự gom cụm 4×4 đã dọn trên 60%.

## 6. UI và âm thanh

Nền #090A0F; panel #12151E, viền #262B3D; nhấn cyan #38BDF8 và amber #FBBF24.
HUD trên có tiến độ 0,0–100%, Bụi, Lõi. HUD dưới có Khoang [Space], Kho Thô cảnh báo nhấp nháy khi >=90%, zoom. Bên phải là ngăn nâng cấp thu gọn, nhãn TẮC NGHẼN cho nhánh tụt hậu.
SFX AudioContext thuần: gọt tần số thấp, tách vỏ và chuông tăng pitch theo combo, chuông nhận tài nguyên, sóng cột mốc. Có nút bật/tắt.

## 7. Thực hiện tuần tự và DoD

1. Khởi tạo Vite/TS/Canvas; grid TypedArray, map tròn/safe zone, offscreen dirty, trạm/FPS/%. DoD: sắc nét, rõ tầng, 60+ FPS.
2. Pool debris/orbs; máy trạng thái và về 2,5×; cờ và ô biên. DoD: đặt cờ, máy đào/hút/về/nộp Kho Thô.
3. Camera zoom/pan/inertia, grid LOD và dọn >75%. DoD: mượt, không giật chuyển mức.
4. Nội thất, Geode vật lý/vuốt/auto, âm thanh, combo10/buff. DoD: thao tác mượt, phản hồi tức thì, trả đúng Bụi.
5. Economy lũy tiến, FULL, bảng ba nhánh, thưởng 25/50/75. DoD: nâng cấp và tương tác ba mắt xích rõ, đủ thưởng.
6. Khoáng hiếm/hành vi, Tech Lab, toàn vòng 0–100%, cân bằng 12–15 phút, tổng kết. DoD: không runtime error, kiểm tra bộ nhớ và trải nghiệm đầy đủ.

Các phase chỉ được đánh dấu hoàn tất sau khi kiểm tra: xem [PHASES.md](PHASES.md).

## Hiệu chỉnh sau khi chơi thử

Theo yêu cầu sửa lỗi của người dùng: cờ chỉ hướng đào từ vùng trống nối với trạm ra phía cờ, không cho máy bắt đầu từ mép ngoài hoặc hố rời gần cờ. Cập nhật này thay cách hiểu biên ở mục 3.3; các tham số kinh tế giữ nguyên. Save đang có được giữ và các lệnh đào ngoài biên hợp lệ được chọn lại khi chạy bản sửa.

## Hiệu chỉnh khoang theo phản hồi người chơi

Khoang tinh luyện là một màn riêng nhìn từ mắt nhân vật, có bàn phối cảnh, tay/búa, dụng cụ và khoáng vật được vẽ chi tiết. Không dùng split screen hoặc HUD bản đồ. Chuyển qua nút Khoang/Space và về bằng nút Bản đồ/Space. Khoang chỉ hiện tồn kho, Bụi/Lõi và trạng thái làm việc.
Giai đoạn đầu tự lấy mẻ từ khay thô và đập đá. Lõi tự vào khay. Cấp liệu và đập chỉ tự động sau khi mua nâng cấp; giữ giá gốc 20 Bụi. Các điểm này thay thế quy tắc búa nền miễn phí và split view của GDD gốc.
