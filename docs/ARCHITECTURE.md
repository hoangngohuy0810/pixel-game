# Kiến trúc

## Mô phỏng

`core/Simulation.ts` không dùng DOM, AudioContext hoặc Canvas. Main gọi update với bước cố định 1/60 giây, render theo requestAnimationFrame riêng. Có thể chạy toàn vòng chơi trong Node để kiểm tra mà không khởi động trình duyệt.

PlanetGrid có các Uint8Array phẳng type/hp/maxHp, original/dirty/revealed (4096 phần tử mỗi mảng). Không tạo entity cho từng ô. Lục địa dài nối liền được tạo bằng đường bờ có nội suy, các vịnh và seed riêng cho mỗi lượt. Trạm ở cột 5, thấp hơn ô địa hình gốc cuối cột 12 đơn vị; vị trí được cache theo total và không đổi khi khai thác. 14 cụm Heavy Core 2–3 ô và các làn đá thường giúp tránh khóa tiến trình.

Harvester có các trạng thái IDLE, MOVING_TO_TILE, MINING, PICKUP, RETURNING, WAITING. Cargo là Uint8Array cố định. PICKUP biểu diễn thời gian hạt bay vào máy; WAITING giữ nguyên hàng khi kho đầy. Mỗi máy chỉ giữ một reservation cho ô hoặc hạt.

NavigationGrid tìm đường bằng BFS qua ô trống trên lưới có vùng đệm ngoài bản đồ. Tám trường khoảng cách TypedArray được cache theo grid/revision/đích. Mỗi đoạn di chuyển được kiểm tra với AABB của ô còn nguyên, mở rộng theo bán kính máy 1 đơn vị, nên không xuyên tường hoặc cắt góc dù tốc độ cao. Khe vẽ giữa các ô đặc không phải hành lang. Điểm đào nằm ở cạnh trống có đường nối về trạm, cách tâm ô 5,5 đơn vị; chỉ gây sát thương khi máy đứng đúng điểm ngoài ô. Trả hàng/nhặt hạt cũng dùng cùng đường đi; Relay trong ô đặc được ánh xạ tới điểm trống có thể tiếp cận gần nhất. Vị trí máy bị kẹt trong địa hình từ save cũ được đưa ra vùng trống, giữ hàng. Đường được tính từ vị trí ở mỗi tick, không có con trỏ tuyến đường ẩn cần serialize.

RawHopper là hàng đợi vòng 150 chỗ, giới hạn sử dụng theo nâng cấp. RefineryChamber có 6 slot dạng mảng, một bộ đếm đập tự động, vật lý rơi và giai đoạn lõi trượt trước trả tiền.

## Render và hiệu ứng

OffscreenPlanetBuffer chỉ vẽ ô có cờ dirty, dùng khung #3c5969 và phần giữa trong suốt cho ô chưa tiếp xúc. Tọa độ mô phỏng vẫn có bước 8; camera phóng thế giới 7 lần. Buffer có độ phân giải 2×, mỗi ô chừa 0,5 đơn vị mỗi cạnh: khung rộng 49px và khe 7px tại zoom 1×. Máy đánh dấu revealed trước sát thương đầu tiên. Renderer truyền tập mục tiêu của các máy MINING cho buffer: chỉ phần trong của những ô này đổi giữa trong suốt và màu khoáng mỗi 0,25 giây, khung không mất theo pha nháy. Thay mục tiêu làm bẩn cả ô cũ và ô mới; ô cũ ngừng nhấp nháy ngay. Khoáng hiếm đã lộ có viền màu ổn định khi không đào. Khe giữ trong suốt và giảm chuyển động giữ màu khoáng ổn định trong ô đang đào.

RadarDisplay vẽ nền lưới, vòng tầm xa quanh trạm và ký hiệu phẳng: trạm vuông bằng 0,5 ô, mũi tên máy bằng 0,2 ô (24,5px và 9,8px ở zoom 1×). Ký hiệu co giãn cùng map; máy có glow theo màu trạng thái và lõi tối thiểu 1px khi thu nhỏ, không có vòng/viền bọc. Ký hiệu trong khung giữ đúng tọa độ thực; máy ngoài viewport được ghim ở mép, hướng về tọa độ thật. Đường liên lạc đứt nối trạm đến máy; tia khai thác nối đầu máy tới mặt ngoài ô. Main dùng cùng bố trí radar để hit-test chuột/touch, ưu tiên trạm khi máy đỗ trùng vị trí và giữ vùng bấm đủ lớn. Không vẽ thẻ số, sprite nổi, bụi hoặc sóng lóe trên map. Camera clip hình và giới hạn tương tác trong vùng chơi tránh HUD; zoom/pan dùng chung phép đổi tọa độ. Tất cả context tắt imageSmoothing; Canvas hiển thị image-rendering:pixelated.

