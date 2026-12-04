import express from "express";
import dotenv from "dotenv";
import path from "path";
import { fileURLToPath } from "url";
import { GoogleGenAI } from "@google/genai";
import { GIFTS_DATABASE } from "./src/data/gifts";
import { GiftItem, RelationshipCategory } from "./src/types/gift";

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const port = process.env.PORT || 3000;

app.use(express.json({ limit: "10mb" }));

const ai = process.env.GEMINI_API_KEY
  ? new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    })
  : null;

// Clean markdown code blocks if model output contains ```json
function cleanJsonOutput(raw: string): any {
  let cleaned = raw.trim();
  if (cleaned.startsWith("```json")) {
    cleaned = cleaned.replace(/^```json\s*/, "").replace(/\s*```$/, "");
  } else if (cleaned.startsWith("```")) {
    cleaned = cleaned.replace(/^```\s*/, "").replace(/\s*```$/, "");
  }
  return JSON.parse(cleaned);
}

// Fallback generator for Heartfelt Cards incorporating occasion AND gift details
function generateFallbackCards(
  recipientName: string,
  recipientType: string,
  occasion: string,
  memories: string,
  giftDetails: string,
) {
  const name = recipientName?.trim() || "Người thương";
  const occ = occasion?.trim() || "Kỷ niệm đặc biệt";
  const mem = memories?.trim() || "những khoảnh khắc gắn bó bên nhau";
  const gift = giftDetails?.trim() || "món quà nhỏ này";

  if (recipientType === "lover") {
    return [
      {
        style: "Lãng mạn & Ngọt ngào",
        message: `Gửi ${name} yêu dấu, nhân dịp ${occ}, anh/em muốn gửi trọn vẹn trái tim mình đến người thương cùng món quà ${gift} này. Mong rằng mỗi khi sử dụng hay nhìn thấy nó, ${name} sẽ luôn cảm nhận được hơi ấm và tình yêu chân thành của anh/em. Vẫn nhớ nhất là lúc ${mem}, càng đi cùng nhau, anh/em càng nhận ra em là điều ngọt ngào nhất mà cuộc đời ban tặng. Cảm ơn vì đã luôn ở đây, dịu dàng và ấm áp. Yêu ${name} rất nhiều!`,
      },
      {
        style: "Hài hước & Đáng yêu",
        message: `Chúc mừng ${occ} người yêu khó chiều nhưng đáng yêu nhất quả đất! Món quà ${gift} này đã được anh/em 'thẩm định' kỹ lưỡng, hy vọng sẽ làm dịu bớt tính khí thất thường của ${name}! Nhớ hồi ${mem} mà vẫn còn buồn cười. Mong ${name} tiếp tục bao dung, nhường nhịn và yêu thương anh/em thêm thật nhiều năm tháng nữa nhé!`,
      },
      {
        style: "Tinh tế & Sâu lắng",
        message: `Thân gửi ${name}, chặng đường đi qua có những ngày nắng rực rỡ và cả những ngày mưa giông, nhưng điều kỳ diệu nhất là chúng ta luôn chọn đồng hành cùng nhau. Món quà ${gift} trao tay hôm nay thay cho lời hứa sẽ luôn chở che và trân trọng ${name} qua từng khoảnh khắc. Mỗi khi nhớ lại ${mem}, anh/em lại càng biết ơn vì có em kề bên. Chúc cho tình cảm của chúng mình mãi an yên và bền chặt.`,
      },
    ];
  }

  if (recipientType === "bestfriend") {
    return [
      {
        style: "Tri kỷ & Chân thành",
        message: `Gửi ${name} tri kỷ, nhân dịp ${occ}, tao gửi tặng mày ${gift} như một lời cảm ơn vì đã luôn là chỗ dựa tinh thần số một của tao. Nhớ nhất là lần ${mem}, ở cạnh mày tao luôn được là chính mình thoải mái nhất. Chúc cho tình bạn của tụi mình mãi bền chặt, luôn sát cánh bên nhau qua mọi sóng gió cuộc đời!`,
      },
      {
        style: "Hài hước & Lầy lội",
        message: `Mừng ${occ} của đứa bạn thân nhất trần đời! Cầm lấy ${gift} này và đừng có xúc động phát khóc nhé. Nhớ vụ ${mem} huyền thoại mà tao vẫn còn cười xỉu mỗi khi nhắc lại. Năm nay chúc mày mau giàu, bớt cà khịa tao lại và luôn nhớ bao tao ăn ngon nhé!`,
      },
      {
        style: "Ấm áp & Trưởng thành",
        message: `Thân gửi ${name}, lớn lên rồi mới thấy tìm được một người bạn hiểu từng suy nghĩ của mình là điều vô giá. Món quà ${gift} này hy vọng sẽ mang lại niềm vui nho nhỏ cho mày mỗi ngày. Mỗi khi nghĩ về ${mem}, tao luôn thấy may mắn vì chặng đường trưởng thành có mày song hành. Chúc mày luôn kiên định, bình an và gặt hái mọi điều xứng đáng.`,
      },
    ];
  }

  if (recipientType === "family") {
    return [
      {
        style: "Hiếu kính & Ấm áp",
        message: `Kính gửi ${name}, nhân dịp ${occ}, con/cháu xin gửi trao ${gift} cùng lời chúc sức khỏe dồi dào, niềm vui và bình an đến ${name}. Nhớ những lúc ${mem}, con luôn cảm nhận được tình thương bao la của gia đình. Mong món quà này sẽ mang lại sự ấm áp và nâng niu sức khỏe cho ${name} mỗi ngày.`,
      },
      {
        style: "Gần gũi & Yêu thương",
        message: `Chúc mừng ${name} nhân dịp ${occ}! Cả nhà lúc nào cũng tự hào và biết ơn vì có ${name}. Con gửi tặng ${name} ${gift}, hy vọng ${name} sẽ thật thích và luôn vui vẻ, bớt lo toan để tận hưởng cuộc sống bình yên bên gia đình. Nhớ mãi kỷ niệm ${mem} ấm áp của chúng mình!`,
      },
      {
        style: "Sâu sắc & Trân trọng",
        message: `Gửi ${name} kính yêu, gia đình là điều thiêng liêng nhất, và ${name} chính là ngọn lửa sưởi ấm cho tất cả chúng con. Nhân ngày ${occ}, con xin kính tặng ${name} ${gift} với tất cả lòng biết ơn và kính trọng. Nguyện chúc ${name} luôn an yên trong tâm hồn và trường thọ cùng con cháu.`,
      },
    ];
  }

  // Coworker
  return [
    {
      style: "Lịch thiệp & Tinh tế",
      message: `Thân gửi ${name}, nhân dịp ${occ}, xin gửi tặng bạn món quà ${gift} này cùng lời chúc luôn tràn đầy năng lượng, nhiệt huyết và gặt hái thêm nhiều thành tựu rực rỡ trong sự nghiệp. Rất trân trọng cơ hội được làm việc cùng bạn, nhất là trong những giai đoạn ${mem}.`,
    },
    {
      style: "Gắn kết & Vui vẻ",
      message: `Chúc mừng ${occ} của người đồng nghiệp tuyệt vời! Món quà ${gift} này hy vọng sẽ là người bạn đồng hành đắc lực cho ${name} tại nơi làm việc. Cảm ơn vì luôn mang lại tiếng cười và sự hỗ trợ nhiệt tình cho team, đặc biệt là kỷ niệm ${mem}!`,
    },
    {
      style: "Chuyên nghiệp & Chân thành",
      message: `Gửi ${name}, sự đồng hành và tâm huyết của bạn trong công việc luôn truyền cảm hứng rất lớn cho mọi người xung quanh. Nhân dịp ${occ}, xin gửi tặng bạn ${gift} như một lời tri ân chân thành. Chúc bạn tiếp tục chinh phục những cột mốc mới với bản lĩnh và sự tự tin vốn có.`,
    },
  ];
}

