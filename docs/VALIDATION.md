# Kết quả nghiệm thu — 2026-12-07

## Chuột phải đặt cờ, chuột trái kéo và map hữu hạn

- Build và 51 tests đạt. Hai kiểm tra mới bao phủ 30 seed: khung chứa toàn bộ địa hình/trạm/vùng khoáng trôi, không đổi sau khi đào hết; camera chặn cả bốn mép, triệt quán tính ở mép, zoom vừa toàn khung và giữ tâm trên cả viewport rộng/cao khác nhau.
- controls-browser-check.mjs dùng chuột thật và touch: click trái trên đất không đặt cờ, kéo trái/touch không đặt cờ, phải/touch tap đặt cờ không dịch camera, kéo từ trạm không mở khoang, click/tap trạm vẫn mở khoang. Thu nhỏ hết hiển thị đủ khung và không thể kéo ra xa nữa.
- Map/khám phá/màu hạt qua 4 kích thước màn, định vị radar, 30 lần vào/ra khoang và nút định tâm đều đạt. Định vị máy sát mép giữ máy trong viewport trong giới hạn map, thay vì ép máy luôn đúng chính giữa. Hướng dẫn desktop/mobile cập nhật theo thao tác.

Ảnh và báo cáo: artifacts/map-limits-desktop.png, map-limits-mobile.png, controls-browser.json, map-browser.json, radar-browser.json, screen-transitions.json. Các phần tiếp theo ghi lại các lần nghiệm thu trước.

## Tuyến trạm–cờ và cân bằng có tính phần thưởng cột mốc

- Build TypeScript/Vite và 49 tests đạt. Kiểm tra tuyến ở nhiều seed/hướng: thứ tự từ trạm tới cờ, bước kề cạnh qua góc chéo, không nhảy đến ô gần cờ, không đào nhánh khi ô phía trước đang có máy nhận, tới đích mới đào lan; đổi cờ và lưu/tải giữ sát thương/hàng. Heavy Core không bị bỏ qua khi thiếu khoang; UI hướng dẫn nâng khoang hoặc đổi tuyến.
- Browser desktop/mobile đặt cờ bằng chuột/touch, đào thông 44 ô theo tuyến. Kiểm tra từng đoạn di chuyển không xuyên địa hình, từng mục tiêu MINING đúng ô chắn đầu tiên và bảo toàn tài nguyên. Ảnh route-*-tunnel.png thể hiện đường đào; không vẽ đường dẫn lên radar.
- Giá đầu Thu thập 24/28/30/120; tăng giá ×1,4 cho động cơ/mũi cắt/khoang và ×1,65 cho thêm máy. Động cơ +12%/cấp, sức đào nội bộ 10+3×cấp, UI vẫn giây/ô. Kho/tinh luyện giữ giá khởi đầu 15/20. Giữ nguyên máy thưởng 25%, tốc độ về ×2 ở 50%, Macro 75%, combo và số Lõi.
- Ba seed 68142/9123/2026 với tiền ban đầu bằng 0 và đủ phần thưởng dọn sạch trong 773,98/775,87/750,83 giây; tinh luyện đủ 1047/951/941 tài nguyên, 5 máy, 0 Lõi dư. Lưu/tải 18–19 lần mỗi lượt. Nâng cấp đầu ở 19,02/23,02/21,02 giây. Khoảng liên tục dài nhất bàn không có đá để thao tác là 8,53/7,28/9,60 giây trong kịch bản vuốt mỗi 0,3 giây; không phải cam kết thời gian cho mọi cách chơi.
- Đối chứng bỏ riêng máy thưởng cho thời gian dọn 880,52/903,92/866,85 giây. Bỏ riêng hệ số về ×2 cho 785,10/785,37/763,52 giây. Như vậy kiểm tra đã chạy cả hai phần thưởng trong chu kỳ thực; về ×2 chỉ giảm chặng về chứ không nhân đôi toàn bộ sản lượng.
- Nhịp vuốt chậm hơn, mỗi 1,2 giây: dọn trong 840,35/825,68/808,32 giây, vẫn xử lý hết hàng và đủ công nghệ. Bảng Đội máy mời vào tinh luyện khi có đá, để người chơi nhận Bụi và combo trong lúc máy vận chuyển.

