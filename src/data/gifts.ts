import { RelationshipCategory, PersonalityTrait, OccasionType, HobbyCategory, GiftCollection } from '../types/gift';

export const HERO_IMAGE = '/images/hero_gift_unboxing_1792160969722.jpg';

export interface RelationshipOption {
  id: RelationshipCategory;
  label: string;
  shortDesc: string;
  detailAdvice: string;
  focusTone: string;
}

export const RELATIONSHIPS: RelationshipOption[] = [
  {
    id: 'lover',
    label: 'Quà cho người yêu',
    shortDesc: 'Lãng mạn, mang tính kỷ niệm và gắn kết cảm xúc sâu sắc giữa hai trái tim.',
    detailAdvice: 'Nên ưu tiên các món đồ cá nhân hóa (khắc tên/tọa độ), hương thơm kích hoạt cảm xúc, hoặc trải nghiệm hẹn hò riêng tư.',
    focusTone: 'Lãng mạn & Gắn kết'
  },
  {
    id: 'bestfriend',
    label: 'Quà cho bạn thân',
    shortDesc: 'Vui vẻ, thấu hiểu cá tính, thiết thực và chứa đựng những kỷ niệm "lầy lội" đáng nhớ.',
    detailAdvice: 'Không cần quá cầu kỳ hình thức; hãy chọn thứ đúng gu sở thích, chăm sóc tinh thần hoặc những món quà để tụ tập quẩy cùng nhau.',
    focusTone: 'Tri kỷ & Thấu hiểu'
  },
  {
    id: 'family',
    label: 'Quà cho gia đình',
    shortDesc: 'Chăm sóc sức khỏe, ấm cúng, thể hiện lòng hiếu kính và sự quan tâm bền vững.',
    detailAdvice: 'Đối với bố mẹ và người thân, giá trị tinh thần và sự nâng niu sức khỏe luôn là ưu tiên hàng đầu, đi kèm sự sum vầy.',
    focusTone: 'Hiếu kính & Ấm áp'
  },
  {
    id: 'coworker',
    label: 'Quà cho đồng nghiệp',
    shortDesc: 'Lịch sự, tinh tế, hữu ích cho không gian công sở và nâng tầm hiệu suất làm việc.',
    detailAdvice: 'Chọn món quà trang nhã, công năng thiết thực tại bàn làm việc hoặc hỗ trợ thư giãn sau giờ làm mà không gây cảm giác áp lực.',
    focusTone: 'Lịch thiệp & Chuyên nghiệp'
  }
];

export interface PersonalityOption {
  id: PersonalityTrait;
  label: string;
  tagline: string;
  description: string;
  recommendedTypes: string;
}

export const PERSONALITY_TRAITS: PersonalityOption[] = [
  {
    id: 'extrovert',
    label: 'Hướng ngoại',
    tagline: 'Năng động, thích kết nối & chia sẻ năng lượng',
    description: 'Người tràn đầy năng lượng khi ở giữa đám đông, thích tham gia các sự kiện, chụp ảnh kỷ niệm và trải nghiệm sôi nổi cùng bạn bè.',
    recommendedTypes: 'Workshop đông người, boardgame hội nhóm, loa bluetooth nghe nhạc tiệc tùng, phụ kiện nổi bật.'
  },
  {
    id: 'introvert',
    label: 'Hướng nội',
    tagline: 'Sâu lắng, trân trọng không gian bình yên',
    description: 'Người nạp năng lượng trong sự tĩnh lặng, yêu thích góc nhỏ riêng tư, đọc sách, nghe nhạc acoustic và các cuộc trò chuyện 1-1 sâu sắc.',
    recommendedTypes: 'Nến thơm tự nhiên, đèn ngủ êm dịu, set pha trà/cà phê tại nhà, sách tản văn ý nghĩa.'
  },
  {
    id: 'creative',
    label: 'Sáng tạo',
    tagline: 'Mơ mộng, yêu nghệ thuật & tính độc bản',
    description: 'Người có tâm hồn nghệ sĩ, trân trọng cái đẹp, thích tự tay sáng tạo, ghi chép ký ức và sở hữu những vật phẩm có phong cách riêng biệt.',
    recommendedTypes: 'Sổ scrapbook handmade, làm gốm thủ công, nước hoa cá nhân hóa, tranh ảnh nghệ thuật.'
  },
  {
    id: 'practical',
    label: 'Thực tế',
    tagline: 'Thực tế, coi trọng công năng & giá trị sử dụng',
    description: 'Người thích những món đồ có thể sử dụng hàng ngày, giải quyết các vấn đề thiết thực và có độ bền cao thay vì những thứ hoa mỹ ngắn hạn.',
    recommendedTypes: 'Máy massage cổ vai gáy, bình giữ nhiệt cao cấp, đồ da thật, đồng hồ chống nước bền bỉ.'
  },
  {
    id: 'adventurous',
    label: 'Phiêu lưu',
    tagline: 'Thích khám phá, di chuyển & trải nghiệm mới',
    description: 'Người có tinh thần xê dịch, không ngại thử thách những điều chưa từng làm, thích các hoạt động ngoài trời và lưu giữ khoảnh khắc trên mọi nẻo đường.',
    recommendedTypes: 'Máy in ảnh du lịch, chuyến du thuyền ngắm hoàng hôn, bình nước thể thao dã ngoại, quà gọn nhẹ đa năng.'
  },
  {
    id: 'homebody',
    label: 'Thích ở nhà',
    tagline: 'Yêu tổ ấm, thích chăm sóc không gian sống',
    description: 'Người tìm thấy niềm vui lớn nhất khi cuộn mình trong chăn ấm, biến phòng riêng thành thánh đường thư giãn tuyệt đối sau ngày dài.',
    recommendedTypes: 'Bộ chăn ga lụa êm ái, máy pha cà phê pour-over, tinh dầu khuếch tán, đèn decor ấm cúng.'
  }
];