MapBounds dùng grid.original và trạm để lấy AABB cố định, thêm đệm 4×TILE và chứa vùng trôi Zero-G y=-310. Camera2D.constrain chặn cả viewport tại mép AABB theo zoom, triệt vận tốc quán tính trên trục bị chặn; nếu viewport lớn hơn khung thì giữ tâm khung trên trục đó. minZoom=min(viewportWidth/worldWidth, viewportHeight/worldHeight)/WORLD_SCALE để xem đủ map; maxZoom=6. Áp dụng sau pan, zoom, đổi viewport, định vị máy và trước render. MainCanvasRenderer cắt backdrop/terrain/radar trong AABB và vẽ viền ngoài, không kéo dài lưới vô hạn.

Input map: pointer phải đặt cờ tại pointerdown, pointer trái/touch chờ ngưỡng 6px rồi pan với pointer capture. Click trạm/máy xử lý ở pointerup nếu chưa kéo; chỉ touch tap đặt cờ trên đất. Pointercancel/lostpointercapture và đổi màn hủy gesture. Trong lúc giữ/kéo không tác động khoáng bằng con trỏ. Không đổi input của canvas tinh luyện.

Pool tài nguyên có 4096 slot và không ghi đè hạt đang sống. Pool bụi thế giới 768, bụi khoang 192 và sóng 16 slot được tái sử dụng; hiệu ứng mỹ thuật có thể ghi đè slot cũ. Không tạo object ô đất, hạt hoặc sóng trong vòng update.

MacroLOD kiểm tra 256 cụm 4×4 mỗi 0,2 giây; nhóm đủ điều kiện mờ trong 0,35 giây trước khi tạo hạt. Ngưỡng >75% khi zoom <1,5; sau mốc 75% ngưỡng >60% ở mọi mức zoom. Ô hiếm được giữ nguyên.

## Kinh tế và UI

EconomyManager áp dụng chi phí và chỉ số. UI HTML/CSS thuần thể hiện dữ liệu; UpgradeDrawer, TechLabModal và CompletionModal chỉ gọi giao diện mô phỏng. Audio Synth nghe sự kiện ngữ nghĩa, mở AudioContext sau thao tác đầu tiên, tự ngắt và giải phóng các node đã phát xong.

Động cơ/mũi cắt/khoang có Growth=1,4, triển khai máy 1,65, các nhánh còn lại 1,35. Động cơ dùng 64×(1+0,12×cấp), sức đào 10+3×cấp. UPGRADE không còn mục id=6; lookup dùng id thay vì vị trí mảng, trong khi levels giữ 8 slot tương thích save. Hàm collectionSeconds dùng HP loại ô và cùng miningPower với Harvester; UI hiển thị thời gian cơ bản và bảng Đội máy tính cả combo. Bán kính vuốt cố định 22.

Technology tính hai mức giá từ số Tile.HEAVY trong grid.original (1/3 làm tròn lên và phần còn lại), được dùng chung ở giao dịch và UI. Không dùng grid.type vì số Lõi đã đào không được làm giảm giá. Bảo toàn kinh tế mỗi lượt mới: tổng Lõi map bằng tổng chi phí công nghệ.

Hạt đặc biệt giữ owner là máy phá ô, kể cả Zero-G. Harvester ở PICKUP đứng yên; updateOrbs chỉ cho hạt bay trong phần dt sau mốc tuổi 0,5 giây. Renderer vẽ ba mảnh quanh một orb, thu gọn khi bay; số tài nguyên và tải Heavy Core không thay đổi. Tuổi/owner đã có trong save, nên tải lại giữa thời gian chờ không làm mất hoặc nhân hạt.

## Lưu/tải

SaveManager ghi toàn bộ pipeline vật lý và thời gian bộ đếm, gồm slot hạt, con trỏ pool, cargo đang bay, hàng đợi Kho Thô và Geode đang rơi/trượt. Dữ liệu tải được kiểm tra loại, phạm vi, kích thước và quan hệ sở hữu. Bất biến:

```
số ô đã gọt = hạt trên thế giới + hàng trong máy + Kho Thô + Geode trên bàn + số đã tinh luyện
```