Báo cáo: artifacts/balance.json (giá/thời điểm từng nâng cấp và số liệu theo 4 giai đoạn), pacing.json (12 lượt gồm đối chứng), route-browser.json, ui-browser.json, final-browser.json. Các phần tiếp theo ghi lại các lần nghiệm thu trước.

## Cập nhật cân bằng Thu thập, Lõi công nghệ và thu gom khoáng đặc biệt

- Build TypeScript/Vite và 45 tests đạt. Kiểm tra 100 seed: tổng giá cả hai công nghệ luôn bằng số Heavy Core gốc, giá không giảm khi đào và không mua thiếu Lõi/mua trùng. Lượt hoàn tất tiêu hết Lõi cho công nghệ.
- Ba seed 68142/9123/2026 dọn sạch trong 856,15/880,63/836,30 giây với giá Thu thập mới (khoảng 14 phút, bot ưu tiên kho/tự động trước). Tinh luyện đủ 1047/951/941 tài nguyên, 5 máy, không còn hàng kẹt; mỗi lượt qua 20–21 lần lưu/tải. Mốc hồi quy thời lượng được đổi từ 5–10 sang 10–20 phút để phản ánh nhịp đầu tư chậm hơn; đây không phải đo người chơi thật.
- Save v4 hoàn đúng từng cấp bán kính vuốt đã mua; v5 tải lại không hoàn lần hai. Các nâng cấp khác và tài nguyên giữ nguyên. Hạt Zero-G còn sót từ save cũ được máy thu gom dù chưa mở từ tính.
- Kiểm tra desktop/mobile: mỗi khoáng Heavy/Zero-G/Cộng hưởng có ba mảnh hiển thị, đứng tại chỗ đến 0,5 giây, rồi bay về máy đứng yên; chỉ cộng một tài nguyên. Lưu/tải ở giữa khoảng chờ tiếp tục đúng diễn tiến.
- UI trên 6 kích thước màn không còn mục bán kính vuốt, giá Thu thập mới được hiển thị, mũi cắt có thời gian hiện tại/kế tiếp và bảng Đội máy dùng s/ô. Browser chạy toàn lượt, Tech Lab, lưu/reload và thao tác mobile đều đạt, không lỗi runtime.

Báo cáo: artifacts/balance.json, final-browser.json, ui-browser.json, pickup-browser.json; ảnh pickup-_.png và ui-_-upgrades.png.

## Cập nhật radar rỗng và đường đi qua vùng đã đào

- Build TypeScript/Vite thành công; 39 tests logic đạt. Các mục bên dưới ghi lại những lần nghiệm thu trước.
- Ô chưa tiếp xúc có tâm trong suốt, viền xám xanh đồng màu và khe trong suốt. Pixel thực tế trên browser xác nhận 5 loại khoáng nhấp nháy trong ô theo trắng/tím/cyan/vàng, ngừng khi đổi mục tiêu và biến mất khi khai thác hết. Trạm/máy lần lượt bằng 0,5/0,2 ô tại cả 4 kích thước màn hình.
- Máy hiển thị tại tọa độ thật, không có vòng/viền bọc, có glow và lõi 1px khi thu nhỏ. Kiểm tra desktop/mobile ở zoom 0,15/0,35/1/3, định vị máy ngoài màn và bấm/tap trạm đều đạt.
- Kiểm tra đường đi tránh tường ở tốc độ cao, tránh cắt góc, đứng ngoài ô để đào, Relay nằm trên địa hình đặc và phục hồi máy từ save cũ mà không mất hàng. Một lượt 5 máy kiểm tra từng đoạn di chuyển không xuyên ô còn nguyên, đạt 100% và tinh luyện đủ tài nguyên.
- Ba seed 68142/9123/2026 dọn sạch trong 411,82/419,13/392,63 giây, tinh luyện đủ 1047/951/941 tài nguyên; mỗi lượt có 10 lần lưu/tải, không còn hàng bị kẹt.
- Browser chạy toàn lượt, kiểm tra lưu/reload, Tech Lab, từ tính và màn nhỏ đều đạt, không lỗi runtime. Desktop đo khoảng 60,12 FPS, bài tải 1500 hạt khoảng 60,22 FPS trong môi trường Edge headless hiện tại; đây không phải bảo đảm trên mọi thiết bị. Heap giữ lại tăng khoảng 1,60 MB sau GC.
- 30 chu kỳ vào/ra khoang trên 4 kích thước màn và các trạng thái bảng bên: map còn pixel, định tâm hoạt động và giữ tiến trình. Tinh luyện thủ công/tự động, reload và touch trên điện thoại cũng đạt.

