# Chơi thử và phương án cân bằng nâng cấp — 09/12/2026

## Kết luận

**Máy mua thêm đầu tiên là ứng viên overpower rõ nhất khi chơi chủ động, khai thác tự do.** Cùng ngân sách 120 Bụi ở phút thứ 5, mua máy đầu cho trung bình 109 ô trong 120 giây tiếp theo; bốn tổ hợp nâng cấp khác cho 55–57 ô. Đây là kết quả ở trạng thái cụ thể, không phải khẳng định mọi thời điểm đều phải mua máy.

Hai vấn đề liên quan cần xử lý cùng: tự động tinh luyện yếu so với thu thập, và camera zoom đang làm thay đổi tốc độ kiếm tài nguyên. **Chưa có bằng chứng để nerf mạnh khoang máy, mũi cắt hoặc hiệu suất tinh luyện.**

Chưa thay thông số game. Các giá trị đề xuất bên dưới chỉ được áp dụng trong mô phỏng đối chứng.

## Phạm vi chơi thử và phương pháp

- Chơi bản source hiện tại tại localhost, save thử riêng seed 68142, màn 1440×900: vào/ra khoang, E lấy đá, click đập từng viên, giữ chuột vuốt qua hai hàng, mua bộ tinh luyện bằng Bụi kiếm được. Chỉ tăng tốc thời gian mô phỏng giữa các thao tác; không bơm tiền trong lượt trình duyệt này. Thu 45 Bụi từ 38 Geode trước khi mua; sau thử vuốt, tinh luyện tăng từ 66 lên 72. Không có lỗi `pageerror`.
- 54 kịch bản dài trên ba seed 68142, 9123, 2026; 60 bước/giây, ban đầu 0 Bụi. Ghi riêng thời điểm sạch map và thời điểm tinh luyện hết hàng. Trần quan sát là 40 phút; `clear=0` trong JSON nghĩa là chưa dọn xong, không phải hoàn thành ngay.
- 144 cửa sổ đối chứng: sao chép trạng thái ở giây 90/300/600, cấp đúng tiền để mua riêng một cấp rồi ngừng mua trong 120 giây. So hiệu quả theo chi phí; đây là thí nghiệm tách tác dụng, không phải lượt kiếm tiền tự nhiên.
- 18 cửa sổ kiểm tra ngân sách: ba seed × sáu lựa chọn, cùng được cấp 120 Bụi ở giây 300; mỗi lựa chọn trả đúng giá và giữ tiền thừa. Không mua tiếp trong 120 giây.
- Chơi chủ động: thao tác mô phỏng vuốt hai hàng mỗi 0,3 giây; nhịp chậm: 1,2 giây. Tự động: có 60 giây thao tác đầu để mở máy, sau đó không đập tay nhưng vẫn mua theo kế hoạch. Không phải đo thời gian chơi người thật, thu nhập offline hay tự mua trong game.
- Trừ đối chứng zoom, các lượt dùng zoom 1,2; không đặt cờ, không dùng con trỏ hút khoáng. Mọi cửa sổ đều kiểm tra bảo toàn tài nguyên.

## 1. Máy mua thêm đầu: lợi ích quá tập trung vào một lần mua

Trạng thái phút thứ 5 đang có một máy; thử mua riêng, không thay quyết định tiếp theo. Bảng ngân sách dưới là trung bình ba seed, đo 120 giây tiếp theo:

| Lựa chọn                          | Chi Bụi |     Ô đào | Bụi kiếm thêm trong cửa sổ |
| --------------------------------- | ------: | --------: | -------------------------: |
| Giữ tiền                          |       0 |      48,7 |                       82,7 |
| Máy mua thêm đầu                  |     120 | **109,3** |                  **178,3** |
| Động cơ + mũi cắt + búa tự động   |     116 |      57,0 |                       96,3 |
| Mũi cắt + khoang máy              |      97 |      56,3 |                      100,3 |
| Động cơ + khoang máy + hiệu suất  |     111 |      54,7 |                      109,6 |
| Mũi cắt + hiệu suất + búa tự động |     117 |      54,0 |                      104,7 |

“Bụi kiếm thêm” là thu nhập tinh luyện, chưa trừ tiền mua. Không có lựa chọn nào hoàn vốn thêm so với giữ tiền trong đúng 120 giây này. Với máy, thu nhập vượt đối chứng khoảng 95,7 Bụi, vẫn dưới giá 120. Tuy nhiên máy vượt xa các tổ hợp đã thử về tăng sản lượng và thu nhập.