// Fallback generator for Gift Recommendations
function generateLegacyFallbackGifts(
  recipientType: string,
  relationshipDetail: string,
  hobbies: any,
  budgetVND: string,
  occasion: string,
  specialNotes: string,
) {
  const budgetNum = Number(budgetVND) || 800000;
  const hobStr = Array.isArray(hobbies)
    ? hobbies.join(", ")
    : hobbies || "thư giãn, trải nghiệm";
  const occ = occasion || "Kỷ niệm đặc biệt";

  const formatPrice = (p: number) =>
    new Intl.NumberFormat("vi-VN").format(p) + "đ";

  if (recipientType === "lover") {
    return {
      recommendations: [
        {
          title:
            "Hộp Quà Ký Ức Đôi: Vòng Tay Khắc Tọa Độ & Nến Thơm Sáp Đậu Nành",
          category: "Thời trang & Thư giãn",
          estimatedPrice: formatPrice(Math.round(budgetNum * 0.9)),
          whyItFits: `Rất phù hợp cho người yêu nhân dịp ${occ}: Chiếc vòng tay khắc tọa độ ngày kỷ niệm tạo sự kết nối bí mật giữa hai người, kết hợp hương nến thơm gỗ ấm giúp kích hoạt cảm giác thư thái và hoài niệm mỗi khi ở cạnh nhau.`,
          presentationIdea:
            "Giấu chiếc vòng tay bên dưới lớp hoa khô trong hộp quà, kèm thiệp viết tay kể lại ngày đầu hai bạn gặp nhau.",
          actionTip:
            "Đặt làm tại các tiệm bạc thiết kế khắc laser riêng, nến thơm tự nhiên thủ công có thời gian chuẩn bị 2-3 ngày.",
        },
        {
          title:
            "Vé Trải Nghiệm Workshop Nặn Gốm / Làm Nước Hoa Signature 2 Người",
          category: "Trải nghiệm & Hẹn hò",
          estimatedPrice: formatPrice(Math.round(budgetNum * 1.05)),
          whyItFits: `Đáp ứng hoàn hảo sở thích (${hobStr}) và tạo ra kỷ niệm chung vô giá. Theo tâm lý học, những buổi hẹn hò cùng làm một điều mới lạ tạo ra lượng dopamine kết nối cao gấp 3 lần tặng vật phẩm thông thường.`,
          presentationIdea:
            "In voucher thành một chiếc vé máy bay/vé xem phim giả lập để trong cuốn sách người ấy yêu thích.",
          actionTip:
            "Đặt lịch trước 3 ngày tại các xưởng gốm hoặc studio nước hoa nghệ nhân tại Hà Nội/TP.HCM.",
        },
        {
          title: "Album Ảnh Scrapbook Bìa Da Khung Gỗ 365 Ngày & Bút Nhũ Vàng",
          category: "Handmade & Kỷ niệm",
          estimatedPrice: formatPrice(Math.round(budgetNum * 0.6)),
          whyItFits: `Chạm thẳng vào trái tim người nhận với chi tiết (${specialNotes || "chặng đường bên nhau"}). Món quà thể hiện thời gian và tâm sức bạn đầu tư chứ không đơn thuần là chi tiêu tiền bạc.`,
          presentationTip:
            'Chừa sẵn 5 trang cuối cùng còn trống và dán giấy nhớ: "Dành cho những chuyến đi tiếp theo của chúng mình".',
          actionTip:
            "In ảnh polaroid chất lượng cao và mua set sổ kraft thủ công kèm phụ kiện trang trí.",
        },
      ],
      consultantAdvice: `Khi tặng quà cho người yêu nhân dịp ${occ}, hãy chọn không gian riêng tư, ấm cúng và trao quà bằng ánh mắt chân thành. Quan trọng nhất là lời nhắn gửi đi kèm sẽ quyết định 80% cảm xúc của người nhận.`,
    };
  }

  if (recipientType === "bestfriend") {
    return {
      recommendations: [
        {
          title: "Hộp Quà Tri Kỷ: Đèn Ngủ Mặt Trăng Cảm Ứng & Hũ Trà Thảo Mộc",
          category: "Chăm sóc bản thân & Thư giãn",
          estimatedPrice: formatPrice(Math.round(budgetNum * 0.8)),
          whyItFits: `Thể hiện sự chăm sóc sức khỏe tinh thần cho bạn thân, đúng gu (${hobStr}). Vừa là vật dụng decor xinh xắn vừa nhắc nhở bạn thân ngủ sớm và thư giãn sau giờ làm căng thẳng.`,
          presentationIdea:
            "Kẹp vào nắp hộp 3 tấm ảnh dìm hàng đáng yêu nhất từ những chuyến đi chung.",
          actionTip:
            "Dễ dàng đặt mua tại các tiệm decor tối giản hoặc cửa hàng thảo mộc an thần.",
        },
        {
          title: 'Boardgame Hội Bạn "Tâm Sự Đêm Khuya" & Gói Snack Khổng Lồ',
          category: "Sách & Boardgame",
          estimatedPrice: formatPrice(Math.round(budgetNum * 0.5)),
          whyItFits: `Món quà hoàn hảo để kích hoạt những tràng cười sảng khoái và khui ra những bí mật lầy lội trong những buổi ngủ lang qua đêm (sleepover).`,
          presentationIdea:
            "Mang theo trong buổi tụ tập cuối tuần và mở hộp quà ngay giữa bữa tiệc.",
          actionTip:
            "Các bộ bài phiên bản Việt hóa giới trẻ trên Shopee Mall chính hãng.",
        },
        {
          title: "Bình Giữ Nhiệt Thép 316 Khắc Tên Riêng & Voucher Workshop",
          category: "Tiện ích & Thể thao",
          estimatedPrice: formatPrice(Math.round(budgetNum * 0.95)),
          whyItFits: `Độ thực tế cao, đồng hành cùng bạn thân mỗi ngày tại văn phòng hoặc phòng tập, nhắc nhở uống đủ nước và giữ gìn sức khỏe.`,
          presentationIdea:
            "Pha sẵn một bình trà đào mát lạnh vào bên trong trước khi đưa cho bạn thân.",
          actionTip:
            "Chọn dòng bình Lock&Lock hoặc Stanley có dịch vụ khắc tên laser.",
        },
      ],
      consultantAdvice:
        "Với bạn thân, sự tự nhiên và thấu hiểu là chìa khóa. Hãy gửi kèm một tấm thiệp với giọng văn dí dỏm trêu đùa nhưng vẫn ấm áp tình bạn.",
    };
  }

  // Family / Coworker generic
  return {
    recommendations: [
      {
        title: "Hộp Trà Dưỡng Sinh Thảo Mộc Thượng Hạng & Cốc Gốm Nghệ Nhân",
        category: "Sức khỏe & Bình an",
        estimatedPrice: formatPrice(Math.round(budgetNum * 0.9)),
        whyItFits: `Món quà hiếu kính và trang nhã, thể hiện sự quan tâm chu đáo đến sức khỏe và giấc ngủ ngon mỗi tối, phù hợp với dịp ${occ}.`,
        presentationIdea:
          "Tự tay đun ấm nước sôi và mời chén trà nóng đầu tiên khi trao hộp quà.",
        actionTip:
          "Chọn trà hoa cúc hoàng gia, táo đỏ kỷ tử tại các tiệm thảo mộc hữu cơ uy tín.",
      },
      {
        title: "Máy Massage Cổ Vai Gáy Chườm Nóng Công Thái Học",
        category: "Chăm sóc sức khỏe",
        estimatedPrice: formatPrice(Math.round(budgetNum * 1.1)),
        whyItFits: `Vô cùng thiết thực, xoa dịu các cơn đau mỏi xương khớp hay mỏi vai gáy sau một ngày làm việc mệt mỏi.`,
        presentationIdea:
          "Bóc hộp và hướng dẫn người nhận cách bấm nút dùng thử ngay tại chỗ.",
        actionTip:
          "Các dòng máy Philips, Breo hoặc Jeeback bảo hành chính hãng 12 tháng.",
      },
      {
        title: "Sổ Bìa Da Khóa Đồng Doanh Nhân & Bút Ký Khắc Laser Tên",
        category: "Công sở & Phong cách",
        estimatedPrice: formatPrice(Math.round(budgetNum * 0.7)),
        whyItFits: `Lịch thiệp, trang nhã, nâng tầm phong thái làm việc và ghi chép kế hoạch trong công việc hàng ngày.`,
        presentationIdea:
          "Kẹp tấm thiệp chúc mừng thành công và may mắn vào trang bìa đầu tiên.",
        actionTip:
          "Đặt xưởng da thủ công dập tên hoặc khắc laser chữ lồng kim loại.",
      },
    ],
    consultantAdvice: `Hãy chuẩn bị hộp quà thật chỉn chu, thắt nơ trang nhã và trao bằng hai tay cùng lời chúc bình an, sức khỏe.`,
  };
}

