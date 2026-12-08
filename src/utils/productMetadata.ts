import type {
  GiftItem,
  HobbyCategory,
  OccasionType,
  PersonalityTrait,
  RelationshipCategory,
} from '../types/gift';

export interface ProductMetadataInput {
  title: string;
  categoryName?: string | null;
  price?: number;
}

export interface AIProductMetadata {
  version: 1;
  provider: 'gemini';
  category: HobbyCategory;
  categoryName: string;
  relationships: Exclude<RelationshipCategory, 'all'>[];
  relationshipFit: Partial<Record<Exclude<RelationshipCategory, 'all'>, string>>;
  personalities: PersonalityTrait[];
  personalityFitAdvice: Partial<Record<PersonalityTrait, string>>;
  occasions: OccasionType[];
  shortDesc: string;
  whyItFits: string;
  presentationTip: string;
  shoppingAdvice: string;
  tags: string[];
  generatedAt: string;
}

const CATEGORY_LABELS: Record<HobbyCategory, string> = {
  fashion: 'Thời trang & Trang sức',
  art_diy: 'Nghệ thuật & Handmade',
  experience: 'Trải nghiệm & Hẹn hò',
  wellness: 'Chăm sóc bản thân & Thư giãn',
  tech: 'Công nghệ & Tiện ích',
  gourmet: 'Ẩm thực & Cà phê',
  books_chill: 'Sách & Boardgame',
  sports: 'Thể thao & Hoạt động',
  other: 'Quà tặng khác',
};

const RELATIONSHIPS: Exclude<RelationshipCategory, 'all'>[] = [
  'lover',
  'bestfriend',
  'family',
  'coworker',
];

const TRAIT_LABELS: Record<PersonalityTrait, string> = {
  extrovert: 'hướng ngoại',
  introvert: 'hướng nội',
  creative: 'sáng tạo',
  practical: 'thực tế',
  adventurous: 'phiêu lưu',
  homebody: 'thích ở nhà',
};