Nguyên nhân: từ một lên hai máy nhân đôi cả năng lực đào lẫn vận chuyển; những nâng cấp còn lại cải thiện một phần chu kỳ. Máy mua sớm còn giúp chạm 25% sớm để nhận tiếp máy miễn phí. Vì cửa sổ cho phép cột mốc/combo hoạt động bình thường, mức tăng khoảng 125% số ô so với giữ tiền có cả hiệu ứng dây chuyền, không chỉ sức mạnh trực tiếp của máy mới.

Giá hiện tại 120 / 198 / 327 tăng dần trong khi lợi ích số máy giảm dần: +100% khi 1→2, +50% khi 2→3, +33% khi 3→4; thứ tự thực tế có thể xen máy thưởng. **Không nên tăng đồng loạt hệ số giá**, vì sẽ làm các máy cuối càng kém hấp dẫn.

**Phương án đã thử:** giá 150 / 210 / 294, tương đương `ceil(150 × 1,4^L)`. Tổng mua ba máy tăng nhẹ 645→654 Bụi, nhưng bớt tập trung sức mạnh ở lần mua đầu. Với kế hoạch mua cũ, sạch map trung bình 766,9→812,9 giây, chậm khoảng 6%; vẫn đủ 5 máy và tinh luyện hết tài nguyên. Đây là ứng viên để thử tiếp, chưa chứng minh đã ngang hiệu quả với mọi build.

## 2. Zoom đang tạo lợi thế không tốn tài nguyên

`MacroLOD.update` tự phá phần ô thường còn lại của cụm khi tỷ lệ khai thác vượt 75%, nhưng trước cột mốc 75% chỉ thực hiện khi `zoom < 1,5`. Từ cột mốc 75%, ngưỡng giảm xuống 60% và cơ chế chạy kể cả zoom lớn.

| Seed  | Zoom 1,2 |  Zoom 2 | Chênh lệch thời gian sạch map |
| ----- | -------: | ------: | ----------------------------: |
| 68142 |  774,0 s | 862,9 s |                       +88,9 s |
| 9123  |  775,9 s | 881,0 s |                      +105,2 s |
| 2026  |  750,8 s | 832,8 s |                       +81,9 s |

Hai nhánh giữ cùng cơ chế từ 75% trở đi; đây không phải đối chứng tắt Macro hoàn toàn. Chênh lệch toàn lượt khoảng 11–14% cho thấy người chơi nhìn gần đang bị bất lợi dù mua cùng build.

**Đề xuất ưu tiên:** tách điều kiện gameplay khỏi camera. Giữ luật gom ô như zoom nhỏ hiện tại ở mọi mức nhìn: trước mốc 75% cần >75% cụm, sau mốc cần >60%; vẫn chỉ gọt ô thường thành hạt, không tự cộng tiền và không xóa khoáng hiếm. Camera chỉ quyết định cách hiển thị. Phương án này bảo toàn nhịp hiện tại của người chơi zoom nhỏ.

## 3. Tự động tinh luyện yếu, làm nhánh thu thập có vẻ quá mạnh

Tốc độ hiện tại là `0,65 × (1 + 0,25 × (L−1))` **nhát đập/giây**, mỗi Geode cần 2–3 nhát. Cấp đầu chỉ xử lý xấp xỉ 0,22–0,33 Geode/giây khi có hàng liên tục. Búa đánh tuần tự; sáu vị trí trên bàn không tương đương sáu búa chạy song song.

Kế hoạch mua cũ thiên về thu thập: sau 40 phút tự động mới dọn 68,8–76,9% map. Không dùng kết quả này để kết luận mọi cách chơi tự động đều mất hơn 40 phút: chuyển sang kế hoạch ưu tiên búa đã dọn map trong 29,6–32,5 phút và tinh luyện hết trong 31,6–34,4 phút.

Ở cửa sổ giây 600, mua thêm máy giá 327 gần như không tăng số Geode tinh luyện khi không đập tay: vẫn trung bình 29,3 Geode/120 giây. Nâng búa giá 27 tăng lên 36,3. Nút thắt lúc này là xử lý, không phải thiếu máy.

