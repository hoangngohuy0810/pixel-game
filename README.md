# Crust & Core

Prototype game khai thác tiểu hành tinh, góc nhìn từ trên xuống. Vite + TypeScript + Canvas 2D thuần; không có game engine hoặc framework UI.

## Chạy tại máy

Cần Node.js 24 (hoặc Node 22.18 trở lên).

```sh
npm ci
npm run dev
```

Mở http://127.0.0.1:5173. Build: `npm run build`; thử bản build: `npm run preview`.

## Cách chơi

- Máy đào từ biên nối với vùng đã mở quanh trạm. Click/tap để đặt cờ hướng khai thác: máy đào dần từ trong ra phía cờ, không nhảy tới mép ngoài.
- Click trạm, nút Khoang tinh luyện hoặc Space để vào màn POV riêng. Trong trạm chỉ có chỉ số Kho Thô/Bụi/Lõi và nút về bản đồ; không hiển thị các nút, camera hoặc bảng nâng cấp của bản đồ.
- Chạm khay thô bên trái bàn hoặc nhấn E để lấy một mẻ đá. Chạm đá 2–3 lần hoặc giữ và vuốt búa để đập vỏ; lõi tự trượt vào khay và cộng tiền.
- Ban đầu không có cấp đá hoặc đập tự động. Mua cấp đầu của bộ tinh luyện bằng 20 Bụi để lắp máy; các cấp sau tăng tốc. Máy đã lắp vẫn chạy khi đóng khoang. Phá 10 Geode thủ công liên tục, không ngắt quá 5 giây, cho +50% tốc độ đào trong 15 giây.
- Cuộn chuột để zoom 0.8×–6× theo con trỏ. Giữ chuột giữa/phải để pan. Điện thoại có nút −/+ và kéo bằng ngón tay.
- Nâng cấp ba nhánh để cân bằng thu thập, Kho Thô và tinh luyện. Kho đầy khiến máy chờ giữ hàng.
- Heavy Core cần khoang chứa ít nhất 3; một khối chiếm 3 sức chứa, làm tốc độ bay về giảm 50%, trả 6 Bụi + 1 Lõi.
- Zero-G lơ lửng phải rê/click để gom, hoặc mở công nghệ từ tính. Tinh thể thu về vẫn qua Kho Thô và tinh luyện.
- Nút cộng hưởng gây 25 sát thương lên tối đa 8 ô thường xung quanh.
- Mốc 25% tặng máy thứ hai và mở tầm nhìn; 50% nhân đôi tốc độ bay về; 75% giảm ngưỡng gom Macro xuống trên 60%.
- Tối đa 5 máy gồm 1 ban đầu, 3 mua và 1 thưởng. Tech Lab dùng 2 Lõi cho từ tính, 4 Lõi cho Relay tại cờ.
- Game tự lưu vào trình duyệt mỗi 5 giây và khi ẩn/đóng trang. Không có thu nhập offline. Chơi lại có xác nhận.
- 100% được tính khi bề mặt sạch; phần hàng còn lại tiếp tục được tinh luyện, không mất tài nguyên khi đóng tổng kết.

## Kiểm tra

```sh
npm test
npm run balance
npm run build
```

Trong lúc Vite đang chạy:

```sh
node scripts/browser-check.mjs 5
node scripts/final-browser-check.mjs
node scripts/pov-browser-check.mjs
```

Công cụ trình duyệt dùng Microsoft Edge nếu có, hoặc Chromium của Playwright (`npx playwright install chromium`).
Các fixture kiểm thử chỉ truy cập trạng thái qua hook dev; bản build production không có hook này.

## GitHub Pages

Chơi bản công khai: [Crust & Core](https://hoangngohuy0810.github.io/pixel-game/).

Mỗi lần push commit lên nhánh `main`, workflow **Deploy game to GitHub Pages** tự chạy `npm ci`, bộ kiểm tra và production build, rồi cập nhật site khi tất cả thành công. Có thể xem tiến trình trong [GitHub Actions](https://github.com/hoangngohuy0810/pixel-game/actions). Nếu build/deploy lỗi, bản trước vẫn được giữ lại. Commit ở nhánh khác cần merge vào main để cập nhật trang.

Repo: [hoangngohuy0810/pixel-game](https://github.com/hoangngohuy0810/pixel-game). Kiểm tra bản public bằng `node scripts/published-check.mjs`.

## Tài liệu

- [GDD](docs/GDD.md): bản đặc tả được cung cấp, cùng bảng nâng cấp.
- [Các quyết định đã chốt](docs/DECISIONS.md): những điểm được người dùng xác nhận bổ sung.
- [Nghiệm thu từng Phase](docs/PHASES.md).
- [Kết quả kiểm tra](docs/VALIDATION.md): cách đo, kết quả và giới hạn.
- [Kiến trúc](docs/ARCHITECTURE.md).

Các file .agents/.claude chứa skill cục bộ, không được game import và không nằm trong bản build.
