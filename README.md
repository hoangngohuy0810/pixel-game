# Crust & Core

Prototype game khai thác một khối lục địa khoáng giữa không gian, góc nhìn từ trên xuống. Vite + TypeScript + Canvas 2D thuần; không có game engine hoặc framework UI.

## Chạy tại máy

Cần Node.js 24 (hoặc Node 22.18 trở lên).

```sh
npm ci
npm run dev
```

Mở http://127.0.0.1:5173. Build: `npm run build`; thử bản build: `npm run preview`.

## Cách chơi

- Trạm nằm ở góc dưới trái, lục địa dài nằm phía trên. Mỗi lượt mới có seed và đường bờ ngẫu nhiên. Chưa đặt cờ, máy đào từ bờ gần trạm. Khi đặt cờ, máy mở lần lượt các ô trên tuyến thẳng vô hình trạm–cờ, từ phía trạm đến cờ; mở thông tới cờ mới đào lan quanh điểm đó. Dời cờ tạo tuyến mới, giữ nguyên hàng đã thu.
- Bề mặt chưa tiếp xúc có cùng một màu, không lộ loại khoáng. Chỉ ô đang được máy đào nhấp nháy trắng với Bụi/Đá, tím với Heavy Core, cyan với Zero-G, vàng với Cộng hưởng. Khi máy rời đi hoặc đổi mục tiêu, ô dừng nhấp nháy; khoáng hiếm đã nhận diện có viền màu ổn định. Chế độ giảm chuyển động hiển thị màu khoáng ổn định.
- Nút Đội máy mở trạng thái, sức chứa, hàng đã giao và định vị từng máy trên bản đồ.
- Ô địa hình là khung rỗng màu xám xanh tối, có khe lưới; phần bên trong chỉ nhấp nháy theo khoáng khi đang đào. Ở mức nhìn 1×, ô rộng 49px, khe 7px; trạm bằng 0,5 ô và máy bằng 0,2 ô. Camera mở sát trạm; kéo hoặc thu nhỏ để khám phá phần còn lại.
- Bản đồ radar phẳng dùng khung vuông cho trạm và mũi tên có glow cho máy, nối bằng đường liên lạc đứt nét. Không có vòng tròn, viền bọc hay thẻ số quanh máy. Ký hiệu co giãn cùng bản đồ và hiển thị đúng vị trí; máy ngoài khung nhìn có dấu chỉ hướng ở mép. Chạm mũi tên để định vị máy, chạm trạm để vào khoang.
- Máy tìm đường qua vùng trống và những ô đã khai thác, không chui qua khe giữa các ô còn nguyên. Khi đào, máy đứng ở cạnh ngoài của ô. Relay đặt trên địa hình đặc sẽ nhận hàng ở điểm trống gần nhất có đường tới trạm.
- Click trạm, nút Khoang tinh luyện hoặc Space để vào màn POV riêng. Trong trạm chỉ có chỉ số Kho Thô/Bụi/Lõi và nút về bản đồ; không hiển thị các nút, camera hoặc bảng nâng cấp của bản đồ.
- Chạm khay thô bên trái bàn hoặc nhấn E để lấy một mẻ đá. Chạm đá 2–3 lần hoặc giữ và vuốt búa để đập vỏ; lõi tự trượt vào khay và cộng tiền.
- Ban đầu không có cấp đá hoặc đập tự động. Mua cấp đầu của bộ tinh luyện bằng 20 Bụi để lắp máy; các cấp sau tăng tốc. Máy đã lắp vẫn chạy khi đóng khoang. Phá 10 Geode thủ công liên tục, không ngắt quá 5 giây, cho +50% tốc độ đào trong 15 giây.
- Chuột phải đặt cờ; giữ chuột trái và kéo để di chuyển map. Nhấp rồi nhả chuột trái trên trạm/máy để mở khoang/định vị, kéo qua các ký hiệu sẽ không kích hoạt chúng. Cuộn chuột phóng to tối đa 6×; thu nhỏ hết để thấy toàn vùng. Điện thoại vẫn chạm đặt cờ, kéo bằng ngón tay và dùng nút −/+; nút định tâm đưa camera về gần trạm.
- Camera dừng tại khung hữu hạn bao toàn bộ địa hình gốc, trạm và vùng Zero-G có thể trôi tới, với khoảng đệm quanh mép. Khung không co lại khi khai thác; khi nhìn trọn khung, map được giữ giữa vùng chơi thay vì kéo ra khoảng không.
- Nâng cấp ba nhánh để cân bằng thu thập, Kho Thô và tinh luyện. Thu thập có giá đầu 24/28/30/120 Bụi (động cơ/mũi cắt/khoang/thêm máy). Ba mục đầu tăng ×1,4 mỗi cấp, thêm máy tăng ×1,65. Động cơ +12% tốc độ/cấp; mũi cắt tăng vừa phải để tính cả máy thưởng 25% và tốc độ về ×2 ở 50%. Kho Thô bắt đầu 15 Bụi, tự động tinh luyện 20 Bụi; hai nhánh này tăng ×1,35. Kho đầy khiến máy chờ giữ hàng.
- Nếu tuyến gặp Heavy Core khi chưa đủ khoang, nâng khoang lên 4 chỗ hoặc dời cờ để đào chỗ khác. Khi có đá chờ, bảng Đội máy có nút mở khoang để tinh luyện lấy Bụi và tạo combo trong lúc chờ máy.
- Mũi cắt hiển thị số giây đào một ô Bụi/Đá trước và sau nâng cấp; xem chú thích để biết thời gian các khoáng hiếm. Bảng Đội máy hiển thị thời gian thu thập Bụi đang có hiệu lực. Bán kính vuốt cố định, không còn là nâng cấp.
- Heavy Core cần khoang chứa ít nhất 3; một khối chiếm 3 sức chứa, làm tốc độ bay về giảm 50%, trả 6 Bụi + 1 Lõi.
- Khoáng đặc biệt hiện thành ba mảnh, chờ 0,5 giây rồi bay về máy đang thu gom; máy đứng yên tại điểm đào. Ba mảnh biểu diễn một tài nguyên, không nhân lượng khoáng hay Lõi. Zero-G cũng tự về máy, không cần công nghệ từ tính; hạt chưa có máy nhận vẫn có thể rê/click để gom. Tinh thể thu về vẫn qua Kho Thô và tinh luyện.
- Nút cộng hưởng gây 25 sát thương lên tối đa 8 ô thường xung quanh.
- Mốc 25% tặng máy thứ hai và mở tầm nhìn; 50% nhân đôi tốc độ bay về; 75% giảm ngưỡng gom Macro xuống trên 60%.
- Tối đa 5 máy gồm 1 ban đầu, 3 mua và 1 thưởng. Tech Lab chia tổng Lõi gốc của map cho từ tính (làm tròn lên 1/3) và Relay tại cờ (phần còn lại). Tổng giá luôn bằng toàn bộ số Lõi map, không đổi khi đào hoặc tinh luyện. Ví dụ seed 68142 có 35 Lõi: giá 12 + 23 Lõi. Công nghệ đã mở trong lượt cũ vẫn được giữ.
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
npm run test:ui
npm run test:map
npm run test:screens
npm run test:radar
node scripts/pickup-browser-check.mjs
node scripts/route-browser-check.mjs
node scripts/controls-browser-check.mjs
node --experimental-strip-types scripts/pacing-check.ts
```

Công cụ trình duyệt dùng Microsoft Edge nếu có, hoặc Chromium của Playwright (`npx playwright install chromium`).
`test:ui` kiểm tra độ dễ đọc, bảng trạng thái 5 máy, cảnh báo kho đầy, định vị máy và thao tác trên máy tính, tablet, điện thoại.
`test:map` kiểm tra màu pixel thực tế, trạng thái ẩn/nhấp nháy/biến mất, trạm góc dưới trái, lưu/tải khám phá và seed mới khi chơi lại.
`test:screens` kiểm tra pixel map còn hiển thị sau khi vào/ra khoang, camera và nút định tâm, với bảng bên mở/đóng và đổi kích thước cửa sổ trong khoang.
`test:radar` kiểm tra máy vẫn nhìn rõ ở các mức zoom, máy ngoài khung nhìn có thể định vị bằng chuột/touch, và các ô khai thác cũ không tiếp tục nhấp nháy.
Các kiểm tra mô phỏng gồm tránh tường ở tốc độ cao, không cắt góc, điểm đứng ngoài ô, giao hàng tại Relay và toàn bộ vòng chơi 5 máy không xuyên địa hình.
Lượt lục địa dùng khóa lưu `crust-core-continent-v3`; định dạng hiện tại v5 đọc được v1–v4, giữ tài nguyên/nâng cấp và hoàn lại Bụi đã mua bán kính vuốt theo giá cũ đúng một lần. Thời gian chờ hạt đặc biệt được lưu cùng tuổi hạt. Dữ liệu lượt tiểu hành tinh cũ vẫn nằm ở khóa trước và không bị ghi đè.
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