function getAffordableGifts(recipientType: string, budget: number): GiftItem[] {
  const targetPrice = budget * 0.8;
  return GIFTS_DATABASE.filter((gift) => gift.price <= budget).sort((a, b) => {
    const aMatchesRecipient = a.relationships.some(
      (relationship) => relationship === recipientType,
    );
    const bMatchesRecipient = b.relationships.some(
      (relationship) => relationship === recipientType,
    );
    return (
      Number(bMatchesRecipient) - Number(aMatchesRecipient) ||
      Math.abs(targetPrice - a.price) - Math.abs(targetPrice - b.price)
    );
  });
}

function generateFallbackGifts(
  recipientType: string,
  budget: number,
  gifts: GiftItem[],
) {
  return {
    recommendations: gifts.slice(0, 3).map((gift) => ({
      title: gift.title,
      category: gift.categoryName,
      estimatedPrice: new Intl.NumberFormat("vi-VN").format(gift.price) + "đ",
      whyItFits:
        gift.relationshipFit[recipientType as RelationshipCategory] ||
        gift.whyItFits,
      presentationIdea: gift.presentationTip,
      actionTip:
        "Kiểm tra giá hiện tại, phí giao hàng và độ uy tín của nơi bán trước khi mua.",
    })),
    consultantAdvice: `Các gợi ý đều có giá không vượt ngân sách ${new Intl.NumberFormat("vi-VN").format(budget)}đ. Hãy xác nhận lại giá bán hiện tại trước khi đặt mua.`,
  };
}

// Endpoint for AI Gift Recommendations
app.post("/api/gemini/suggest", async (req, res) => {
  const {
    recipientType,
    relationshipDetail,
    hobbies,
    budgetVND,
    occasion,
    specialNotes,
  } = req.body;
  const budget = Number(budgetVND);
  if (!Number.isFinite(budget) || budget <= 0) {
    return res
      .status(400)
      .json({ error: "Vui lòng nhập ngân sách hợp lệ lớn hơn 0." });
  }

  const affordableGifts = getAffordableGifts(recipientType, budget);
  if (affordableGifts.length === 0) {
    return res.json({
      error:
        "Danh mục hiện chưa có món quà nào trong mức ngân sách này. Hãy thử tăng ngân sách.",
    });
  }

  // Try calling Gemini model with fallback cascade
  if (ai) {
    const prompt = `Bạn là chuyên gia tư vấn quà tặng tâm lý cao cấp tại Việt Nam.
Hãy chọn tối đa 3 món phù hợp nhất CHỈ từ danh sách sản phẩm bên dưới:
- Đối tượng: ${recipientType} (${relationshipDetail || "Không rõ"})
- Sở thích/Phong cách sống: ${Array.isArray(hobbies) ? hobbies.join(", ") : hobbies || "Đa dạng"}
- Ngân sách tối đa tuyệt đối: ${budget.toLocaleString("vi-VN")} VNĐ
- Dịp tặng: ${occasion || "Kỷ niệm đặc biệt"}
- Chi tiết / Kỷ niệm riêng: ${specialNotes || "Không có"}

Không được tạo sản phẩm mới, thay đổi giá hoặc chọn món vượt ngân sách. Mỗi đề xuất phải chứa đúng giftId từ danh sách.
Danh sách sản phẩm đủ ngân sách:
${JSON.stringify(
  affordableGifts.map(
    ({ id, title, categoryName, price, shortDesc, tags }) => ({
      giftId: id,
      title,
      category: categoryName,
      price,
      description: shortDesc,
      tags,
    }),
  ),
)}

Yêu cầu trả về đúng định dạng JSON có cấu trúc sau:
{
  "recommendations": [
    {
      "giftId": "ID phải lấy từ danh sách",
      "whyItFits": "Lý do tâm lý tại sao người nhận sẽ xúc động (2-3 câu sâu sắc)",
      "presentationIdea": "Cách gói hoặc tạo bất ngờ khi tặng",
      "actionTip": "Lời khuyên kiểm tra nơi mua, không tự bịa shop"
    }
  ],
  "consultantAdvice": "Lời khuyên tâm lý ngắn gọn từ chuyên gia về cách trao quà."
}`;

    const modelsToTry = [
      "gemini-3.8-flash",
      "gemini-3.1-flash-lite",
      "gemini-flash-latest",
    ];
    for (const modelName of modelsToTry) {
      try {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            responseMimeType: "application/json",
          },
        });

        if (response.text) {
          const parsed = cleanJsonOutput(response.text);
          if (parsed && Array.isArray(parsed.recommendations)) {
            const giftsById = new Map(
              affordableGifts.map((gift) => [gift.id, gift]),
            );
            const usedGiftIds = new Set<string>();
            const recommendations = parsed.recommendations
              .flatMap((recommendation: any) => {
                const gift = giftsById.get(recommendation?.giftId);
                if (!gift || usedGiftIds.has(gift.id) || gift.price > budget)
                  return [];
                usedGiftIds.add(gift.id);
                return [
                  {
                    title: gift.title,
                    category: gift.categoryName,
                    estimatedPrice:
                      new Intl.NumberFormat("vi-VN").format(gift.price) + "đ",
                    whyItFits:
                      typeof recommendation.whyItFits === "string"
                        ? recommendation.whyItFits
                        : gift.whyItFits,
                    presentationIdea:
                      typeof recommendation.presentationIdea === "string"
                        ? recommendation.presentationIdea
                        : gift.presentationTip,
                    actionTip:
                      typeof recommendation.actionTip === "string"
                        ? recommendation.actionTip
                        : "Kiểm tra giá hiện tại và độ uy tín của nơi bán trước khi mua.",
                  },
                ];
              })
              .slice(0, 3);

            if (recommendations.length > 0) {
              return res.json({
                recommendations,
                consultantAdvice:
                  typeof parsed.consultantAdvice === "string"
                    ? parsed.consultantAdvice
                    : "",
              });
            }
          }
        }
      } catch (err: any) {
        console.warn(
          `Model ${modelName} unavailable (${err?.message || err}).`,
        );
      }
    }
  }

  // Graceful fallback to guaranteed tailored synthesis
  const fallback = generateFallbackGifts(
    recipientType,
    budget,
    affordableGifts,
  );
  return res.json(fallback);
});

