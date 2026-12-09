# Quyết định triển khai Crust & Core

Nguồn thiết kế: GDD PROJECT CORE PEEL do người dùng gửi ngày 2026-12-07.

## Các điểm người dùng đã xác nhận

1. Giá nâng cấp: `ceil(BaseCost × Growth^L)`, L bắt đầu từ 0. Thu thập có giá đầu 24/28/30/120 Bụi; động cơ/mũi cắt/khoang tăng ×1,4, thêm máy ×1,65. Động cơ +12% tốc độ/cấp; mũi cắt dùng 10+3×cấp HP/giây nội bộ, UI vẫn hiển thị giây/ô. Sức chứa/Xử lý giữ Growth=1,35, giá Kho Thô 15 và tự động tinh luyện 20 Bụi.
2. Khoang máy và Kho Thô có 5 lần nâng cấp, theo đúng 6 giá trị trong mỗi dãy.
3. Máy chỉ chọn Heavy Core nếu sức chứa còn trống >=3. Sinh bản đồ phải bảo đảm khoáng nặng không chặn đường tiến triển.
4. Macro chỉ tự gọt ô thường thành hạt chờ máy nhặt. Hạt vẫn đi qua khoang máy → Kho Thô → tinh luyện; khoáng hiếm không bị tự xóa.
5. Zero-G tinh luyện trả 3 Bụi, Resonant Node trả 4 Bụi; không trả Lõi. Heavy Core trả 6 Bụi +1 Lõi.
6. Combo thủ công ngắt sau 5 giây. Búa tự động không tăng hoặc xóa chuỗi; mỗi mốc 10 thủ công làm mới buff +50% đào trong 15 giây.
7. Tối đa 5 máy: 1 ban đầu +3 mua +1 miễn phí tại 25%.
8. Cờ xác định đoạn thẳng vô hình từ trạm tới cờ. Máy khai thác ô chắn đầu tiên theo thứ tự trên đoạn, không bỏ qua để chọn ô gần cờ hơn. Đường chéo được bước hóa thành các ô kề cạnh để có đường đi an toàn. Chỉ sau khi mở thông tới cờ mới đào quanh cờ. Dời cờ đổi lệnh ngay, giữ hàng và sát thương đã gây.

9. Giai đoạn đầu người chơi tự lấy mẻ đá và đập vỏ; lõi tự đi vào khay. Không có cấp liệu hoặc đập miễn phí.
10. Khoang là màn POV độc lập. Chỉ có chỉ số tồn kho/Bụi/Lõi, trạng thái bàn và nút về bản đồ; bỏ toàn bộ HUD/nút bản đồ khỏi màn này.

## Các lựa chọn triển khai trong phần GDD chưa ấn định

- Vùng bán kính <5, ngoài ô an toàn 5×5, là đá. Tọa độ thế giới (0,0) ở mép ô (32,32), trạm nằm trong khoảng an toàn.
- Tốc độ máy ban đầu 64 pixel thế giới/giây, đào 10 HP/giây. Phần trăm tăng chỉ số cộng theo cấp.
- Chưa đặt cờ, chọn trong biên nối với trạm. Sau khi mở thông tuyến, chọn trong biên nối với vùng trống quanh cờ; hòa điểm mới xét đường máy. Trong lúc mở tuyến chỉ một ô phía trước được giao, các máy luân phiên mở tuyến và chở hàng. Heavy Core vẫn cần đủ khoang, không tự bỏ qua; UI hướng dẫn nâng khoang hoặc đổi tuyến khi bị chặn.
- Cân bằng xét đủ máy thưởng 25%, về ×2 ở 50%, Macro 75% và combo thủ công. Về ×2 chỉ giảm thời gian chặng về, không nhân đôi toàn bộ sản lượng. Cấp đầu cần sớm tiếp cận; các máy mua thêm tăng giá nhanh hơn vì mỗi máy bổ sung cả sức đào lẫn vận chuyển.
- Kho Thô tính theo số Geode; trọng lượng Heavy =3 chỉ áp dụng cho khoang máy theo GDD.
- Khoang có 6 chỗ theo hai hàng trên bàn POV. Rơi bằng độ cao riêng (650 đơn vị/giây²); lõi tự vào khay trong 0,3 giây. Giữ giá 20 Bụi của bảng cũ để mua cấp tự động đầu tiên (0,65 lần đập/giây), các cấp sau +25% so với tốc độ gốc. Trước khi mua, người chơi phải lấy và đập thủ công.
- Nút cộng hưởng gây 25 sát thương lên tối đa 8 ô thường kề bên; không phá khoáng hiếm bằng AoE.
- Công nghệ từ tính mở khả năng hút Zero-G của máy và vùng hút 28 đơn vị quanh con trỏ; con trỏ gây 6 HP/giây lên vỏ bụi. Chưa mở công nghệ vẫn có thể rê/click chính xác lên hạt.
- Zero-G không bị hủy khi trôi ra xa; dừng trôi lên ở mép -310. Hạt được con trỏ gom bay về trạm và đợi nếu Kho Thô đầy.
- Máy tự gom cả Zero-G mà không cần từ tính. Khoáng đặc biệt do máy đào có ba mảnh hiển thị, chờ 0,5 giây rồi cùng về máy đứng yên; chỉ tính một tài nguyên trên mỗi ô. Hạt Zero-G không có chủ từ save cũ có thể được máy nhận lại.
- Bỏ nâng cấp bán kính vuốt, cố định bán kính thao tác và hoàn đúng giá đã mua ở save v1–v4. Giữ slot level 6 dự phòng để các nâng cấp khác không đổi ID; save mới là v5.
- Mũi cắt hiển thị thời gian đào theo độ cứng của từng loại khoáng, đơn vị giây, gồm so sánh cấp hiện tại/kế tiếp. Logic sát thương nội bộ vẫn giữ để xử lý đào dở và combo.
- Chi phí công nghệ lấy từ tổng Heavy Core gốc: Từ tính = ceil(tổng/3), Relay = tổng − Từ tính. Mỗi Heavy Core trả 1 Lõi, nên cả cây công nghệ dùng chính xác toàn bộ Lõi map; chi phí không giảm khi khai thác. Lượt cũ giữ các công nghệ đã mở.
- Mốc 25% tặng thêm máy; địa hình hiện dùng bề mặt đồng màu, không có lớp che khảo sát dạng tròn.
- Màn tổng kết mở khi bề mặt đạt 100%; mô phỏng tiếp tục xử lý số hàng còn lại.
- Tự lưu cục bộ 5 giây/lần và khi ẩn trang; không có tiến triển offline. Ẩn tab sẽ tạm dừng mô phỏng.
- Desktop là nền tảng nghiệm thu chính; màn nhỏ có HUD đáp ứng, nút zoom và pan một ngón. Không có hỗ trợ gamepad/pinch đa điểm trong MVP.

