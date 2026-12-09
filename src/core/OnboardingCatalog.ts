import { DEFENSE_CONFIG } from './DefenseConfig.ts';
export type Illustration =
  'intro' | 'heavy' | 'zero' | 'resonant' | 'fleet' | 'return' | 'cleanup' | 'complete';
export interface OnboardingDefinition {
  id: string;
  revision?: number; // Bump only for deliberate, meaningful rediscovery.
  event?: string;
  value?: number;
  legacyProgress?: number;
  legacyMineral?: number;
  illustration: Illustration;
  title: string;
  copy: string;
  noAwardCopy?: string;
}
/** Presentation catalog. New actual engine events can be registered here without modal edits. */
export const ONBOARDING_CATALOG: readonly OnboardingDefinition[] = [
  {
    id: 'intro',
    illustration: 'intro',
    title: 'Chào mừng đến Crust & Core',
    copy: 'Máy tự đào và mang khoáng về. Mở Khoang tinh luyện, chạm khay thô hoặc nhấn E để nạp; chạm hoặc vuốt búa để đập đá. Lõi vào khay rồi mới cộng Bụi. Dùng 20 Bụi để lắp tinh luyện tự động. Khi bàn trống, hỗ trợ máy là tùy chọn.',
  },
  {
    id: 'mineral.heavy',
    event: 'mine',
    value: 3,
    legacyMineral: 3,
    illustration: 'heavy',
    title: 'Lần đầu khai thác Heavy Core',
    copy: 'Khoáng tím chiếm 3 chỗ trong khoang và làm chuyến về chậm hơn 50%. Tinh luyện nó để nhận Lõi tinh khiết mở công nghệ. Nâng khoang nếu máy không đủ chỗ.',
  },
  {
    id: 'mineral.zero',
    event: 'mine',
    value: 4,
    legacyMineral: 4,
    illustration: 'zero',
    title: 'Đã tìm thấy Zero-G',
    copy: 'Mảnh Zero-G lơ lửng sau khi tách. Máy có thể thu gom; đưa con trỏ gần mảnh chưa có máy nhận để hút. Con trỏ từ tính mở rộng vùng hút. Khoáng vẫn phải về trạm và được tinh luyện.',
  },
  {
    id: 'mineral.resonant',
    event: 'mine',
    value: 5,
    legacyMineral: 5,
    illustration: 'resonant',
    title: 'Khoáng cộng hưởng',
    copy: 'Khi vỡ, khoáng vàng phát xung làm tổn thương Bụi và Đá xung quanh. Chọn tuyến qua cụm này có thể mở đường nhanh hơn. Tài nguyên vẫn đi qua thu gom và tinh luyện.',
  },
  {
    id: 'milestone.25',
    event: 'milestone-harvester',
    legacyProgress: 25,
    illustration: 'fleet',
    title: 'Chúc mừng! Đã khai thác 25%',
    copy:
      'Bạn vừa nhận thêm {awarded} máy khai thác miễn phí. Máy đã được thêm vào đội và tự nhận việc, không cần bấm nhận thưởng. Tầm quan sát cũng đã mở rộng. Hải tặc đã mở; có khoảng ' +
      DEFENSE_CONFIG.firstDelay.join('–') +
      ' giây chuẩn bị trong game sau khi tiếp tục. Mở Phòng thủ, chuẩn bị rút đội khi địch xuất hiện; Relay không an toàn.',
    noAwardCopy:
      'Cột mốc 25% đã được ghi nhận và tầm quan sát đã mở rộng. Không có máy mới được thêm ở lần này; đội hiện tại vẫn tiếp tục làm việc. Hải tặc đã mở; chuẩn bị phòng thủ trong ' +
      DEFENSE_CONFIG.firstDelay.join('–') +
      ' giây game tới. Relay không an toàn.',
  },
  {
    id: 'milestone.50',
    event: 'milestone',
    value: 50,
    legacyProgress: 50,
    illustration: 'return',
    title: 'Nửa hành tinh đã mở · 50%',
    copy: 'Hệ số tốc độ bay về của đội máy hiện là ×1,5 so với trước cột mốc. Chuyến chở Heavy vẫn chịu giảm tốc riêng. Không cần thao tác nhận: hiệu lực đã áp dụng.',
  },
  {
    id: 'milestone.75',
    event: 'milestone',
    value: 75,
    legacyProgress: 75,
    illustration: 'cleanup',
    title: 'Siêu cộng hưởng · 75%',
    copy: 'Tự dọn các phần Bụi và Đá còn lại trong một cụm 4×4 giờ kích hoạt khi cụm đã được khai thác hơn 60%, thay vì hơn 75%. Khoáng hiếm được giữ lại; vật liệu dọn ra vẫn cần thu gom và tinh luyện.',
  },
  {
    id: 'milestone.100',
    event: 'complete',
    legacyProgress: 100,
    illustration: 'complete',
    title: 'Hoàn tất khai thác bề mặt · 100%',
    copy: 'Toàn bộ bề mặt đã được khai thác! Còn {pending} khoáng đang trên đường hoặc chờ tinh luyện. Xem Phòng thủ để đối chiếu tài nguyên đã mất theo loại và Bụi mất. Không có phần thưởng khi thắng giao chiến.',
  },
];
export const definitionKey = (definition: OnboardingDefinition): string =>
  definition.id + '@' + (definition.revision ?? 1);
export const definitionFor = (key: string): OnboardingDefinition | undefined =>
  ONBOARDING_CATALOG.find((d) => definitionKey(d) === key);
