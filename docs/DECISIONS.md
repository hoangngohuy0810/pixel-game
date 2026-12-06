# Quyết định triển khai Crust & Core

Nguồn thiết kế: GDD PROJECT CORE PEEL do người dùng gửi ngày 2026-12-07.

## Các điểm người dùng đã xác nhận

1. Giá nâng cấp: `ceil(BaseCost × 1.35^L)`, L bắt đầu từ 0.
2. Khoang máy và Kho Thô có 5 lần nâng cấp, theo đúng 6 giá trị trong mỗi dãy.
3. Máy chỉ chọn Heavy Core nếu sức chứa còn trống >=3. Sinh bản đồ phải bảo đảm khoáng nặng không chặn đường tiến triển.
4. Macro chỉ tự gọt ô thường thành hạt chờ máy nhặt. Hạt vẫn đi qua khoang máy → Kho Thô → tinh luyện; khoáng hiếm không bị tự xóa.
5. Zero-G tinh luyện trả 3 Bụi, Resonant Node trả 4 Bụi; không trả Lõi. Heavy Core trả 6 Bụi +1 Lõi.
6. Combo thủ công ngắt sau 5 giây. Búa tự động không tăng hoặc xóa chuỗi; mỗi mốc 10 thủ công làm mới buff +50% đào trong 15 giây.
7. Tối đa 5 máy: 1 ban đầu +3 mua +1 miễn phí tại 25%.
8. Hiệu chỉnh sau khi test: cờ chỉ định hướng đào từ biên thông với vùng trống quanh trạm; không chọn mép ngoài hoặc hố rời rạc gần cờ. Khi đổi cờ, máy đang đi/đào đổi mục tiêu ngay; máy đang chở hàng tiếp tục bảo toàn hàng.

9. Giai đoạn đầu người chơi tự lấy mẻ đá và đập vỏ; lõi tự đi vào khay. Không có cấp liệu hoặc đập miễn phí.
10. Khoang là màn POV độc lập. Chỉ có chỉ số tồn kho/Bụi/Lõi, trạng thái bàn và nút về bản đồ; bỏ toàn bộ HUD/nút bản đồ khỏi màn này.

## Các lựa chọn triển khai trong phần GDD chưa ấn định

- Vùng bán kính <5, ngoài ô an toàn 5×5, là đá. Tọa độ thế giới (0,0) ở mép ô (32,32), trạm nằm trong khoảng an toàn.
- Tốc độ máy ban đầu 64 pixel thế giới/giây, đào 10 HP/giây. Phần trăm tăng chỉ số cộng theo cấp.
- Nếu nhiều ô cùng gần cờ/trạm nhất, chọn ô gần máy nhất để tránh đường bay qua lại không cần thiết. Chỉ so sánh khoảng cách tới cờ trong tập biên nối với trạm. Không đi vòng qua khoảng không ngoài hành tinh để mở thêm biên xa.
- Kho Thô tính theo số Geode; trọng lượng Heavy =3 chỉ áp dụng cho khoang máy theo GDD.
- Khoang có 6 chỗ theo hai hàng trên bàn POV. Rơi bằng độ cao riêng (650 đơn vị/giây²); lõi tự vào khay trong 0,3 giây. Giữ giá 20 Bụi của bảng cũ để mua cấp tự động đầu tiên (0,65 lần đập/giây), các cấp sau +25% so với tốc độ gốc. Trước khi mua, người chơi phải lấy và đập thủ công.
- Nút cộng hưởng gây 25 sát thương lên tối đa 8 ô thường kề bên; không phá khoáng hiếm bằng AoE.
- Công nghệ từ tính mở khả năng hút Zero-G của máy và vùng hút 28 đơn vị quanh con trỏ; con trỏ gây 6 HP/giây lên vỏ bụi. Chưa mở công nghệ vẫn có thể rê/click chính xác lên hạt.
- Zero-G không bị hủy khi trôi ra xa; dừng trôi lên ở mép -310. Hạt được con trỏ gom bay về trạm và đợi nếu Kho Thô đầy.
- Mốc 25% gỡ lớp che khảo sát tối ngoài rìa; mọi ô vẫn có dữ liệu từ đầu.
- Màn tổng kết mở khi bề mặt đạt 100%; mô phỏng tiếp tục xử lý số hàng còn lại.
- Tự lưu cục bộ 5 giây/lần và khi ẩn trang; không có tiến triển offline. Ẩn tab sẽ tạm dừng mô phỏng.
- Desktop là nền tảng nghiệm thu chính; màn nhỏ có HUD đáp ứng, nút zoom và pan một ngón. Không có hỗ trợ gamepad/pinch đa điểm trong MVP.

## Áp dụng skill

GDD yêu cầu Canvas 2D thuần và không có engine/framework thừa, nên ưu tiên này thay thế engine WebGL2 của pixelcore và phụ thuộc UI Astryx. Toàn bộ đồ họa trong game được vẽ bằng Canvas 2D, không import hai hệ thống này.
