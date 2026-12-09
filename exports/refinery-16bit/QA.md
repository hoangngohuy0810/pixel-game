# Kiểm tra bàn giao

- 27 tài nguyên, 54 PNG sản xuất (native + 3x), thêm 3 ảnh xem thử.
- Nền gốc 640 x 360; bản 3x 1920 x 1080.
- Bảng màu chung 173 màu, các PNG dùng tổng cộng 119 màu.
- Sprite có alpha thẳng 0/255; màu RGB bên dưới pixel alpha 0 bằng 0.
- Đã đối chiếu từng pixel của bản phóng 3x; không có nội suy.
- Đã kiểm tra kích thước, điểm neo, SHA-256 của từng PNG và độ kín nền của ảnh lắp.
- Không có lỗi console, ngoại lệ, yêu cầu tải thất bại hoặc lỗi WebGL trong lượt xuất cuối.
- Đã xem ảnh nền, ảnh lắp thủ công/tự động và bảng sprite ở kích thước gốc/phóng nguyên lần. Không có bàn tay, chữ hoặc HUD trong ảnh sản xuất.

Ghi chú đánh giá bố cục: công cụ pixelcore vẫn đánh dấu mép bàn thẳng (69% so với ngưỡng hình học cảnh tự nhiên 60%) và các mảng tối lớn. Giữ các mép kim loại thẳng và khoảng không đen theo brief khoang sạch tối giản; các cảnh báo này không phải lỗi xuất PNG. Ảnh sprite không chứa bóng đổ mặt bàn bên ngoài hình khối; bóng chuyển động cần do renderer game vẽ ở lớp Geode.

Chạy lại:
1. Trong art/refinery-pack: node ../../.agents/skills/pixelcore/scripts/serve.mjs --port 8191 --detach.
2. Từ thư mục dự án gốc: node scripts/export-refinery-pack.mjs
3. node scripts/check-refinery-pack.mjs

Source dựng hình: art/refinery-pack/main.js. Nguồn dùng pixelcore chỉ để render offline; gói PNG không đòi hỏi engine này ở runtime.


