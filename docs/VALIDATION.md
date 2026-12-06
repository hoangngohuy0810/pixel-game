# Kết quả nghiệm thu — 2026-12-07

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