function normalize(value: string): string {
  return value
    .toLocaleLowerCase('vi')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function containsAny(value: string, terms: string[]): boolean {
  return terms.some((term) => value.includes(term));
}

function categoryFromText(value: string): HobbyCategory | null {
  const text = normalize(value);
  if (!text) return null;

  // Specific product clues take priority over broad Shopee category names.
  if (containsAny(text, ['sach', 'truyen', 'boardgame', 'board game', 'kindle', 'sach noi'])) return 'books_chill';
  if (containsAny(text, ['the thao', 'yoga', 'gym', 'chay bo', 'cau long', 'bong da', 'trekking', 'camping', 'cam trai', 'leo nui', 'xe dap', 'da ngoai'])) return 'sports';
  if (containsAny(text, ['ca phe', 'cafe', 'tra hoa', 'tra sua', 'banh', 'snack', 'socola', 'chocolate', 'do an', 'dac san', 'dung cu pha'])) return 'gourmet';
  if (containsAny(text, ['tai nghe', 'loa bluetooth', 'loa mini', 'micro karaoke', 'sac du phong', 'pin du phong', 'cap sac', 'ban phim', 'chuot may tinh', 'may chieu', 'camera', 'may anh', 'may in anh', 'dien tu', 'cong nghe', 'smartwatch', 'dong ho thong minh'])) return 'tech';
  if (containsAny(text, ['massage', 'skincare', 'cham soc da', 'may rua mat', 'spa', 'tinh dau', 'nen thom', 'duong da', 'cham soc toc', 'my pham', 'duong the'])) return 'wellness';
  if (containsAny(text, ['workshop', 've xem', 've tham quan', 'du lich', 'tour ', 'du thuyen', 'trai nghiem', 'hen ho', 'khoa hoc trai nghiem'])) return 'experience';
  if (containsAny(text, ['handmade', 'scrapbook', 'diy', 'lam gom', 'gom thu cong', 'to tuong', 've tranh', 'mau ve', 'tranh', 'album anh', 'so tay handmade', 'resin', 'sticker', 'do thu cong'])) return 'art_diy';
  if (containsAny(text, ['trang suc', 'nhan ', 'vong tay', 'day chuyen', 'khuyen tai', 'tui xach', 'vi da', 'quan ao', 'ao khoac', 'ao thun', 'giay dep', 'sneaker', 'phu kien thoi trang', 'dong ho'])) return 'fashion';

  const categoryAliases: Array<[HobbyCategory, string[]]> = [
    ['fashion', ['thoi trang', 'trang suc', 'fashion', 'phu kien']],
    ['art_diy', ['nghe thuat', 'handmade', 'thu cong', 'do diy', 'art diy']],
    ['experience', ['trai nghiem', 'hen ho', 'du lich', 'experience']],
    ['wellness', ['cham soc ban than', 'thu gian', 'wellness', 'spa']],
    ['tech', ['cong nghe', 'tien ich', 'dien tu', 'tech']],
    ['gourmet', ['am thuc', 'ca phe', 'do an', 'gourmet']],
    ['books_chill', ['sach', 'boardgame', 'books', 'chill']],
    ['sports', ['the thao', 'hoat dong', 'sports']],
  ];

  for (const [category, aliases] of categoryAliases) {
    if (containsAny(text, aliases)) return category;
  }
  return null;
}

export function inferGiftCategory(title: string, categoryName?: string | null): HobbyCategory {
  return categoryFromText(title) || categoryFromText(categoryName || '') || 'other';
}

export function inferGiftCategoryName(title: string, categoryName?: string | null): string {
  return CATEGORY_LABELS[inferGiftCategory(title, categoryName)];
}

const TRAIT_KEYWORDS: Record<PersonalityTrait, string[]> = {
  extrovert: ['boardgame', 'board game', 'karaoke', 'loa bluetooth', 'micro', 'tiec', 'party', 'hop nhom', 'picnic', 'game nhom', 'su kien'],
  introvert: ['sach', 'kindle', 'tai nghe', 'chong on', 'den ngu', 'nen thom', 'tinh dau', 'tra ', 'ca phe', 'so tay', 'nhat ky', 'doc sach'],
  creative: ['handmade', 'diy', 've tranh', 'to tuong', 'scrapbook', 'album anh', 'may in anh', 'may anh', 'resin', 'gom', 'sticker', 'trang tri', 'decor', 'thiet ke'],
  practical: ['binh giu nhiet', 'sac du phong', 'pin du phong', 'balo', 'tui xach', 'vi da', 'dong ho', 'gia dung', 'massage', 'may rua mat', 'dung cu', 'may xay', 'may pha', 'phu kien'],
  adventurous: ['trekking', 'camping', 'cam trai', 'du lich', 'leo nui', 'dap xe', 'chay bo', 'the thao', 'da ngoai', 'chong nuoc', 'camera hanh dong', 'balo du lich'],
  homebody: ['nen thom', 'tinh dau', 'den ngu', 'chan', 'goi', 'tra ', 'ca phe', 'do bep', 'cay canh', 'decor', 'may pha ca phe', 'massage', 'sach'],
};

const CATEGORY_TRAITS: Record<HobbyCategory, PersonalityTrait[]> = {
  fashion: ['creative', 'practical'],
  art_diy: ['creative', 'introvert', 'homebody'],
  experience: ['extrovert', 'adventurous', 'creative'],
  wellness: ['homebody', 'practical', 'introvert'],
  tech: ['practical', 'creative', 'introvert'],
  gourmet: ['homebody', 'extrovert', 'introvert'],
  books_chill: ['introvert', 'creative', 'homebody'],
  sports: ['adventurous', 'practical', 'extrovert'],
  other: [],
};

export function inferGiftPersonalities(title: string, category: HobbyCategory): PersonalityTrait[] {
  const text = normalize(`${title} ${CATEGORY_LABELS[category]}`);
  const scores = new Map<PersonalityTrait, number>();

  (Object.keys(TRAIT_KEYWORDS) as PersonalityTrait[]).forEach((trait) => {
    const hits = TRAIT_KEYWORDS[trait].filter((keyword) => text.includes(keyword)).length;
    if (hits > 0) scores.set(trait, hits * 3);
  });

  CATEGORY_TRAITS[category].forEach((trait, index) => {
    scores.set(trait, (scores.get(trait) || 0) + Math.max(1, 3 - index));
  });

  return [...scores.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 3)
    .map(([trait]) => trait);
}

function categoryGiftAngle(category: HobbyCategory): string {
  const angles: Record<HobbyCategory, string> = {
    fashion: 'điểm nhấn nằm ở kiểu dáng, màu sắc và chất liệu phù hợp gu cá nhân',
    art_diy: 'giá trị nằm ở dấu ấn riêng, sự tỉ mỉ hoặc khả năng lưu giữ kỷ niệm',
    experience: 'điểm đáng nhớ là hoạt động và khoảnh khắc người nhận có thể trải nghiệm',
    wellness: 'món quà hướng đến sự chăm sóc, thư giãn và cảm giác được quan tâm',
    tech: 'điểm mạnh là công năng và khả năng hỗ trợ một nhu cầu cụ thể hằng ngày',
    gourmet: 'giá trị nằm ở trải nghiệm thưởng thức và khám phá hương vị',
    books_chill: 'món quà khuyến khích giải trí, khám phá ý tưởng hoặc tận hưởng thời gian riêng',
    sports: 'món quà khuyến khích vận động, rèn luyện hoặc khám phá hoạt động mới',
    other: 'cần xem thêm mô tả và thông tin cụ thể để xác định điểm nổi bật của món quà',
  };
  return angles[category];
}

function personalityReason(trait: PersonalityTrait, title: string, category: HobbyCategory): string {
  const reasons: Record<PersonalityTrait, string> = {
    extrovert: 'có thể hợp với người thích kết nối, chia sẻ hoạt động và tạo kỷ niệm cùng mọi người',
    introvert: 'có thể hợp với người thích tận hưởng sở thích trong không gian yên tĩnh hoặc theo nhịp riêng',
    creative: 'có thể hợp với người thích cái đẹp, ý tưởng mới và những lựa chọn có dấu ấn cá nhân',
    practical: 'có thể hợp với người ưu tiên công năng, sự tiện lợi và giá trị sử dụng',
    adventurous: 'có thể hợp với người thích khám phá, di chuyển hoặc thử những trải nghiệm mới',
    homebody: 'có thể hợp với người yêu không gian riêng, sự thoải mái và những thú vui tại nhà',
  };
  return `“${title}” thuộc nhóm ${CATEGORY_LABELS[category].toLowerCase()}, ${reasons[trait]}.`;
}

function relationshipReason(
  relationship: Exclude<RelationshipCategory, 'all'>,
  title: string,
  category: HobbyCategory,
): string {
  const recipientAngle: Record<Exclude<RelationshipCategory, 'all'>, string> = {
    lover: 'Với người yêu, hãy chọn phiên bản gợi nhắc sở thích chung hoặc một kỷ niệm riêng của hai người.',
    bestfriend: 'Với bạn thân, ưu tiên đúng gu, có thể dùng chung hoặc gắn với một câu chuyện vui của hai người.',
    family: 'Với người thân, cân nhắc nhu cầu thực tế, độ tuổi và sự tiện dụng trước khi chọn.',
    coworker: 'Với đồng nghiệp, nên chọn kiểu dáng trung tính, lịch sự và phù hợp môi trường làm việc.',
  };
  return `${recipientAngle[relationship]} ${categoryGiftAngle(category)}; hãy đối chiếu điều đó với sản phẩm “${title}”.`;
}

function presentationAdvice(title: string, category: HobbyCategory): string {
  const advice: Record<HobbyCategory, string> = {
    fashion: 'Kiểm tra size, màu sắc và chất liệu trước khi gói. Có thể kèm thiệp nhỏ giải thích vì sao bạn chọn kiểu dáng này.',
    art_diy: 'Dùng hộp hoặc giấy gói đơn giản để làm nổi bật chi tiết thủ công. Kèm một lời nhắn kể câu chuyện phía sau món quà.',
    experience: 'In hoặc viết lại thông tin buổi trải nghiệm, thời hạn sử dụng và lịch dự kiến; chuẩn bị phương án đổi lịch nếu cần.',
    wellness: 'Đặt sản phẩm trong túi/hộp sạch, ghi chú cách sử dụng và lưu ý thành phần hoặc hạn dùng nếu có.',
    tech: 'Giữ nguyên phụ kiện, phiếu bảo hành và hướng dẫn sử dụng. Nên kiểm tra sản phẩm hoạt động bình thường trước khi trao tặng.',
    gourmet: 'Chọn hộp kín, ghi chú thành phần và hạn sử dụng; trình bày theo một set nhỏ để món quà trông chỉn chu.',
    books_chill: 'Kèm lời đề tặng ở trang đầu hoặc một tấm bookmark; với trò chơi, có thể chuẩn bị một buổi chơi cùng nhau.',
    sports: 'Kiểm tra kích thước, chất liệu và mức độ phù hợp với hoạt động người nhận thường chơi; có thể gói cùng một lời chúc luyện tập vui vẻ.',
    other: 'Đóng gói gọn gàng, giữ lại phụ kiện và hướng dẫn đi kèm; viết một tấm thiệp nêu lý do bạn chọn món quà này.',
  };
  return `Khi tặng “${title}”: ${advice[category]}`;
}

function shoppingAdvice(title: string, category: HobbyCategory, productUrl: string): string {
  const checks: Record<HobbyCategory, string> = {
    fashion: 'xem bảng size, chất liệu, màu thực tế, chính sách đổi trả và ảnh đánh giá của người mua',
    art_diy: 'xem kích thước, vật liệu, độ hoàn thiện, thành phần bộ sản phẩm và ảnh thật từ người mua',
    experience: 'xác minh địa điểm, lịch hoạt động, thời hạn sử dụng, điều kiện đặt chỗ và hoàn/đổi vé',
    wellness: 'kiểm tra thành phần, nguồn gốc, hạn sử dụng, hướng dẫn an toàn và tình trạng niêm phong',
    tech: 'kiểm tra thông số tương thích, phụ kiện đi kèm, thời hạn bảo hành và chính sách đổi lỗi',
    gourmet: 'kiểm tra thành phần, khối lượng, ngày sản xuất, hạn sử dụng và điều kiện bảo quản',
    books_chill: 'xem đúng phiên bản/ngôn ngữ, số lượng món trong bộ, kích thước và ảnh đánh giá thực tế',
    sports: 'đối chiếu kích thước, chất liệu, hướng dẫn sử dụng và mức độ phù hợp với môn thể thao',
    other: 'kiểm tra công dụng, kích thước, chất liệu, thông tin người bán và ảnh đánh giá thực tế',
  };
  const linkNote = productUrl ? ' Mở đúng đường dẫn sản phẩm bên dưới để đối chiếu phân loại và biến thể.' : '';
  return `Trước khi mua “${title}”, ${checks[category]}.${linkNote} Giá, phí vận chuyển và ưu đãi có thể thay đổi theo thời điểm.`;
}

export function buildShopeeGiftMetadata(
  input: ProductMetadataInput,
  productUrl = '',
): Pick<GiftItem,
  | 'relationships'
  | 'relationshipFit'
  | 'personalities'
  | 'personalityFitAdvice'
  | 'category'
  | 'categoryName'
  | 'shortDesc'
  | 'whyItFits'
  | 'presentationTip'
  | 'shoppingAdvice'
  | 'tags'
  | 'occasions'
> {
  const title = input.title.trim() || 'Sản phẩm Shopee';
  const category = inferGiftCategory(title, input.categoryName);
  const categoryName = CATEGORY_LABELS[category];
  const personalities = inferGiftPersonalities(title, category);
  const mainTrait = personalities[0] ? TRAIT_LABELS[personalities[0]] : '';
  const angle = categoryGiftAngle(category);

  const relationshipFit = Object.fromEntries(
    RELATIONSHIPS.map((relationship) => [
      relationship,
      relationshipReason(relationship, title, category),
    ]),
  ) as GiftItem['relationshipFit'];

  const personalityFitAdvice = Object.fromEntries(
    personalities.map((trait) => [trait, personalityReason(trait, title, category)]),
  ) as GiftItem['personalityFitAdvice'];

  const tags = ['shopee', 'quà tặng', categoryName];
  if (personalities.includes('practical')) tags.push('Thực dụng / Hữu ích');

  return {
    relationships: [...RELATIONSHIPS],
    relationshipFit,
    personalities,
    personalityFitAdvice,
    category,
    categoryName,
    occasions: ['birthday', 'just_because'],
    shortDesc: `“${title}” là gợi ý quà thuộc nhóm ${categoryName.toLowerCase()}; ${angle}.`,
    whyItFits: personalities.length > 0
      ? `“${title}” có điểm phù hợp ở chỗ ${angle}. Sản phẩm này có thể là lựa chọn đáng cân nhắc cho người ${mainTrait}; hãy so khớp với sở thích và nhu cầu thực tế của người nhận trước khi quyết định.`
      : `“${title}” hiện được xếp vào nhóm ${categoryName.toLowerCase()}. Tên sản phẩm chưa đủ dấu hiệu để gán một kiểu tính cách cụ thể; hãy xem công dụng, mô tả và nhu cầu của người nhận trước khi chọn.`,
    presentationTip: presentationAdvice(title, category),
    shoppingAdvice: shoppingAdvice(title, category, productUrl),
    tags,
  };
}


const VALID_AI_CATEGORIES: HobbyCategory[] = [
  'fashion', 'art_diy', 'experience', 'wellness', 'tech', 'gourmet', 'books_chill', 'sports', 'other',
];
const VALID_AI_RELATIONSHIPS: Exclude<RelationshipCategory, 'all'>[] = [
  'lover', 'bestfriend', 'family', 'coworker',
];
const VALID_AI_PERSONALITIES: PersonalityTrait[] = [
  'extrovert', 'introvert', 'creative', 'practical', 'adventurous', 'homebody',
];
const VALID_AI_OCCASIONS: OccasionType[] = [
  'anniversary_love', 'wedding_anniversary', 'birthday', 'valentine', 'christmas_newyear',
  'graduation_job', 'friendship_day', 'parents_day', 'just_because',
];

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

/**
 * Remove internal localization keys accidentally emitted by Gemini.
 * This is intentionally safe to call at both data-normalization and render time
 * so stale JSONB values from older deployments cannot leak into the UI.
 */
export function sanitizeAIProductText(value: unknown, maxLength = 1200): string {
  if (typeof value !== 'string') return '';

  return value
    // Some old records contain "Shopee." immediately before the leaked key.
    // Consume that prefix too; it is part of the malformed token, not user copy.
    .replace(/\s+(?:(?:trên|tại)\s+)?(?:shopee\.)?preferred\.family\.text\.placeholder_avoided_if_missing_[a-z0-9_-]+\b/gi, ' ')
    // Handle variants where Gemini emits the localization namespace with a suffix.
    .replace(/\s+(?:(?:trên|tại)\s+)?[a-z][a-z0-9_-]*\.family\.text\.placeholder_avoided_if_missing_[a-z0-9_-]+\b/gi, ' ')
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\s+([,.;:!?])/g, '$1')
    .replace(/([,;:])\s*$/g, '')
    .replace(/\s{2,}/g, ' ')
    .trim()
    .slice(0, maxLength);
}

