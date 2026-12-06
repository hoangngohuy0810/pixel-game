# Kiến trúc

## Mô phỏng

`core/Simulation.ts` không dùng DOM, AudioContext hoặc Canvas. Main gọi update với bước cố định 1/60 giây, render theo requestAnimationFrame riêng. Có thể chạy toàn vòng chơi trong Node để kiểm tra mà không khởi động trình duyệt.

PlanetGrid có các Uint8Array phẳng type/hp/maxHp và original/dirty (4096 phần tử mỗi mảng). Không tạo entity cho từng ô. Sinh bản đồ có seed, 14 cụm Heavy Core 2–3 ô và các làn đá thường giúp tránh khóa tiến trình.

Harvester có các trạng thái IDLE, MOVING_TO_TILE, MINING, PICKUP, RETURNING, WAITING. Cargo là Uint8Array cố định. PICKUP biểu diễn thời gian hạt bay vào máy; WAITING giữ nguyên hàng khi kho đầy. Mỗi máy chỉ giữ một reservation cho ô hoặc hạt.

RawHopper là hàng đợi vòng 150 chỗ, giới hạn sử dụng theo nâng cấp. RefineryChamber có 6 slot dạng mảng, một bộ đếm đập tự động, vật lý rơi và giai đoạn lõi trượt trước trả tiền.

## Render và hiệu ứng

OffscreenPlanetBuffer chỉ vẽ ô có cờ dirty. Phá ô còn đánh dấu 4 ô kề vì bóng tiếp xúc của chúng thay đổi. MainCanvasRenderer chỉ ghép buffer với trạm, máy, hạt, sóng, lưới LOD và lớp che khảo sát. Tất cả context tắt imageSmoothing; Canvas hiển thị image-rendering:pixelated.

Pool tài nguyên có 4096 slot và không ghi đè hạt đang sống. Pool bụi thế giới 768, bụi khoang 192 và sóng 16 slot được tái sử dụng; hiệu ứng mỹ thuật có thể ghi đè slot cũ. Không tạo object ô đất, hạt hoặc sóng trong vòng update.

MacroLOD kiểm tra 256 cụm 4×4 mỗi 0,2 giây; nhóm đủ điều kiện mờ trong 0,35 giây trước khi tạo hạt. Ngưỡng >75% khi zoom <1,5; sau mốc 75% ngưỡng >60% ở mọi mức zoom. Ô hiếm được giữ nguyên.

## Kinh tế và UI

EconomyManager áp dụng chi phí và chỉ số. UI HTML/CSS thuần thể hiện dữ liệu; UpgradeDrawer, TechLabModal và CompletionModal chỉ gọi giao diện mô phỏng. Audio Synth nghe sự kiện ngữ nghĩa, mở AudioContext sau thao tác đầu tiên, tự ngắt và giải phóng các node đã phát xong.

## Lưu/tải

SaveManager ghi toàn bộ pipeline vật lý và thời gian bộ đếm, gồm slot hạt, con trỏ pool, cargo đang bay, hàng đợi Kho Thô và Geode đang rơi/trượt. Dữ liệu tải được kiểm tra loại, phạm vi, kích thước và quan hệ sở hữu. Bất biến:

```
số ô đã gọt = hạt trên thế giới + hàng trong máy + Kho Thô + Geode trên bàn + số đã tinh luyện
```

Save không hợp lệ không được áp dụng. Không serialize các hiệu ứng mỹ thuật.

## Đóng gói về sau

Build tạo site tĩnh trong dist, asset tương đối. Lớp mô phỏng không phụ thuộc nền tảng; adapter localStorage/Canvas/WebAudio nằm ngoài logic kinh tế và thế giới. Tauri/Electron chưa được thêm ở MVP.

## Biên khai thác nối với trạm

MiningFrontier flood-fill vùng trống bắt đầu tại ô trạm bằng các TypedArray và hàng đợi cố định. Chỉ ô đặc tiếp giáp vùng này được chọn để đào. Khoảng không ngoài hình tròn bị loại khỏi flood-fill, kể cả sau khi đường hầm chạm rìa. Kết quả được cache theo grid/revision và tự dựng lại khi tải save; không thay định dạng save. Dời cờ hủy lệnh đi/đào cũ để chọn hướng mới, giữ nguyên hạt đã nhận và hàng đang trả về.

## Màn POV và tinh luyện thủ công

StationArtwork tạo nền phòng theo kích thước màn và cache bằng OffscreenCanvas; GeodeArtwork cache các biến thể đá/ngấn nứt/lõi. BenchProjection ánh xạ tọa độ bàn sang phối cảnh, nghịch đảo tọa độ chuột/touch để thử va chạm. Renderer chỉ ghép các sprite, tay/búa và hiệu ứng động trên nền đã cache.
Main chuyển giữa hai màn, ẩn hoàn toàn canvas/HUD/điều khiển bản đồ khi vào trạm. Mô phỏng máy vẫn chạy; con trỏ không gây tương tác lên bản đồ đang ẩn. Trong POV, giao diện chỉ có chỉ số và nút về bản đồ; lấy đá là tương tác trực tiếp với khay hoặc phím E.
RefineryChamber có loadBatch, strike và độ cao drop theo slot. autoRate=0 ở cấp 0; mua nâng cấp 5 mới bật cấp liệu và búa. Save version 2 giữ cùng khóa lưu, đọc cả version 1 và 2, chuyển vị trí đá cũ sang hai hàng bàn và giữ nguyên khoáng vật/HP/currency. Các đá chưa đập của save cũ không tự bị tinh luyện nếu chưa mua nâng cấp.