// Endpoint for Personalized Card Message Generation
app.post("/api/gemini/card", async (req, res) => {
  const {
    recipientName,
    recipientType,
    occasion,
    memories,
    giftDetails,
    tone,
  } = req.body;

  if (ai) {
    const prompt = `Bạn là chuyên gia viết lời chúc thiệp mừng đầy cảm xúc, tinh tế và văn phong tự nhiên tại Việt Nam.
Hãy viết đúng 3 phiên bản lời chúc ngắn gọn, cá nhân hóa theo thông tin sau:
- Người nhận: ${recipientName || "Người thương"}
- Mối quan hệ: ${recipientType || "Người yêu"}
- Dịp kỷ niệm / Sự kiện: ${occasion || "Kỷ niệm đặc biệt"}
- Món quà gửi kèm: ${giftDetails || "Món quà tình cảm chân thành"}
- Kỷ niệm hoặc chi tiết đặc biệt cần nhắc đến: ${memories || "Những khoảnh khắc gắn bó bên nhau"}
- Phong cách ưu tiên: ${tone || "Chân thành & Cá nhân hóa"}

YÊU CẦU BẮT BUỘC:
1. Mỗi lời chúc dài 2-3 câu, viết bằng tiếng Việt tự nhiên, ấm áp, tránh sáo rỗng.
2. Nhắc đến món quà và ít nhất một chi tiết/kỷ niệm riêng một cách tự nhiên.
3. Trả về đúng JSON, không thêm nội dung ngoài JSON:
{
  "cards": [
    {
      "style": "Lãng mạn & Ngọt ngào",
      "message": "Nội dung lời chúc ngọt ngào, lồng ghép ý nghĩa của món quà trao tay..."
    },
    {
      "style": "Hài hước & Dí dỏm",
      "message": "Nội dung lời chúc đáng yêu, trêu đùa dí dỏm về món quà và kỷ niệm..."
    },
    {
      "style": "Tinh tế & Sâu lắng",
      "message": "Nội dung lời chúc sâu sắc, tôn vinh chặng đường đã qua và món quà kỷ niệm..."
    }
  ]
}`;

    try {
      const response = await ai.models.generateContent({
        model: "gemini-3.1-flash-lite",
        contents: prompt,
        config: {
          responseMimeType: "application/json",
          maxOutputTokens: 700,
          httpOptions: {
            timeout: 8000,
            retryOptions: { attempts: 1 },
          },
        },
      });

      if (response.text) {
        const parsed = cleanJsonOutput(response.text);
        const cards = Array.isArray(parsed?.cards)
          ? parsed.cards.filter(
              (card: any) =>
                typeof card?.style === "string" &&
                typeof card?.message === "string" &&
                card.message.trim().length > 0,
            )
          : [];
        if (cards.length > 0) {
          return res.json({ cards, source: "ai" });
        }
      }
      console.warn(
        "Card generation returned no usable cards; using the local fallback.",
      );
    } catch (err: any) {
      console.warn(
        `Card generation failed; using the local fallback (${err?.message || err}).`,
      );
    }
  }

  const fallbackCards = generateFallbackCards(
    recipientName,
    recipientType,
    occasion,
    memories,
    giftDetails,
  );
  return res.json({ cards: fallbackCards, source: "fallback" });
});

// Shopee Affiliate CSV imports backed by Supabase.
// SUPABASE_SECRET_KEY is used only on this server and must never be exposed to the browser.
function getSupabaseConfig() {
  const url = process.env.SUPABASE_URL?.trim().replace(/\/+$/, "");
  const key = process.env.SUPABASE_SECRET_KEY?.trim();
  if (!url || !key)
    throw new Error(
      "Chưa cấu hình SUPABASE_URL hoặc SUPABASE_SECRET_KEY trên máy chủ.",
    );
  return { url, key };
}

async function supabaseRequest(endpoint: string, init: RequestInit = {}) {
  const { url, key } = getSupabaseConfig();
  const response = await fetch(`${url}/rest/v1/${endpoint}`, {
    ...init,
    headers: {
      // Supabase sb_secret_* keys are API keys, not JWTs.
      // Send them in the apikey header only; do not use them as Bearer tokens.
      apikey: key,
      "Content-Type": "application/json",
      ...(init.headers || {}),
    },
  });
  const body = await response.text();
  if (!response.ok) {
    console.error("Supabase request failed:", response.status, body);
    throw new Error(
      `Supabase trả về lỗi ${response.status}. Hãy kiểm tra bảng products và quyền truy cập API.`,
    );
  }
  return body ? JSON.parse(body) : null;
}

function toClientProduct(row: any) {
  return {
    id: String(row.id),
    title: row.name,
    price: Number(row.price) || 0,
    originalPrice:
      row.original_price == null ? undefined : Number(row.original_price),
    image: row.image_url || "/images/gift_greeting_card.jpg",
    productUrl: row.product_url,
    affiliateUrl: row.affiliate_url || row.product_url,
    categoryName: row.category || "Quà tặng khác",
    shortDesc: "Sản phẩm được nhập từ danh sách Shopee Affiliate.",
    source: row.source || "shopee",
  };
}

// Shopee's public product-detail endpoint is undocumented and may change or
// reject server requests. Treat it as best-effort only; never let it affect
// product fields or Affiliate URLs. HTML metadata remains the fallback.
function getShopeeProductIds(rawUrl: string): { shopId: string; itemId: string } | null {
  try {
    const parsed = new URL(rawUrl);
    const host = parsed.hostname.toLowerCase();
    if (host !== "shopee.vn" && host !== "www.shopee.vn") return null;
    const pathMatch = parsed.pathname.match(/^\/product\/(\d+)\/(\d+)\/?$/i);
    const seoMatch = parsed.pathname.match(/-i\.(\d+)\.(\d+)(?:\/|$)/i);
    const match = pathMatch || seoMatch;
    if (!match) return null;
    return { shopId: match[1], itemId: match[2] };
  } catch {
    return null;
  }
}