Báo cáo hiện tại trong artifacts/: balance.json, map-browser.json, radar-browser.json, screen-transitions.json, pov-browser.json, final-browser.json; ảnh map-_.png và radar-_-verified.png.

## Build và logic

- TypeScript strict, noUnusedLocals/noUnusedParameters; `npm run build` thành công.
- 26 kiểm tra có ý nghĩa: lưới, vùng an toàn, dirty tile, cờ và chọn ô, tốc độ/đầy kho, pool, camera, Macro, Geode/tiền/combo, nâng cấp/cột mốc, khoáng hiếm, save và toàn vòng.
- Save roundtrip cho cùng diễn tiến sau tải; dữ liệu hỏng bị từ chối.
- Không có game engine hoặc framework UI trong runtime bundle.

## Toàn vòng chơi và cân bằng

Phương pháp: bước mô phỏng 1/60 giây, 0 tiền ban đầu; tự lấy mẻ và vuốt từng hàng bàn mỗi 0,3 giây; mua theo danh sách trong scripts/playthrough.ts bằng tiền thực tế; mở hai công nghệ khi đủ Lõi. Lưu/tải mỗi 41 giây. Không tăng tốc logic hoặc cấp tài nguyên để rút thời lượng mô phỏng.

| Seed  |       Dọn bề mặt | Tinh luyện hết | Tài nguyên tinh luyện | Lần lưu/tải |
| ----- | ---------------: | -------------: | --------------------: | ----------: |
| 68142 | 846,72 s (14:06) |       858,30 s |           3203 / 3203 |          20 |
| 9123  | 847,67 s (14:07) |       860,93 s |           3203 / 3203 |          20 |
| 2026  | 842,30 s (14:02) |       856,20 s |           3203 / 3203 |          20 |

Bất biến tài nguyên được kiểm tra mỗi giây mô phỏng. Mọi cột mốc và hai công nghệ đều được đạt; không kẹt Heavy Core, Zero-G hoặc tài nguyên Macro. Kịch bản không cố tối ưu chiến thuật. Người thật có thể chơi nhanh/chậm hơn; chưa có đo usability hoặc cân bằng bằng người chơi.

## Trình duyệt và giao diện

Microsoft Edge headless, desktop 1440×900, DPR 1; mobile layout 390×844.

- Click trạm/Space, vuốt chuột thực, combo/buff, mở/đóng khoang, âm thanh/mute.
- Zoom giữ điểm dưới con trỏ, pan chuột giữa, ba mức lưới, drawer.
- Mua nâng cấp và Tech Lab, kiểm tra trừ Lõi và khóa mua lặp.
- Con trỏ thực hút Zero-G; lưu rồi reload vẫn giữ tech, tiến trình và hàng.
- Chạy trọn ván thực trong browser và hiển thị màn tổng kết; toàn bộ 3203 tài nguyên được tinh luyện.
- Desktop khoảng 100 FPS; bài tải 1500 hạt tài nguyên cùng pool bụi/sóng khoảng 100 FPS, frame chậm nhất khoảng 10,6 ms trong cửa sổ đo.
- Bộ đệm TypedArray giữ nguyên danh tính suốt ván. Heap giữ lại sau một ván và GC tăng khoảng 1,49 MB, dưới ngưỡng 12 MB của phép kiểm tra. Đây là kiểm tra tăng trưởng hữu hạn, không phải chứng minh không rò rỉ trên mọi máy.
- Không có lỗi pageerror/console trong bộ nghiệm thu.
- Đã xem ảnh main, khoang, Tech Lab, tổng kết và màn nhỏ; chỉnh tỷ lệ khoang và zoom đầu cho điện thoại.