function cleanAIText(value: unknown, maxLength = 1200): string {
  return sanitizeAIProductText(value, maxLength);
}

/** Validate JSONB returned by the server before it replaces local fallback metadata. */
export function normalizeAIProductMetadata(value: unknown): AIProductMetadata | null {
  if (!isRecord(value) || value.provider !== 'gemini' || value.version !== 1) return null;
  const category = VALID_AI_CATEGORIES.includes(value.category as HobbyCategory)
    ? value.category as HobbyCategory
    : null;
  if (!category) return null;

  const relationshipFitRaw = isRecord(value.relationshipFit) ? value.relationshipFit : {};
  const relationshipFit: AIProductMetadata['relationshipFit'] = {};
  VALID_AI_RELATIONSHIPS.forEach((relationship) => {
    const text = cleanAIText(relationshipFitRaw[relationship]);
    if (text.length >= 18) relationshipFit[relationship] = text;
  });
  const requestedRelationships = Array.isArray(value.relationships)
    ? value.relationships.filter((item): item is Exclude<RelationshipCategory, 'all'> =>
        typeof item === 'string' && VALID_AI_RELATIONSHIPS.includes(item as Exclude<RelationshipCategory, 'all'>)
      )
    : [];
  const relationships = VALID_AI_RELATIONSHIPS.filter((relationship) =>
    requestedRelationships.includes(relationship) && Boolean(relationshipFit[relationship])
  );

  const personalityFitRaw = isRecord(value.personalityFitAdvice) ? value.personalityFitAdvice : {};
  const personalityFitAdvice: AIProductMetadata['personalityFitAdvice'] = {};
  VALID_AI_PERSONALITIES.forEach((personality) => {
    const text = cleanAIText(personalityFitRaw[personality]);
    if (text.length >= 18) personalityFitAdvice[personality] = text;
  });
  const personalities = Array.isArray(value.personalities)
    ? [...new Set(value.personalities.filter((item): item is PersonalityTrait =>
        typeof item === 'string' && VALID_AI_PERSONALITIES.includes(item as PersonalityTrait) && Boolean(personalityFitAdvice[item as PersonalityTrait])
      ))].slice(0, 3)
    : [];

  const shortDesc = cleanAIText(value.shortDesc, 500);
  const whyItFits = cleanAIText(value.whyItFits, 1200);
  const presentationTip = cleanAIText(value.presentationTip, 1200);
  const shoppingAdvice = cleanAIText(value.shoppingAdvice, 1200);
  if (shortDesc.length < 12 || whyItFits.length < 24 || presentationTip.length < 18 || shoppingAdvice.length < 18) {
    return null;
  }

  const occasions = Array.isArray(value.occasions)
    ? [...new Set(value.occasions.filter((item): item is OccasionType =>
        typeof item === 'string' && VALID_AI_OCCASIONS.includes(item as OccasionType)
      ))].slice(0, 5)
    : [];
  const tags = Array.isArray(value.tags)
    ? [...new Set(value.tags
        .filter((item): item is string => typeof item === 'string')
        .map((item) => cleanAIText(item, 50))
        .filter((item) => item.length > 0))].slice(0, 10)
    : [];

  return {
    version: 1,
    provider: 'gemini',
    category,
    categoryName: CATEGORY_LABELS[category],
    relationships,
    relationshipFit,
    personalities,
    personalityFitAdvice,
    occasions: occasions.length ? occasions : ['birthday', 'just_because'],
    shortDesc,
    whyItFits,
    presentationTip,
    shoppingAdvice,
    tags,
    generatedAt: cleanAIText(value.generatedAt, 50) || new Date().toISOString(),
  };
}