export interface CategoryOption {
  id: HobbyCategory;
  label: string;
  description: string;
}

export const CATEGORIES: CategoryOption[] = [
  { id: 'fashion', label: 'Thời trang & Trang sức', description: 'Trang sức đôi, phụ kiện da thủ công, khăn choàng, đồng hồ' },
  { id: 'art_diy', label: 'Handmade & Kỷ niệm', description: 'Scrapbook ảnh, tranh vẽ chân dung, quà khắc tên riêng' },
  { id: 'experience', label: 'Trải nghiệm & Hẹn hò', description: 'Workshop làm gốm, du thuyền, lớp nến thơm, vé hòa nhạc' },
  { id: 'wellness', label: 'Chăm sóc & Thư giãn', description: 'Nến thơm soy wax, máy massage, tinh dầu, set spa thảo mộc' },
  { id: 'tech', label: 'Công nghệ & Tiện ích', description: 'Loa retro, máy in ảnh mini, đèn ngủ cảm ứng, tai nghe' },
  { id: 'gourmet', label: 'Ẩm thực & Cà phê', description: 'Set pha cafe pour-over, hộp trà hoa cao cấp, rượu vang & ly pha lê' },
  { id: 'books_chill', label: 'Sách & Boardgame', description: 'Sách hay về tình cảm, boardgame kết nối hiểu nhau, cờ gỗ' },
  { id: 'sports', label: 'Thể thao & Hoạt động', description: 'Bình giữ nhiệt cao cấp, phụ kiện chạy bộ, thảm yoga đôi' },
  { id: 'other', label: 'Quà tặng khác', description: 'Sản phẩm chưa đủ thông tin để xếp vào nhóm cụ thể' },
];

export interface OccasionOption {
  id: OccasionType;
  label: string;
  badge: string;
}

export const OCCASIONS: OccasionOption[] = [
  { id: 'anniversary_love', label: 'Kỷ niệm ngày yêu (100 ngày, 1 năm, 3 năm...)', badge: 'Kỷ niệm yêu' },
  { id: 'birthday', label: 'Sinh nhật (Người yêu, Bạn thân, Bố mẹ, Đồng nghiệp)', badge: 'Sinh nhật' },
  { id: 'valentine', label: 'Valentine 14/2 & Valentine Trắng 14/3', badge: 'Valentine' },
  { id: 'wedding_anniversary', label: 'Kỷ niệm ngày cưới (1 năm, 5 năm, 10 năm)', badge: 'Kỷ niệm cưới' },
  { id: 'parents_day', label: 'Ngày của Cha Mẹ / Báo hiếu / Mừng thọ', badge: 'Báo hiếu cha mẹ' },
  { id: 'christmas_newyear', label: 'Giáng sinh & Đón Năm Mới', badge: 'Noel & Năm mới' },
  { id: 'graduation_job', label: 'Tốt nghiệp / Thăng chức / Mở tiệc tân gia', badge: 'Chúc mừng sự nghiệp' },
  { id: 'friendship_day', label: 'Ngày tri ân bạn thân / Cảm ơn tri kỷ', badge: 'Tri ân bạn thân' },
  { id: 'just_because', label: 'Bất ngờ ngẫu hứng (Không vì dịp gì)', badge: 'Bất ngờ ngọt ngào' },
];

export const BUDGET_PRESETS = [
  { label: 'Dưới 100k', min: 0, max: 100000 },
  { label: 'Dưới 150k', min: 0, max: 150000 },
  { label: '100k - 200k', min: 100000, max: 200000 },
  { label: '200k - 500k', min: 200000, max: 500000 },
  { label: '500k - 1 triệu', min: 500000, max: 1000000 },
  { label: 'Trên 1 triệu', min: 1000000, max: 10000000 },
];

export const DEFAULT_COLLECTIONS: GiftCollection[] = [];

export function formatVND(amount: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount);
}