## Giới hạn

60–120 FPS phụ thuộc phần cứng, trình duyệt, tỉ lệ điểm ảnh và tải hệ thống; số trên là một môi trường đo, không bảo đảm cho mọi thiết bị. Chưa kiểm thử Safari/Firefox hoặc máy cấu hình thấp. Mục tiêu nghiệm thu gameplay là desktop; thao tác pinch/gamepad chưa có.

Báo cáo máy và ảnh tạo trong artifacts/ (được gitignore): balance.json, final-browser.json, phaseN-browser.json, gameplay.png, refinery-final.png, mobile*.png, tech-lab.png, completion.png.

## Bản build production và GitHub

Bản dist đã được phục vụ tại /pixel-game/: JS và CSS đều HTTP 200, không có hook debug, khoang mở/đóng hoạt động, không lỗi console/pageerror và đo khoảng 100 FPS.

Ngày 2026-12-07, source đã push lên nhánh main của hoangngohuy0810/pixel-game và xuất bản tại https://hoangngohuy0810.github.io/pixel-game/. GitHub Actions chạy thành công cả 16 tests và production build. Bản public đã được kiểm tra bằng scripts/published-check.mjs: HTTP 200 cho trang/JS/CSS; đặt cờ, Space/khoang, nút âm thanh và Tech Lab đều hoạt động; không có lỗi trình duyệt. Kết quả và ảnh ở artifacts/published.json, artifacts/published.png.

Workflow Pages tự kích hoạt khi push vào main, kiểm tra/build trước khi deploy và có thể chạy thủ công qua Actions. Phiên bản các action được kiểm tra từ GitHub Releases chính thức. Dữ liệu tiến trình lưu theo trình duyệt và origin; bản lưu localhost không tự chuyển sang domain GitHub Pages.

## Hồi quy cờ mục tiêu

Bổ sung 6 kiểm tra: cờ ở bốn hướng đều khởi đào từ gần trạm; hố rời không được chọn; biên cache tiến sau khi phá ô; đường hầm ra rìa không thông với chân không bên ngoài; đổi cờ đổi lệnh đang đào; save cũ giữ HP/tiến trình và tự chọn lại lệnh mép ngoài. Browser còn kiểm tra tọa độ mục tiêu gần trạm sau một click đặt cờ thực. Mô phỏng ba seed vẫn đạt 100% trong khoảng 14:42–14:45, bảo toàn 3203/3203 khoáng vật.

## Nghiệm thu màn POV độc lập

26 tests logic đạt, gồm không cấp/đập tự động trước nâng cấp, nạp mẻ thủ công, không đánh trúng đá đang rơi, chặn đếm hai lần một nhát, trả đúng tiền sau tách lõi, mở tự động sau mua và save version 1/2.
Browser desktop 1440×900 và mobile 390×844: nút duy nhất nhìn thấy trong trạm là close-chamber (Bản đồ). Header/footer/zoom/pan/drawer của bản đồ đều ẩn. Chuột và touch trực tiếp lấy đá từ khay, đập 3 lần một viên đá, tự nhận 2 Bụi, reload vẫn giữ tiến trình. Mua nâng cấp mở cả cấp liệu và búa chạy nền. Không tràn ngang hoặc runtime error.
Đã xem ảnh và sửa vị trí cửa sổ để không bị HUD che trên điện thoại. Ảnh/báo cáo: artifacts/pov-desktop-manual.png, pov-mobile-manual.png, pov-*-impact.png, pov-automation.png, pov-browser.json. Toàn vòng mới vẫn bảo toàn đủ 3203 khoáng và đạt 100% trong 14:02–14:08 theo bot kiểm thử; chưa có số đo thời gian chơi người thật cho thiết kế mới.