## Bản đồ lục địa (thay thế hình tròn)

- Trạm ở góc dưới trái, ngoài khối địa hình dài phía trên; mỗi lượt mới tạo seed và đường bờ ngẫu nhiên.
- Bề mặt chưa tiếp xúc đồng màu. Máy tiếp cận mép gần trạm, đào qua biên nối với vùng đã mở; không lộ khoáng hiếm trước tiếp xúc.
- Chỉ ô đang có máy khai thác nhấp nháy: Bụi/Đá trắng, Heavy Core tím, Zero-G cyan, Cộng hưởng vàng. Ô cũ dừng khi máy đổi mục tiêu; khoáng hiếm đã lộ có viền ổn định. Lưu cả trạng thái đã lộ.
- Người dùng chọn bắt đầu lượt mới ngay. Lượt lục địa dùng khóa lưu riêng, dữ liệu hình tròn cũ không bị ghi đè.
- Ô rộng 49px với khe 7px ở mức nhìn 1×; ô rỗng có viền xám xanh tối #3c5969, phần trong nhấp nháy theo khoáng khi đang đào. Trạm cách các ô gần nhất khoảng 1–2 bước lưới; số trên đầu máy được bỏ.
- Camera mặc định nhìn khu vực gần trạm. Zoom nhỏ nhất vừa toàn bộ khung map theo kích thước viewport, lớn nhất 6×. Khung lấy từ địa hình gốc/trạm, có đệm 4 ô mỗi cạnh và chứa vùng Zero-G tới y=-310; không co theo phần đất còn lại. Pan/quán tính dừng ở mép, trục nào nhìn trọn khung thì giữ chính giữa. Tính vùng chơi từ HUD thực tế và cắt nền radar trong khung map.
- Chuột phải đặt cờ; chuột trái giữ kéo map. Phân biệt click/kéo bằng ngưỡng 6px, chỉ mở trạm hoặc định vị máy khi nhả chuột mà không kéo. Touch giữ chạm để đặt cờ và kéo để pan. Hướng dẫn trong game đổi theo thiết bị.
- Map theo phong cách radar phẳng: trạm là khung vuông bằng 0,5 ô; máy là mũi tên mint/vàng bằng 0,2 ô, có glow và không có vòng tròn/viền bọc. Ký hiệu co giãn cùng map, giữ vị trí thật thay vì dời để tránh chồng. Đường đứt nối máy về trạm. Máy ngoài khung có chỉ hướng, bấm/tap để định vị. Không dùng sprite nổi, bụi hoặc sóng lóe trên map.
- Máy chỉ đi trong vùng trống hoặc ô đã khai thác, không đi xuyên ô đặc hay khe giữa chúng. Máy đứng ngoài cạnh ô để đào; tia tác động dừng ở mặt ô. Tìm đường áp dụng cả lúc tới mục tiêu, nhặt hạt và trả hàng. Relay nằm trên ô đặc nhận hàng ở vùng trống có thể tiếp cận gần nhất.

## Áp dụng skill

GDD yêu cầu Canvas 2D thuần và không có engine/framework thừa, nên ưu tiên này thay thế engine WebGL2 của pixelcore và phụ thuộc UI Astryx. Toàn bộ đồ họa trong game được vẽ bằng Canvas 2D, không import hai hệ thống này.
