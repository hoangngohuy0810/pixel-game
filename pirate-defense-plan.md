# Kế hoạch hải tặc và phòng thủ — 09/12/2026

Trạng thái: thiết kế, chưa triển khai gameplay. Các con số dưới đây là ứng viên cần nghiệm thu.

## Những điểm đã chốt với người chơi

- Hải tặc chỉ hoạt động sau mốc 25%; sau đó xuất hiện theo khoảng thời gian ngẫu nhiên có giới hạn.
- Thắng không nhận thưởng. Thua mất tài nguyên thực sự, không sinh hàng để nhặt lại.
- Hải tặc luôn ưu tiên máy khai thác đang ở ngoài; khi không còn máy có thể tấn công mới chuyển sang trạm.
- Máy khai thác không có vũ khí. Trạm phụ trách chiến đấu; máy nâng thân, giáp từ tính và động cơ để sống sót khi rút về.
- Máy bị hạ mất hàng đang chở rồi tự phục hồi tại trạm, không phải mua lại.
- Radar thông báo khi địch bắt đầu xuất hiện trên map, kể cả người chơi đang ở khoang.

## Liên kết với vòng chơi

Đào nhanh hơn → đầy khoang sớm → dành nhiều thời gian vận chuyển → tốc độ, giáp và khoảng cách tới trạm trở thành quyết định kinh tế. Khi có địch, rút đội làm giảm nguồn hàng; Kho Thô dự trữ và tinh luyện tự động duy trì thu nhập trong lúc đó. Relay chỉ nhận hàng, không được coi là căn cứ an toàn hoặc thay thế trạm phục hồi.

Nhánh mới gồm súng trạm (sát thương, nhịp bắn, tầm bắn), phòng thủ trạm, thân máy và giáp từ tính. Thân tăng máu; giáp hấp thụ sát thương và hồi khi thoát giao chiến/ở trạm. Động cơ vẫn nằm ở nhánh thu thập. Bản đầu dùng Bụi, không thêm tiền tệ hoặc tiêu Lõi cho phòng thủ.

## Nhịp và thiệt hại đề xuất

- Cho xem/mua phòng thủ từ 20%; đạt 25% mở hải tặc, có 30–45 giây chuẩn bị trước đợt đầu. Tiếp tục giữ máy thưởng 25%.
- Đợt đầu 2 địch. Sau khi một đợt kết thúc, chờ ngẫu nhiên 150–210 giây; không chồng đợt. Sức mạnh tăng theo tiến độ, không tăng vô hạn theo thời gian ngồi chờ.
- Địch vào từ mép map, vị trí xuất hiện phải cho đủ thời gian phản ứng. Không sinh sát máy; không được biến mất/bỏ qua để đánh trạm khi vẫn còn máy ngoài căn cứ. Máy đã cập trạm được trạm bảo vệ.
- Có lệnh rút toàn đội, ngừng đào và giữ cờ cũ. Máy bị hạ chuyển sang trạng thái phục hồi đề xuất 15 giây, không tiếp tục đào/chở/nhận hàng; xong mới hoạt động lại.
- Trạm bị xuyên thủng mất một phần Bụi dự trữ, có trần theo đợt; cùng một đợt không được trừ lặp mỗi khung hình. Tỷ lệ và trần tiền phải dựa vào phép đo ngân sách, chưa chốt.
- Không sinh đợt mới từ 100% map. Xử lý xong đợt đang có trước tổng kết; hàng còn lại tiếp tục tinh luyện.

## Cơ sở tính toán đã có

Đã đo 45 lượt trên source hiện tại: 3 seed × 5 cấu hình × 3 nhịp chơi, không có giao chiến, rút lui hoặc chi phí phòng thủ. Giữ hỗ trợ máy đầu hiện có, không dùng hỗ trợ thao tác tay.

| Trung bình, chơi tay nhanh                   | Hiện tại: bay 64 / đào 10 | Ứng viên: bay 48 / đào 16 |
| -------------------------------------------- | ------------------------: | ------------------------: |
| Hàng giao trong 60 giây                      |                      43,0 |                      45,7 |
| Nâng cấp đầu                                 |                    21,0 s |                    18,0 s |
| Khoảng bàn trống dài nhất trong 180 giây đầu |                    4,40 s |                    3,05 s |
| Sạch map, chưa có chiến đấu                  |                10,99 phút |                11,89 phút |

Không suy ra đã đủ việc cho người thật từ nhịp bot. Dữ liệu: `artifacts/pirate-design-2026-12-09/pacing.json`; tái lập bằng `node --experimental-strip-types scripts/pirate-pacing-study.ts`.

## Thứ tự triển khai và nghiệm thu sau khi duyệt thiết kế

1. **Chốt chu kỳ đào–bay:** thử 48/16, giữ chi phí cũ làm đối chứng; đo cả bay về ×2,5 và thưởng ×2 tại 50%. Với 48/16, P90 chuyến về ở giai đoạn 25–50% chỉ khoảng 2,26 giây, sau 50% còn 1,59 giây. Phải thử giảm các hệ số về trước khi chốt sát thương/giáp; chỉ giảm tốc gốc chưa đủ tạo cuộc truy đuổi có ý nghĩa.
2. **Chốt luật mất tài nguyên:** hàng trên máy mất theo loại; không hoàn lại vào map. Heavy Core mất đồng nghĩa có thể thiếu Lõi mua đủ hai công nghệ. Đề xuất giữ Lõi đã tinh luyện ở trạm và vẫn cho hoàn thành map dù thiếu công nghệ. Chốt việc này trước khi thêm thiệt hại thật.
3. **Mô phỏng kinh tế và giao chiến:** so không đầu tư, nâng động cơ, nâng giáp và nâng súng; tính cả tiền mất, thời gian rút/khôi phục, thời gian chết máy và chậm nâng sản xuất. Tiền phòng thủ phải thấp hơn tổn thất có thể tránh trong phần lượt còn lại; không để bỏ mặc đội máy luôn có lợi hơn nâng phòng thủ.
4. **Địch và trạm:** một loại địch, một hệ súng tự động trước; kiểm tra chọn mục tiêu, vùng bắn, thời gian tiếp cận và đổi sang trạm. Chốt địch có vượt địa hình hay không trước khi tính quãng đuổi, không dùng một đường thẳng để thay cho đường bay thực tế.
5. **Tích hợp điều khiển, lưu và thống kê:** cảnh báo cả trong khoang; rút đội, máu/giáp/phục hồi; lưu đợt địch và thời điểm kế tiếp, không tải lại để né trận hoặc đổi kết quả ngẫu nhiên. Thống kê phải tách tài nguyên còn lại, tinh luyện và đã mất.
6. **Nghiệm thu cuối:** 10–20 seed; tay nhanh/chậm/tự động; cờ gần/xa, chở Heavy Core, Kho Thô đầy, Relay, save giữa trận và mốc 25/50/75/100%. Kiểm tra không thưởng khi thắng, trừ hàng đúng một lần khi thua, máy phục hồi được và map vẫn hoàn thành. Đo số đợt và tổng thiệt hại của lượt tự động dài để tránh phạt người chơi chậm quá mức.

Chưa chốt máu, sát thương, giá phòng thủ và điều chỉnh thưởng 50%; các giá trị đó phụ thuộc chu kỳ vận chuyển và mô phỏng chiến đấu ở bước 1–3. Chưa thêm cơ chế hải tặc hoặc thay thông số production.