**Phương án đã thử:** giữ giá và mở tự động bằng 20 Bụi; đổi tốc độ thành `0,9 + 0,3 × (L−1)` nhát/giây, L≥1; L=0 vẫn hoàn toàn thủ công. Cấp 1: 0,65→0,9; cấp 6: 1,4625→2,4; cấp 12: 2,4375→4,2. Không cho tự động tạo combo.

Cùng kế hoạch ưu tiên búa, thông số này cho sạch map 20,4–21,8 phút, tinh luyện hết 21,4–23,1 phút. Trung bình thời gian sạch map giảm khoảng 32%. Chơi chủ động hiện tại vẫn nhanh hơn rõ rệt, khoảng 12,5–12,9 phút. Đây là buff có mục tiêu, không cần giảm sức đào toàn game để ép người chơi chờ.

Khi áp dụng công thức mới, sửa mô tả “+25% tốc độ/cấp” thành tốc độ nhát/giây hiện tại→kế tiếp, vì giá trị mới không còn dùng mức +25% gốc.

## 4. Các nhánh chưa cần nerf

| Nhánh/cơ chế | Bằng chứng                                                                                                                                                                           | Hướng xử lý                                                                                                                              |
| ------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------- |
| Khoang máy   | Thử 1/2/4/6/9/13 thay cho 1/2/4/7/12/20 chỉ kéo thời gian sạch map trung bình thêm 1,3% với kế hoạch cũ.                                                                             | Giữ hiện tại trong vòng đầu. Giữ mốc 4 sức chứa để tiếp cận Heavy Core. Không suy rộng kết quả sang tuyến vận chuyển rất dài hoặc Relay. |
| Mũi cắt      | Đổi +3 thành +2 HP/s mỗi cấp làm lượt chậm trung bình 6,1%, nhưng chưa chứng minh mũi cắt vượt tổ hợp khác.                                                                          | Giữ +3; nerf lúc này sẽ tăng thời gian chờ đào.                                                                                          |
| Động cơ      | Vẫn trả tiền nhưng bỏ tác dụng tăng tốc làm lượt chậm khoảng 9,7%.                                                                                                                   | Có giá trị thực; chưa thấy exploit.                                                                                                      |
| Combo tay    | Bỏ buff nhưng giữ các quy tắc khác làm lượt chậm khoảng 12,4%.                                                                                                                       | Giữ thưởng thao tác trong vòng đầu, tránh vừa buff tự động vừa nerf phần thưởng chơi tay.                                                |
| Hiệu suất    | Mua sớm trong kế hoạch đã thử nhanh hơn kế hoạch cũ trung bình khoảng 2%, không có snowball áp đảo. Cấp muộn hoàn vốn nhanh khi có nhiều hàng, nhưng cuối map có thể không hoàn vốn. | Giữ +15% cộng dồn. Hiển thị thời gian/giá trị hoàn vốn ước lượng nếu bổ sung gợi ý.                                                      |
| Kho Thô      | Mua thêm không tăng sản lượng trong các cửa sổ chơi tay đã đo vì chưa có máy chờ. Khi tự động và kho đầy, nâng kho giúp chứa thêm nhưng không tăng ngay tiền tinh luyện.             | Gợi ý theo thời gian máy chờ và lượng hàng tồn; tránh khuyến khích mua dung lượng khi xử lý mới là nút thắt.                             |

Kế hoạch chơi tay bỏ tự động và chỉ mua một cấp Kho Thô đạt sạch map trung bình 734,9 giây, nhanh hơn kế hoạch cũ 4,2%, dù có lúc máy chờ. Điều này cho thấy bảng mua cũ chưa phải chiến lược tối ưu và không nên dùng nó làm bằng chứng mọi nhánh đều cân bằng. Hai kế hoạch thay thế chỉ là mẫu kiểm tra, chưa phải tìm kiếm build tối ưu toàn cục.

## Phương án triển khai theo thứ tự