function getShopeeProductUrl(rawUrl: string): string | null {
  const ids = getShopeeProductIds(rawUrl);
  return ids ? `https://shopee.vn/product/${ids.shopId}/${ids.itemId}` : null;
}

const SHOPEE_AFFILIATE_HOSTS = new Set([
  "s.shopee.vn",
  "shopee.vn",
  "www.shopee.vn",
  "shope.ee",
  "s.shopee.com",
  "www.shopee.com",
]);

function isAllowedShopeeAffiliateUrl(rawUrl: string): URL | null {
  try {
    const url = new URL(rawUrl);
    if (url.protocol !== "https:" || !SHOPEE_AFFILIATE_HOSTS.has(url.hostname.toLowerCase())) return null;
    return url;
  } catch {
    return null;
  }
}

// Resolve Shopee short Affiliate links on the server. The original Affiliate
// URL is stored separately and is never replaced by this canonical product URL.
async function resolveShopeeAffiliateProductUrl(rawUrl: string): Promise<string | null> {
  let current = isAllowedShopeeAffiliateUrl(rawUrl);
  if (!current) return null;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 12000);
  try {
    for (let hop = 0; hop < 8; hop++) {
      const directProductUrl = getShopeeProductUrl(current.toString());
      if (directProductUrl) return directProductUrl;

      const response = await fetch(current.toString(), {
        method: "GET",
        redirect: "manual",
        signal: controller.signal,
        headers: {
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
          Accept: "text/html,application/xhtml+xml,application/json;q=0.9,*/*;q=0.8",
          "Accept-Language": "vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7",
        },
      });
      const location = response.headers.get("location");
      if (location && [301, 302, 303, 307, 308].includes(response.status)) {
        const next = isAllowedShopeeAffiliateUrl(new URL(location, current).toString());
        await response.body?.cancel().catch(() => undefined);
        if (!next) {
          console.warn("Shopee Affiliate redirect left the allowed Shopee domains");
          return null;
        }
        current = next;
        continue;
      }

      const responseUrl = isAllowedShopeeAffiliateUrl(response.url || current.toString());
      if (responseUrl) {
        const resolvedFromResponse = getShopeeProductUrl(responseUrl.toString());
        if (resolvedFromResponse) {
          await response.body?.cancel().catch(() => undefined);
          return resolvedFromResponse;
        }
      }
      if (!response.ok) {
        await response.body?.cancel().catch(() => undefined);
        console.warn(`Shopee Affiliate link resolution returned HTTP ${response.status}`);
        return null;
      }

      const html = (await response.text()).slice(0, 1_500_000);
      const canonicalMatch = html.match(/<link\b[^>]*rel=["']canonical["'][^>]*href=["']([^"']+)["']/i)
        || html.match(/<link\b[^>]*href=["']([^"']+)["'][^>]*rel=["']canonical["']/i);
      const candidates = [
        getMetaContent(html, "og:url"),
        canonicalMatch?.[1] ? decodeHtmlAttribute(canonicalMatch[1]) : null,
      ];
      for (const candidate of candidates) {
        if (!candidate) continue;
        const allowed = isAllowedShopeeAffiliateUrl(new URL(candidate, current).toString());
        const productUrl = allowed ? getShopeeProductUrl(allowed.toString()) : null;
        if (productUrl) return productUrl;
      }
      return null;
    }
    console.warn("Shopee Affiliate link exceeded the redirect limit");
    return null;
  } catch (error: any) {
    console.warn("Shopee Affiliate link resolution failed:", error?.name || error?.message || error);
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

function collectShopeeImageValues(
  value: any,
  output: string[],
  depth = 0,
  insideImageField = false,
): void {
  if (!value || depth > 10 || output.length >= 100) return;
  if (typeof value === "string") {
    if (insideImageField) output.push(value);
    return;
  }
  if (Array.isArray(value)) {
    for (const entry of value.slice(0, 30)) {
      collectShopeeImageValues(entry, output, depth + 1, insideImageField);
    }
    return;
  }
  if (typeof value !== "object") return;

  // Walk wrapper objects such as data.item, but only collect strings once
  // they occur beneath a known image-related field.
  for (const [key, nested] of Object.entries(value)) {
    const isImageField = /image/i.test(key) || /^(cover|main_photo)$/i.test(key);
    collectShopeeImageValues(nested, output, depth + 1, insideImageField || isImageField);
    if (output.length >= 100) return;
  }
}

function toShopeeCdnImage(value: string): string | null {
  const candidate = value.trim();
  if (!candidate) return null;
  if (/^https:\/\//i.test(candidate)) {
    return isAllowedShopeeImage(candidate, "https://shopee.vn/");
  }
  if (candidate.startsWith("//")) {
    return isAllowedShopeeImage(`https:${candidate}`, "https://shopee.vn/");
  }
  const relativeFile = candidate.match(/^\/file\/([a-z0-9_-]{8,160})$/i);
  if (relativeFile) return `https://down-vn.img.susercontent.com/file/${relativeFile[1]}`;
  // Image IDs are opaque CDN path segments. Reject slashes, query strings,
  // whitespace and other characters rather than constructing an unsafe URL.
  if (!/^[a-z0-9_-]{8,160}$/i.test(candidate)) return null;
  return `https://down-vn.img.susercontent.com/file/${candidate}`;
}

async function extractShopeeImageFromApi(
  shopId: string,
  itemId: string,
): Promise<string | null> {
  const endpoint = `https://shopee.vn/api/v4/item/get?itemid=${encodeURIComponent(itemId)}&shopid=${encodeURIComponent(shopId)}`;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 9000);
  try {
    const response = await fetch(endpoint, {
      method: "GET",
      redirect: "error",
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Accept: "application/json, text/plain, */*",
        "Accept-Language": "vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7",
        Referer: `https://shopee.vn/product/${shopId}/${itemId}`,
        "X-Requested-With": "XMLHttpRequest",
      },
    });
    if (!response.ok) {
      console.warn(`Shopee item API returned HTTP ${response.status} for ${shopId}/${itemId}`);
      return null;
    }

    const payload: any = await response.json();
    const data = payload?.data;
    if (!data || typeof data !== "object" || payload?.error) {
      console.warn(`Shopee item API returned no product data for ${shopId}/${itemId}; error=${String(payload?.error || payload?.error_msg || "none")}`);
      return null;
    }

    // If the response includes identifiers, require them to match the URL.
    const returnedShopId = data.shopid ?? data.shop_id ?? data.item?.shopid ?? data.item?.shop_id;
    const returnedItemId = data.itemid ?? data.item_id ?? data.item?.itemid ?? data.item?.item_id;
    if ((returnedShopId != null && String(returnedShopId) !== shopId) ||
        (returnedItemId != null && String(returnedItemId) !== itemId)) {
      console.warn(`Shopee item API returned mismatched product identifiers for ${shopId}/${itemId}`);
      return null;
    }

    const values: string[] = [];
    collectShopeeImageValues(data, values);
    for (const value of values) {
      const image = toShopeeCdnImage(value);
      if (image) {
        console.info(`Shopee image found through item API for ${shopId}/${itemId}`);
        return image;
      }
    }
    console.warn(`Shopee item API loaded but contained no valid image for ${shopId}/${itemId}`);
    return null;
  } catch (error: any) {
    const reason = error?.name === "AbortError" ? "timeout after 9000ms" : (error?.message || error?.name || "unknown error");
    console.warn(`Shopee item API lookup failed for ${shopId}/${itemId}: ${reason}`);
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

function decodeHtmlAttribute(value: string): string {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function isAllowedShopeeImage(rawUrl: string, pageUrl: string): string | null {
  try {
    const image = new URL(rawUrl, pageUrl);
    const host = image.hostname.toLowerCase();
    const allowed =
      host === "susercontent.com" ||
      host.endsWith(".susercontent.com") ||
      host === "shopee.vn" ||
      host.endsWith(".shopee.vn");
    if (image.protocol !== "https:" || !allowed) return null;
    return image.toString();
  } catch {
    return null;
  }
}

function getMetaContent(html: string, key: string): string | null {
  const tags = html.match(/<meta\b[^>]*>/gi) || [];
  for (const tag of tags) {
    const attrs: Record<string, string> = {};
    for (const match of tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)) {
      attrs[match[1].toLowerCase()] = decodeHtmlAttribute(match[2] ?? match[3] ?? match[4] ?? "");
    }
    // Check every possible metadata attribute independently; HTML attribute
    // order and the presence of unrelated property/name values must not matter.
    const keys = [attrs.property, attrs.name, attrs.itemprop].filter(Boolean).map((value) => value!.toLowerCase());
    if (keys.includes(key.toLowerCase()) && attrs.content) return attrs.content;
  }
  return null;
}

function extractImageCandidatesFromMarkup(html: string): string[] {
  const candidates: string[] = [];
  // Product images are also embedded in serialized page state. Normalize the
  // escaped URL forms commonly used inside script tags before matching them.
  const normalized = html
    .replace(/\\\//g, "/")
    .replace(/\\u002[fF]/g, "/")
    .replace(/&amp;/g, "&");
  const imagePattern = /https?:[^\s"'<>\\]+(?:susercontent\.com|shopee\.vn)[^\s"'<>\\]*/gi;
  for (const match of normalized.matchAll(imagePattern)) {
    const candidate = decodeHtmlAttribute(match[0]).replace(/[),;]+$/, "");
    if (/susercontent\.com/i.test(candidate) && /\/file\//i.test(candidate)) candidates.push(candidate);
  }
  // Also support protocol-relative CDN URLs.
  for (const match of normalized.matchAll(/(?:https?:)?\/\/[^\s"'<>]+susercontent\.com\/file\/[^\s"'<>]+/gi)) {
    candidates.push(match[0].startsWith("//") ? `https:${match[0]}` : match[0]);
  }
  return [...new Set(candidates)];
}

function extractBalancedJson(text: string, start: number): string | null {
  const opening = text[start];
  if (opening !== "{" && opening !== "[") return null;
  const stack: string[] = [];
  let inString = false;
  let escaped = false;
  for (let index = start; index < text.length; index += 1) {
    const char = text[index];
    if (inString) {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === '"') inString = false;
      continue;
    }
    if (char === '"') {
      inString = true;
      continue;
    }
    if (char === "{" || char === "[") stack.push(char);
    else if (char === "}" || char === "]") {
      const expected = char === "}" ? "{" : "[";
      if (stack.pop() !== expected) return null;
      if (stack.length === 0) return text.slice(start, index + 1);
    }
  }
  return null;
}

function extractEmbeddedJsonPayloads(html: string): any[] {
  const payloads: any[] = [];
  const scripts = html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi);
  for (const match of scripts) {
    const body = (match[1] || "").trim();
    if (!body || body.length > 2_000_000) continue;

    try {
      const parsed = JSON.parse(body);
      if (parsed !== null) payloads.push(parsed);
    } catch { /* Most script tags contain JavaScript wrappers, not raw JSON. */ }

    // Parse object/array literals assigned to SPA state variables without eval.
    let scanned = 0;
    for (let index = 0; index < body.length && scanned < 8; index += 1) {
      if (body[index] !== "{" && body[index] !== "[") continue;
      const snippet = extractBalancedJson(body, index);
      if (!snippet) continue;
      scanned += 1;
      let parsedSuccessfully = false;
      try {
        const parsed = JSON.parse(snippet);
        if (parsed !== null) {
          payloads.push(parsed);
          parsedSuccessfully = true;
        }
      } catch { /* An outer JS object may contain a valid nested JSON object. */ }
      if (parsedSuccessfully) index += snippet.length - 1;
    }

    // Also support JSON.parse("{...}") wrappers used by some app bundles.
    const jsonParseString = body.match(/JSON\.parse\(\s*("(?:\\.|[^"\\])*")\s*\)/);
    if (jsonParseString?.[1]) {
      try {
        const decoded = JSON.parse(jsonParseString[1]);
        const parsed = typeof decoded === "string" ? JSON.parse(decoded) : decoded;
        if (parsed !== null) payloads.push(parsed);
      } catch { /* Ignore malformed serialized state. */ }
    }
  }
  return payloads;
}

function extractShopeeImageFromHtml(html: string, pageUrl: string): string | null {
  if (!html) return null;
  if (/captcha|verify\s+you\s+are\s+human|robot\s+check/i.test(html.slice(0, 150000))) {
    return null;
  }

  const metadataKeys = ["og:image", "og:image:secure_url", "twitter:image", "twitter:image:src", "image"];
  for (const key of metadataKeys) {
    const candidate = getMetaContent(html, key);
    if (candidate) {
      const image = isAllowedShopeeImage(candidate, pageUrl);
      if (image) return image;
    }
  }

  // JSON-LD can contain nested Product/Offer objects, so walk all object values.
  const jsonLdBlocks = html.match(/<script[^>]*type=["']application\/ld\+json["'][^>]*>[\s\S]*?<\/script>/gi) || [];
  for (const block of jsonLdBlocks) {
    const json = block.replace(/^<[\s\S]*?>/, "").replace(/<\/script>$/i, "");
    try {
      const data = JSON.parse(json);
      const candidates: string[] = [];
      const visit = (value: any) => {
        if (!value || typeof value !== "object") return;
        if (typeof value.image === "string") candidates.push(value.image);
        else if (Array.isArray(value.image)) value.image.forEach((item: any) => {
          if (typeof item === "string") candidates.push(item);
          else if (item?.url) candidates.push(String(item.url));
        });
        else if (value.image?.url) candidates.push(String(value.image.url));
        Object.values(value).forEach(visit);
      };
      visit(data);
      for (const candidate of candidates) {
        const image = isAllowedShopeeImage(candidate, pageUrl);
        if (image) return image;
      }
    } catch { /* Ignore malformed JSON-LD. */ }
  }

  // Shopee often embeds image IDs, rather than full URLs, in serialized SPA state.
  // Read only image-related fields and convert valid image IDs to its CDN format.
  for (const payload of extractEmbeddedJsonPayloads(html)) {
    const values: string[] = [];
    collectShopeeImageValues(payload, values);
    for (const value of values) {
      const image = toShopeeCdnImage(value);
      if (image) return image;
    }
  }

  // Last resort: locate public Shopee CDN image URLs embedded in page markup.
  for (const candidate of extractImageCandidatesFromMarkup(html)) {
    const image = isAllowedShopeeImage(candidate, pageUrl);
    if (image) return image;
  }
  return null;
}

/**
 * Try Shopee's JSON item endpoint through ZenRows' residential proxy before
 * paying for a full browser-rendered product page.
 */
async function extractShopeeImageViaZenRowsApi(shopId: string, itemId: string): Promise<string | null> {
  const apiKey = process.env.ZENROWS_API_KEY?.trim();
  if (!apiKey) return null;

  const targetUrl = `https://shopee.vn/api/v4/item/get?itemid=${encodeURIComponent(itemId)}&shopid=${encodeURIComponent(shopId)}`;
  const endpoint = new URL("https://api.zenrows.com/v1/");
  endpoint.searchParams.set("apikey", apiKey);
  endpoint.searchParams.set("url", targetUrl);
  endpoint.searchParams.set("premium_proxy", "true");
  endpoint.searchParams.set("proxy_country", process.env.ZENROWS_PROXY_COUNTRY?.trim() || "vn");
  endpoint.searchParams.set("custom_headers", "true");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 35000);
  try {
    const response = await fetch(endpoint.toString(), {
      method: "GET",
      redirect: "error",
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Accept: "application/json, text/plain, */*",
        "Accept-Language": "vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7",
        Referer: `https://shopee.vn/product/${shopId}/${itemId}`,
        Origin: "https://shopee.vn",
        "X-Requested-With": "XMLHttpRequest",
      },
    });
    if (!response.ok) {
      console.warn(`Shopee API via scraping provider returned HTTP ${response.status} for ${shopId}/${itemId}`);
      await response.body?.cancel().catch(() => undefined);
      return null;
    }

    const raw = (await response.text()).slice(0, 4_000_000).trim();
    let payload: any;
    try {
      payload = JSON.parse(raw);
    } catch {
      console.warn(`Shopee API via scraping provider returned non-JSON content for ${shopId}/${itemId} (length=${raw.length})`);
      return null;
    }

    const data = payload?.data;
    if (!data || typeof data !== "object" || payload?.error) {
      console.warn(`Shopee API via scraping provider returned no product data for ${shopId}/${itemId}`);
      return null;
    }
    const returnedShopId = data.shopid ?? data.shop_id ?? data.item?.shopid ?? data.item?.shop_id;
    const returnedItemId = data.itemid ?? data.item_id ?? data.item?.itemid ?? data.item?.item_id;
    if ((returnedShopId != null && String(returnedShopId) !== shopId) ||
        (returnedItemId != null && String(returnedItemId) !== itemId)) {
      console.warn(`Shopee API via scraping provider returned mismatched product identifiers for ${shopId}/${itemId}`);
      return null;
    }

    const values: string[] = [];
    collectShopeeImageValues(data, values);
    for (const value of values) {
      const image = toShopeeCdnImage(value);
      if (image) {
        console.info(`Shopee image found through proxied item API for ${shopId}/${itemId}`);
        return image;
      }
    }
    console.warn(`Shopee proxied item API returned product data but no valid image for ${shopId}/${itemId}`);
    return null;
  } catch (error: any) {
    const reason = error?.name === "AbortError" ? "timeout after 35000ms" : (error?.message || error?.name || "unknown error");
    console.warn(`Shopee API via scraping provider failed for ${shopId}/${itemId}: ${reason}`);
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Fetch a Shopee product page through ZenRows. It is an optional paid service:
 * configure ZENROWS_API_KEY on the server only. JS rendering + a premium proxy
 * are enabled because Shopee may block ordinary datacenter requests.
 */
async function extractShopeeImageWithZenRows(productUrl: string): Promise<string | null> {
  const apiKey = process.env.ZENROWS_API_KEY?.trim();
  if (!apiKey) {
    console.info("Shopee scraping provider skipped: ZENROWS_API_KEY is not configured");
    return null;
  }

  const endpoint = new URL("https://api.zenrows.com/v1/");
  endpoint.searchParams.set("apikey", apiKey);
  endpoint.searchParams.set("url", productUrl);
  endpoint.searchParams.set("js_render", "true");
  endpoint.searchParams.set("premium_proxy", "true");
  // Ask for a Vietnam exit IP to receive the localized Shopee product page.
  endpoint.searchParams.set("proxy_country", process.env.ZENROWS_PROXY_COUNTRY?.trim() || "vn");
  endpoint.searchParams.set("wait", process.env.ZENROWS_WAIT_MS?.trim() || "2500");

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 55000);
  try {
    const response = await fetch(endpoint.toString(), {
      method: "GET",
      redirect: "error",
      signal: controller.signal,
      headers: {
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7",
      },
    });
    if (!response.ok) {
      console.warn(`Shopee scraping provider returned HTTP ${response.status}`);
      await response.body?.cancel().catch(() => undefined);
      return null;
    }

    const html = (await response.text()).slice(0, 8_000_000);
    const image = extractShopeeImageFromHtml(html, productUrl);
    if (!image) {
      const imageMarkers = (html.match(/image_id|image_url|susercontent|og:image/gi) || []).length;
      const scriptCount = (html.match(/<script\b/gi) || []).length;
      const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.replace(/\s+/g, " ").slice(0, 100) || "(missing)";
      console.warn(`Shopee scraping provider returned HTML without a recognized product image (length=${html.length}, scripts=${scriptCount}, imageMarkers=${imageMarkers}, title=${title})`);
      return null;
    }
    console.info("Shopee product image found through external scraping provider");
    return image;
  } catch (error: any) {
    const reason = error?.name === "AbortError" ? "timeout after 55000ms" : (error?.message || error?.name || "unknown error");
    console.warn(`Shopee scraping provider lookup failed: ${reason}`);
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

async function extractShopeeImage(productUrl: string): Promise<string | null> {
  const canonicalUrl = getShopeeProductUrl(productUrl);
  if (!canonicalUrl) {
    console.warn("Shopee image lookup skipped: unsupported product URL", productUrl);
    return null;
  }

  const ids = getShopeeProductIds(productUrl);
  if (ids) {
    const apiImage = await extractShopeeImageFromApi(ids.shopId, ids.itemId);
    if (apiImage) return apiImage;
    const proxiedApiImage = await extractShopeeImageViaZenRowsApi(ids.shopId, ids.itemId);
    if (proxiedApiImage) return proxiedApiImage;
    console.info(`Shopee item API fallback: trying public HTML metadata for ${ids.shopId}/${ids.itemId}`);
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 15000);
  try {
    const response = await fetch(canonicalUrl, {
      method: "GET",
      redirect: "follow",
      signal: controller.signal,
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
        Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
        "Accept-Language": "vi-VN,vi;q=0.9,en-US;q=0.8,en;q=0.7",
      },
    });

    if (response.ok) {
      const finalUrl = new URL(response.url || canonicalUrl);
      const finalHost = finalUrl.hostname.toLowerCase();
      if (finalHost === "shopee.vn" || finalHost === "www.shopee.vn") {
        const html = (await response.text()).slice(0, 6_000_000);
        const directImage = extractShopeeImageFromHtml(html, finalUrl.toString());
        if (directImage) return directImage;
        console.warn("Shopee page loaded but no public product image metadata was found", canonicalUrl);
      } else {
        console.warn("Shopee image lookup redirected outside Shopee", response.url);
        await response.body?.cancel().catch(() => undefined);
      }
    } else {
      console.warn(`Shopee image lookup returned HTTP ${response.status} for ${canonicalUrl}`);
      await response.body?.cancel().catch(() => undefined);
    }
  } catch (error: any) {
    const reason = error?.name === "AbortError" ? "timeout after 15000ms" : (error?.message || error?.name || "unknown error");
    console.warn(`Shopee product image lookup failed: ${reason}`);
  } finally {
    clearTimeout(timeout);
  }

  // Last fallback: a browser-rendered request via ZenRows, after the native
  // Shopee API and direct HTML methods have failed.
  return await extractShopeeImageWithZenRows(canonicalUrl);
}

app.get("/api/imported-products", async (_req, res) => {
  try {
    const rows = await supabaseRequest(
      "products?select=id,name,price,original_price,image_url,product_url,affiliate_url,category,source&order=created_at.desc",
    );
    return res.json({
      products: Array.isArray(rows) ? rows.map(toClientProduct) : [],
    });
  } catch (error: any) {
    console.error("Could not read imported products:", error);
    return res
      .status(500)
      .json({
        error: error?.message || "Không thể đọc kho sản phẩm từ Supabase.",
      });
  }
});

app.post("/api/imported-products", async (req, res) => {
  const importToken = process.env.PRODUCT_IMPORT_TOKEN;
  if (!importToken)
    return res
      .status(503)
      .json({ error: "Chưa cấu hình PRODUCT_IMPORT_TOKEN trên máy chủ." });
  if (req.header("x-import-token") !== importToken)
    return res.status(401).json({ error: "Mã quản trị không đúng." });
  const products = req.body?.products;
  if (!Array.isArray(products)) {
    return res
      .status(400)
      .json({ error: "Dữ liệu gửi lên phải có dạng { products: [] }." });
  }
  if (products.length > 20) {
    return res
      .status(400)
      .json({ error: "Mỗi lượt xử lý tối đa 20 sản phẩm. Trình nhập CSV sẽ tự chia file thành từng lượt." });
  }

  const cleaned = (await Promise.all(products.map(async (item: any) => {
    const title = String(item?.title || "").trim().slice(0, 300);
    const productUrlInput = String(item?.productUrl || "").trim();
    const affiliateUrlInput = String(item?.affiliateUrl || "").trim();
    const directProductUrl = getShopeeProductUrl(productUrlInput);
    const affiliateProductUrl = affiliateUrlInput
      ? await resolveShopeeAffiliateProductUrl(affiliateUrlInput)
      : null;
    // product_url remains the stable database key; if it is absent, derive it
    // from the Affiliate redirect. Keep affiliate_url byte-for-byte unchanged.
    const productUrl = directProductUrl || affiliateProductUrl;
    const imageLookupUrl = affiliateProductUrl || directProductUrl;
    const affiliateUrl = isAllowedShopeeAffiliateUrl(affiliateUrlInput) ? affiliateUrlInput : "";
    const image = String(item?.image || "").trim();
    const price = Number(item?.price);
    const originalPrice = item?.originalPrice == null || item.originalPrice === ""
      ? null
      : Number(item.originalPrice);
    if (!title || !Number.isFinite(price) || price < 0 || !productUrl) return null;
    return {
      name: title,
      price: Math.round(price),
      original_price: Number.isFinite(originalPrice) && originalPrice >= 0
        ? Math.round(originalPrice)
        : null,
      image_url: /^https?:\/\//i.test(image) ? image : null,
      product_url: productUrl,
      affiliate_url: affiliateUrl || null,
      category: String(item?.categoryName || "Quà tặng khác").slice(0, 120),
      source: "shopee",
      updated_at: new Date().toISOString(),
      imageLookupUrl: imageLookupUrl || productUrl,
    };
  }))).filter(Boolean);

  if (cleaned.length === 0) {
    return res
      .status(400)
      .json({ error: "Không tìm thấy sản phẩm hợp lệ để lưu." });
  }

  try {
    let imageFound = 0;
    let imageNotFound = 0;

    // Load existing rows first so a re-import never clears a saved image or
    // Affiliate URL when the new CSV leaves those optional columns blank.
    const productUrls = cleaned.map((product: any) => product.product_url);
    const existingFilter = encodeURIComponent(`(${productUrls.join(",")})`);
    const existingRows = await supabaseRequest(
      `products?select=id,name,price,original_price,image_url,product_url,affiliate_url,category,source&product_url=in.${existingFilter}`,
    );
    const existingByUrl = new Map<string, any>(
      (Array.isArray(existingRows) ? existingRows : []).map((row: any) => [row.product_url, row] as [string, any]),
    );

    // Keep network usage modest and avoid looking up images already present.
    for (let index = 0; index < cleaned.length; index += 4) {
      const batch = cleaned.slice(index, index + 4);
      await Promise.all(batch.map(async (product: any) => {
        const existing = existingByUrl.get(product.product_url);
        if (!product.image_url && existing?.image_url) {
          product.image_url = existing.image_url;
        }
        if (!product.affiliate_url && existing?.affiliate_url) {
          product.affiliate_url = existing.affiliate_url;
        }
        if (product.original_price == null && existing?.original_price != null) {
          product.original_price = existing.original_price;
        }
        if (!product.image_url) {
          const imageUrl = await extractShopeeImage(product.imageLookupUrl || product.product_url);
          if (imageUrl) {
            product.image_url = imageUrl;
            imageFound += 1;
          } else {
            imageNotFound += 1;
          }
        }
      }));
    }
    // imageLookupUrl is internal-only and is not a Supabase column.
    const rowsToSave = cleaned.map((product: any) => {
      const { imageLookupUrl: _imageLookupUrl, ...row } = product;
      return row;
    });
    const saved = await supabaseRequest("products?on_conflict=product_url", {
      method: "POST",
      headers: { Prefer: "resolution=merge-duplicates,return=representation" },
      body: JSON.stringify(rowsToSave),
    });
    const totalRows = await supabaseRequest("products?select=id");
    return res.json({
      imported: cleaned.length,
      total: Array.isArray(totalRows)
        ? totalRows.length
        : Array.isArray(saved)
          ? saved.length
          : 0,
      skipped: products.length - cleaned.length,
      imageFound,
      imageNotFound,
    });
  } catch (error: any) {
    console.error("Could not save imported products to Supabase:", error);
    return res
      .status(500)
      .json({
        error: error?.message || "Không thể lưu sản phẩm vào Supabase.",
      });
  }
});

async function startServer() {
  const isProduction = process.env.NODE_ENV === "production";

  if (!isProduction) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static(__dirname));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(__dirname, "index.html"));
    });
  }

  app.listen(port, () => {
    console.log(`Server listening on port ${port}`);
  });
}

startServer();
