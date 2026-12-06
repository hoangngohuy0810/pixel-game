# Nghiệm thu theo Phase

Chỉ đánh dấu sau khi kiểm tra tiêu chí tương ứng. Các Phase 1–5 được nghiệm thu trước khi xây Phase kế tiếp; Phase 6 có kiểm thử lại toàn bộ.

## Phase 1 — Hạ tầng và lưới

- [x] Vite + TypeScript, Canvas toàn màn hình, tắt smoothing.
- [x] TypedArray type/hp/maxHp 64×64, 8 world px/ô; map tròn và safe zone 5×5.
- [x] OffscreenCanvas cập nhật dirty, trạm pixel, FPS và phần trăm.
- [x] DoD: xem ảnh sắc nét, phân tầng rõ; browser ~100 FPS, không runtime error.
      Bằng chứng: 2 grid tests, build, artifacts/phase1.png và phase1-browser.json.

## Phase 2 — Máy, hạt và cờ

- [x] Pool bụi và resource orbs.
- [x] State machine, hút hạt, khoang đầy về trạm với tốc độ 2,5×.
- [x] Click cờ; ưu tiên ô biên gần cờ hoặc trạm khi chưa có cờ.
- [x] DoD: click trong browser → đào → hút → về nộp; Kho Thô đầy thì giữ hàng và chờ.
      Bằng chứng: harvester.test.ts, browser-check phase 2; 4 tests pass tại mốc nghiệm thu.

## Phase 3 — Camera và Macro

- [x] Zoom theo con trỏ 0,8–6×; chuột phải/giữa pan có quán tính.
- [x] Lưới 1×1 / 2×2 / 4×4 chuyển bằng alpha.
- [x] Gom >75% ở zoom out, mờ trước khi phá, chỉ ô thường và chuyển thành hạt.
- [x] DoD: không lệch điểm dưới con trỏ; không mất tài nguyên/hiếm khi gom cụm.
      Bằng chứng: camera-lod.test.ts, browser wheel/pan; 6 tests pass tại mốc nghiệm thu.

## Phase 4 — Khoang và âm thanh

- [x] Click trạm/Space, màn POV riêng và góc quan sát hành tinh.
- [x] Geode rơi, vuốt 2–3 lần, búa nền, lõi trượt rồi trả tiền.
- [x] WebAudio, bụi/rung, pitch combo và 10-combo → +50% đào trong 15 giây.
- [x] DoD: vuốt thực trên browser, âm thanh/mute, đúng tiền và buff.
      Bằng chứng: refinery.test.ts, browser pointer swipes/AudioContext; 8 tests pass tại mốc nghiệm thu.

## Phase 5 — Kinh tế và cột mốc

- [x] Giá ceil(BaseCost × 1.35^L), giới hạn cấp; đúng các mốc khoang/Kho Thô.
- [x] Ngăn kéo ba nhánh, số liệu tức thời và nhãn TẮC NGHẼN.
- [x] 25% máy miễn phí/tầm nhìn/sóng; 50% ×2 bay về; 75% Siêu Cộng Hưởng.
- [x] DoD: mua thực bằng UI, trừ đúng tiền, nhận mỗi thưởng một lần; tối đa 5 máy theo quyết định đã xác nhận.
      Bằng chứng: economy.test.ts, browser purchase/milestone/drawer; 10 tests pass tại mốc nghiệm thu.

## Phase 6 — Hoàn thiện

- [x] Heavy Core cụm 2–3, chiếm 3 khoang và giảm tốc; Zero-G trôi/hút; Resonant AoE 8 ô thường.
- [x] Tech Lab mua từ tính và Relay bằng Lõi; cờ thành điểm nộp hàng.
- [x] Chạy 0–100% và tinh luyện hết; 3 seed đạt 12–15 phút dọn bề mặt; màn tổng kết hoạt động.
- [x] Save/load giữa chuyến bay, giữa gom Macro và khi Geode rơi/trượt; kiểm tra dữ liệu hỏng.
- [x] DoD: 26 tests pass, production build pass, browser không lỗi, các pool/buffer hữu hạn và kiểm tra heap; review hình desktop/mobile.
      Bằng chứng: rare-save/relay/progression tests, artifacts/balance.json, final-browser.json, production-browser.json.
      Chi tiết và giới hạn phép đo: [VALIDATION.md](VALIDATION.md).

Kiểm tra bổ sung POV: 26 tests logic; scripts/pov-browser-check.mjs xác nhận desktop/touch, chỉ nút về bản đồ được hiện trong trạm, lấy đá thủ công, 2–3 lần đập, tự thu lõi và tương thích save.