1. **Tách Macro khỏi zoom**, giữ ngưỡng hiện tại. Kiểm tra cùng seed/build/thao tác ở zoom 1,0 / 1,49 / 1,5 / 2,0 cho tiến trình giống nhau.
2. **Thử lại giá máy 150/210/294**, giữ máy thưởng 25% và giới hạn 5 máy. So cả kế hoạch mua cũ, ưu tiên máy và đổi đầu tư khi chưa đủ tiền; không ép mọi build phải chậm thêm 6%.
3. **Buff búa theo 0,9 + 0,3×(L−1)** và sửa mô tả. Giữ giá đầu 20; thao tác tay vẫn tạo combo, búa tự động không tạo combo.
4. Giữ khoang, mũi cắt, động cơ, hiệu suất và combo trong vòng đầu. Sau khi có số liệu mới mới quyết định đợt hai.
5. Chỉnh gợi ý nút thắt dựa trên thời gian chờ kéo dài, tốc độ hàng vào/ra; phân biệt “cần thêm chỗ chứa” và “cần tăng xử lý”.

Đã mô phỏng cả ba thay đổi đầu kết hợp, variant `candidate`:

| Cách chơi                     | Hiện tại, trung bình sạch map / xử lý hết | Phương án kết hợp  | Phạm vi sạch map mới |
| ----------------------------- | ----------------------------------------- | ------------------ | -------------------- |
| Tay nhanh, kế hoạch mua cũ    | 12,78 / 12,99 phút                        | 13,54 / 13,69 phút | 13,29–13,71 phút     |
| Tự động, kế hoạch ưu tiên búa | 30,72 / 32,66 phút                        | 21,25 / 22,50 phút | 20,72–22,01 phút     |

Phương án kết hợp vẫn hoàn thành đủ hàng trên ba seed. Trong các lượt này zoom là 1,2, nên việc tách Macro khỏi camera giữ nguyên hành vi Macro; chưa chạy đối chứng phương án mới ở zoom lớn để chứng minh tính độc lập camera. Chưa kiểm chứng phương án kết hợp trên trình duyệt hoặc save cũ, vì production chưa đổi.

Mục tiêu vòng nghiệm thu tiếp theo: 10–20 seed, ba kiểu chơi tay nhanh/tay chậm/tự động, nhiều mức zoom; cả đào tự do và cờ gần/xa, có đoạn bị Heavy Core chặn; save cũ có/không Relay. Tách thời gian sạch map khỏi thời gian xử lý hết hàng. Kiểm tra chi phí mua, không nhân Lõi/tài nguyên và không làm mất hàng khi đổi sức chứa. Ghi thời gian chờ theo tỷ lệ tổng thời gian máy để so các đội có số máy khác nhau.

Ngưỡng dự kiến để chấp nhận, cần chốt qua lượt người thật: chơi tay vẫn giữ khoảng 12–15 phút; tự động có đầu tư đúng khoảng 20–25 phút; lần đầu tư nhỏ vẫn trong 30 giây; zoom không làm thay đổi sản lượng. Đây là mục tiêu thử nghiệm, không phải kết quả đã đạt cho mọi seed hoặc cách đặt cờ.

## Tái lập và bằng chứng

```sh
node --experimental-strip-types scripts/upgrade-audit.ts
node --experimental-strip-types scripts/upgrade-budget-audit.ts
# Cần chạy npm run dev ở cửa sổ khác:
node --experimental-strip-types scripts/upgrade-browser-audit.mjs
```

- `artifacts/upgrade-audit-2026-12-09/results.json`: 54 kịch bản dài, 144 cửa sổ tách tác dụng, lịch mua và các variant thử.
- `artifacts/upgrade-audit-2026-12-09/budget.json`: 18 cửa sổ cùng ngân sách; ghi cả tiền thừa và thu nhập sau khi trả chi phí.
- `artifacts/upgrade-audit-2026-12-09/browser.json`: thao tác trình duyệt và số liệu kiếm/mua thật trong save thử.
- Ảnh cùng thư mục: `01-map.png`, `02-refinery.png`, `03-auto-bottleneck.png`, `04-manual-swipe.png`.
- 51/51 tests hiện có đạt; TypeScript không báo lỗi. Kịch bản mới được chạy trực tiếp và kiểm tra định dạng.

Các kết luận về sức mạnh máy áp dụng rõ nhất cho khai thác tự do. Tuyến trạm–cờ chỉ giao một ô chắn đầu tiên nên sức đào nhiều máy không cộng tuyến tính; chưa xếp hạng OP riêng chế độ đó. Chưa đo người chơi trên điện thoại, người thật hoặc công nghệ giữ từ lượt trước. Không reset save, commit hay xuất bản thay đổi.