Save không hợp lệ không được áp dụng. Không serialize các hiệu ứng mỹ thuật.

## Đóng gói về sau

Build tạo site tĩnh trong dist, asset tương đối. Lớp mô phỏng không phụ thuộc nền tảng; adapter localStorage/Canvas/WebAudio nằm ngoài logic kinh tế và thế giới. Tauri/Electron chưa được thêm ở MVP.

## Biên khai thác nối với trạm

MiningFrontier bắt đầu tại ô địa hình gốc gần trạm nhất, rồi flood-fill các ô đã khai thác thuộc địa hình gốc bằng TypedArray và hàng đợi cố định. Khoảng không ngoài lục địa không tạo đường tắt đến các mép xa. Kết quả được cache theo grid/revision và dựng lại khi tải save. Định dạng save v4 giữ layout, khám phá và toàn bộ tài nguyên của v3, đưa máy đỗ gần tọa độ trạm cũ về trạm sát bờ. Restore vẫn đọc save v1/v2 với bộ sinh hình tròn cũ. Lượt lục địa giữ nguyên khóa lưu. Dời cờ hủy lệnh đi/đào cũ để chọn hướng mới, giữ nguyên hạt đã nhận và hàng đang trả về.

Khi có cờ, MiningRoute thay quy tắc biên gần cờ bằng DDA liệt kê các ô giao đoạn trạm–cờ theo thứ tự, dùng bước kề cạnh tại góc chéo. Cache tuyến theo grid/beacon.revision, cache ô chắn đầu tiên theo grid.revision. Reservation chỉ giao ô chắn đầu; máy khác không đào nhánh ngang hoặc vượt lên phía cờ. NavigationGrid vẫn kiểm tra đường đi/điểm đứng ngoài ô. Khi toàn tuyến trống, MiningFrontier nhận ô cờ làm nguồn flood-fill để đào lan tại đích. targetAllowed dùng cùng tuyến/nguồn với findTarget, nên lệnh cũ được đổi ngay và save chỉ cần tọa độ cờ như trước, không cần lưu tuyến. Không vẽ đường dẫn tuyến lên radar.

scripts/playthrough.ts ghi thời điểm/giá nâng cấp, đội máy và hệ số về tại lúc mua; thống kê giao hàng, thời gian chờ kho và thời gian bàn không có đá theo bốn giai đoạn cột mốc. scripts/pacing-check.ts chạy ba seed với nhịp vuốt 0,3/1,2 giây và đối chứng tắt riêng từng thưởng máy/về, giữ nguyên thời điểm cột mốc. Toàn bộ đều dùng tiền kiếm được và giữ bất biến tài nguyên.

## Màn POV và tinh luyện thủ công

StationArtwork tạo nền phòng theo kích thước màn và cache bằng OffscreenCanvas; GeodeArtwork cache các biến thể đá/ngấn nứt/lõi. BenchProjection ánh xạ tọa độ bàn sang phối cảnh, nghịch đảo tọa độ chuột/touch để thử va chạm. Renderer chỉ ghép các sprite, tay/búa và hiệu ứng động trên nền đã cache.
Main chuyển giữa hai màn, ẩn hoàn toàn canvas/HUD/điều khiển bản đồ khi vào trạm. Mô phỏng máy vẫn chạy; con trỏ không gây tương tác lên bản đồ đang ẩn. Trong POV, giao diện chỉ có chỉ số và nút về bản đồ; lấy đá là tương tác trực tiếp với khay hoặc phím E.
Đổi class màn hình trước khi đo HUD; không tính lại vùng camera từ bảng đang bị ẩn trong khoang. Khi về map, HUD đã hiện lại rồi mới đo vùng vẽ. Nút định tâm cũng cập nhật layout trước khi đặt camera, tránh vùng clip bị co về phía sau bảng bên.
RefineryChamber có loadBatch, strike và độ cao drop theo slot. autoRate=0 ở cấp 0; mua nâng cấp 5 mới bật cấp liệu và búa. Restore đọc version 1–5, chuyển vị trí đá v1 sang hai hàng bàn và giữ nguyên khoáng vật/HP/currency. Khi tải v1–v4, hoàn tổng ceil(18×1,35^L) cho các cấp bán kính vuốt đã mua rồi xóa level 6; v5 yêu cầu level này bằng 0 để không hoàn trùng. Các đá chưa đập của save cũ không tự bị tinh luyện nếu chưa mua nâng cấp.
