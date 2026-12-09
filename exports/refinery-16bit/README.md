# Crust & Core — Refinery Chamber POV

Bộ tài nguyên PNG pixel art góc nhìn thứ nhất, nhìn chếch xuống bàn kim loại trong trạm không gian. Ảnh nền và sprite không có chữ, HUD hoặc bàn tay.

## Mở và sử dụng

Mở gallery.html để xem nền và từng sprite. Hai bản lắp mẫu nằm trong previews/assembled-manual.png và previews/assembled-automation.png; các bản xem này không thay thế tài nguyên rời.

- native/: PNG gốc; nền 640 × 360, tỉ lệ 16:9.
- 3x/: cùng tài nguyên phóng đúng 3 lần; nền 1920 × 1080. Mỗi pixel gốc thành khối 3 × 3, không nội suy.
- manifest.json: danh sách file, kích thước, điểm neo và thứ tự lớp.
- validation.json: kiểm tra alpha, kích thước, bảng màu và từng pixel của bản 3×.
- palette.json: bảng màu chung của bộ tài nguyên.

“16-bit” chỉ phong cách đồ họa. File được lưu PNG RGB/RGBA, 8 bit mỗi kênh để giữ alpha tương thích với Canvas 2D.

## Thành phần

Nền tĩnh có mặt bàn trống, ống nạp quặng bên trái, phễu thu cyan bên phải, đèn trắng lạnh và cửa sổ nhìn ra rìa tiểu hành tinh.

Geode: một vỏ nguyên vẹn dùng chung; trạng thái nứt và tách hoàn toàn có ba biến thể lõi cyan, tím và vàng. Có thêm phiên bản hai nửa vỏ rỗng cho từng màu để tách chuyển động lõi khỏi vỏ.

Công cụ: đầu phát lơ lửng hướng xuống, trạng thái nghỉ/phát xung. Thanh tự động có bản đầy đủ và hai bộ phận rời: ray, đầu cắt. Hạt gồm sáu mảnh vỏ đá, tinh thể năng lượng cyan, lõi tím/vàng, tia laser và tia va chạm.

## Thứ tự vẽ

Nền tĩnh → Geode → thanh tự động → hạt/tinh thể/hiệu ứng → con trỏ công cụ.

Thanh tự động chỉ hiển thị sau khi người chơi mở khóa nâng cấp. Dùng laser-rail cho bản cố định hoặc rail-only + laser-carriage khi cần đầu cắt chạy ngang; không vẽ cả hai phiên bản chồng lên nhau.

Khi Geode vỡ: hiển thị geode-split trong khoảnh khắc phá vỡ; sau đó đổi sang geode-empty-halves cùng màu và cho sprite tinh thể riêng bay về phễu. Cách này tránh để lại hình lõi trùng trong vỏ.

## Điểm neo và tương tác

Tất cả tọa độ trong manifest tính theo khung gốc 640 × 360, gốc ở góc trên trái.

- Geode: 64 × 64, neo tại (32,54), gần đáy khối.
- Con trỏ: 40 × 56, điểm tác động (20,47).
- Tinh thể: 32 × 32, neo (16,28).
- Phễu nhận: (554,235).
- Miệng ống nạp: (109,215).
- Ray tự động: góc trên trái khuyến nghị (80,158).

Với Canvas 2D: đặt imageSmoothingEnabled = false. Dùng chung bộ native và scale nguyên cho cả cảnh; hoặc dùng toàn bộ bộ 3x và nhân tọa độ/điểm neo lên 3. Không trộn hai mức kích thước trong cùng cảnh.

Sprite dùng alpha thẳng 0/255, RGB của vùng trong suốt bằng 0 để tránh viền màu. Ánh sáng vật liệu đã được tính khi xuất; bóng đổ chuyển động có thể vẽ ở lớp Geode khi tích hợp.

Đây là gói tài nguyên đồ họa; hành vi tương tác do mã game điều khiển.

