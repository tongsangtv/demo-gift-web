import React, { useState } from 'react';
import { parseShopeePrice } from '../utils/priceParser';
import { inferGiftCategoryName } from '../utils/productMetadata';
import { Download, FileSpreadsheet, Upload, CheckCircle2, AlertCircle, Sparkles } from 'lucide-react';

type ImportedProduct = {
  id: string;
  title: string;
  price: number;
  originalPrice?: number;
  image: string;
  productUrl: string;
  affiliateUrl: string;
  categoryName: string;
  description?: string;
  shortDesc: string;
};

const HEADER_ALIASES: Record<string, string[]> = {
  title: ['title', 'product_name', 'product name', 'name', 'ten_san_pham', 'tên sản phẩm', 'ten san pham', 'tên sản phẩm'],
  price: ['price', 'product_price', 'sale_price', 'price_vnd', 'giá', 'gia', 'giá bán', 'gia ban'],
  originalPrice: ['original_price', 'original price', 'list_price', 'giá gốc', 'gia goc'],
  image: ['image', 'image_url', 'image url', 'product_image', 'ảnh', 'hình ảnh', 'link ảnh', 'link anh'],
  productUrl: ['product_url', 'product link', 'product_link', 'link sản phẩm', 'link san pham', 'đường dẫn sản phẩm', 'product url'],
  affiliateUrl: ['affiliate_url', 'affiliate_link', 'promotion_link', 'link ưu đãi', 'link uu dai', 'link affiliate', 'affiliate link'],
  categoryName: ['category', 'category_name', 'danh mục', 'danh muc', 'ngành hàng'],
  description: ['description', 'product_description', 'product description', 'mô tả', 'mo ta', 'mô tả sản phẩm', 'mo ta san pham'],
};

function parseCsv(text: string): string[][] {
  // Shopee/Excel exports may use comma, semicolon, or tab separators.
  const firstLine = text.split(/\r?\n/, 1)[0] || '';
  const delimiter = [',', ';', '\t'].sort((a, b) => firstLine.split(b).length - firstLine.split(a).length)[0];
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') {
      if (quoted && text[i + 1] === '"') { cell += '"'; i++; }
      else quoted = !quoted;
    } else if (char === delimiter && !quoted) {
      row.push(cell.trim()); cell = '';
    } else if ((char === '\n' || char === '\r') && !quoted) {
      if (char === '\r' && text[i + 1] === '\n') i++;
      row.push(cell.trim());
      if (row.some((v) => v !== '')) rows.push(row);
      row = []; cell = '';
    } else cell += char;
  }
  row.push(cell.trim());
  if (row.some((v) => v !== '')) rows.push(row);
  return rows;
}

function normalizeHeader(value: string) {
  return value.replace(/^\uFEFF/, '').trim().toLowerCase().replace(/\s+/g, ' ');
}

function getValue(row: string[], indexes: Record<string, number>, key: string) {
  const index = indexes[key];
  return index === undefined ? '' : (row[index] || '').trim();
}


function makeTemplate() {
  const csv = [
    'product_name,price,original_price,product_url,affiliate_url,image_url,category,description',
  ].join('\n');
  const blob = new Blob(['\uFEFF' + csv], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url; anchor.download = 'tam-y-shopee-template.csv'; anchor.click();
  URL.revokeObjectURL(url);
}

export const ShopeeCsvImporter: React.FC<{ onImported: () => void }> = ({ onImported }) => {
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState(false);
  const [adminToken, setAdminToken] = useState('');

  const generateMissingAI = async (token: string, progressLabel = 'Gemini đang phân tích kho sản phẩm') => {
    let generated = 0;
    let remaining = Number.POSITIVE_INFINITY;
    let previousRemaining = Number.POSITIVE_INFINITY;

    while (true) {
      let response: Response | null = null;
      let result: any = {};
      let serviceRetry = 0;

      // A 503 is an upstream capacity problem, so wait between whole-batch
      // attempts instead of immediately hammering the same overloaded models.
      while (true) {
        response = await fetch('/api/gemini/enrich-missing-products', {
          method: 'POST',
          headers: { 'x-import-token': token },
        });
        result = await response.json();
        if (response.ok || !(response.status === 503 || result.retryable)) break;

        if (serviceRetry >= 3) {
          throw new Error(result.error || 'Gemini vẫn quá tải sau 3 lần tự thử lại. Sản phẩm đã xử lý vẫn được lưu; bạn có thể chạy lại sau.');
        }

        const serverDelay = Math.max(30, Number(result.retryAfterSeconds || response.headers.get('Retry-After') || 30));
        const waitSeconds = Math.min(180, Math.max(serverDelay, [30, 60, 120][serviceRetry]));
        serviceRetry += 1;
        for (let secondsLeft = waitSeconds; secondsLeft > 0; secondsLeft -= 1) {
          if (secondsLeft === waitSeconds || secondsLeft % 10 === 0 || secondsLeft <= 5) {
            setMessage(`${progressLabel}: Gemini đang quá tải. Tự thử lại lần ${serviceRetry}/3 sau ${secondsLeft} giây…`);
          }
          await new Promise((resolve) => setTimeout(resolve, 1000));
        }
      }

      if (!response?.ok) {
        throw new Error(result.error || 'Gemini không thể tạo nội dung sản phẩm.');
      }
      generated += Number(result.generated || 0);
      remaining = Number(result.remaining || 0);
      setMessage(`${progressLabel}: đã tạo ${generated} sản phẩm; còn ${remaining} sản phẩm cần xử lý…`);
      if (result.done || Number(result.generated || 0) === 0 || remaining >= previousRemaining) break;
      previousRemaining = remaining;
    }
    return { generated, remaining: Number.isFinite(remaining) ? remaining : 0 };
  };

  const handleGenerateAIForCatalog = async () => {
    if (!adminToken.trim()) {
      setError(true);
      setMessage('Nhập mã quản trị PRODUCT_IMPORT_TOKEN trước khi chạy Gemini.');
      return;
    }
    setBusy(true); setMessage(''); setError(false);
    try {
      const result = await generateMissingAI(adminToken.trim());
      setMessage(`Gemini đã tạo nội dung riêng cho ${result.generated} sản phẩm. ${result.remaining ? `Còn ${result.remaining} sản phẩm chưa được phân tích; kiểm tra GEMINI_API_KEY và thử lại.` : 'Toàn bộ kho đã có nội dung AI.'}`);
      setError(result.remaining > 0);
      onImported();
    } catch (err: any) {
      setError(true);
      setMessage(err?.message || 'Không thể tạo nội dung bằng Gemini.');
    } finally {
      setBusy(false);
    }
  };

  const importFile = async (file?: File) => {
    if (!file) return;
    setBusy(true); setMessage(''); setError(false);
    try {
      const text = await file.text();
      const rows = parseCsv(text);
      if (rows.length < 2) throw new Error('CSV không có dữ liệu sản phẩm.');
      const headers = rows[0].map(normalizeHeader);
      const indexes: Record<string, number> = {};
      Object.entries(HEADER_ALIASES).forEach(([key, aliases]) => {
        const index = headers.findIndex((header) => aliases.map(normalizeHeader).includes(header));
        if (index >= 0) indexes[key] = index;
      });
      if (indexes.title === undefined || indexes.price === undefined || (indexes.productUrl === undefined && indexes.affiliateUrl === undefined)) {
        throw new Error('Thiếu cột bắt buộc: product_name, price và ít nhất một trong hai cột product_url/affiliate_url. Hãy tải file mẫu để xem định dạng.');
      }
      const products: ImportedProduct[] = rows.slice(1).map((row, index) => {
        const title = getValue(row, indexes, 'title');
        const price = parseShopeePrice(getValue(row, indexes, 'price'));
        const productUrl = getValue(row, indexes, 'productUrl');
        const affiliateUrl = getValue(row, indexes, 'affiliateUrl');
        const originalRaw = getValue(row, indexes, 'originalPrice');
        const rawCategory = getValue(row, indexes, 'categoryName');
        const description = getValue(row, indexes, 'description');
        return {
          id: `shopee-csv-${index}-${btoa(unescape(encodeURIComponent(productUrl || affiliateUrl))).replace(/[^a-z0-9]/gi, '').slice(0, 18)}`,
          title, price,
          originalPrice: originalRaw ? parseShopeePrice(originalRaw) : undefined,
          image: getValue(row, indexes, 'image'),
          productUrl,
          affiliateUrl,
          categoryName: inferGiftCategoryName(title, rawCategory),
          description,
          shortDesc: 'Sản phẩm được nhập từ danh sách Shopee Affiliate.',
        };
      }).filter((item) => item.title && Number.isFinite(item.price) && item.price >= 0 && (/^https?:\/\//i.test(item.productUrl) || /^https?:\/\//i.test(item.affiliateUrl)));
      if (!products.length) throw new Error('Không tìm thấy dòng hợp lệ. Kiểm tra giá và link product_url/affiliate_url trong CSV.');
      if (!adminToken.trim()) throw new Error('Nhập mã quản trị PRODUCT_IMPORT_TOKEN trước khi tải CSV.');
      let imported = 0;
      let skipped = 0;
      let duplicatesRemoved = 0;
      let imageFound = 0;
      let imageNotFound = 0;
      let imageSkipped = 0;
      let imageLookupAttempted = 0;
      let total = 0;
      // Send small sequential chunks so a large CSV does not exceed Render's
      // request time limit. Re-imports are safe because product_url is unique.
      for (let offset = 0; offset < products.length; offset += 20) {
        const chunk = products.slice(offset, offset + 20);
        const response = await fetch('/api/imported-products', {
          method: 'POST', headers: { 'Content-Type': 'application/json', 'x-import-token': adminToken.trim() },
          body: JSON.stringify({ products: chunk }),
        });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || `Không thể lưu lượt ${Math.floor(offset / 20) + 1}.`);
        imported += Number(result.imported || 0);
        skipped += Number(result.skipped || 0);
        duplicatesRemoved += Number(result.duplicatesRemoved || 0);
        imageFound += Number(result.imageFound || 0);
        imageNotFound += Number(result.imageNotFound || 0);
        imageSkipped += Number(result.imageSkipped || 0);
        imageLookupAttempted += Number(result.imageLookupAttempted || 0);
        total = Number(result.total || total);
        setMessage(`Đang xử lý ${Math.min(offset + chunk.length, products.length)}/${products.length} sản phẩm…`);
      }
      let aiGeneratedFromBackfill = 0;
      let aiPending = 0;
      let aiErrorMessage = '';
      try {
        const aiResult = await generateMissingAI(adminToken.trim(), 'Gemini đang tạo nội dung riêng cho từng sản phẩm');
        aiGeneratedFromBackfill = aiResult.generated;
        aiPending = aiResult.remaining;
      } catch (aiError: any) {
        aiErrorMessage = aiError?.message || 'Gemini chưa tạo được nội dung.';
      }
      setMessage(`Hoàn tất: ${imported} sản phẩm đã nhập/cập nhật. Gemini tạo nội dung riêng cho ${aiGeneratedFromBackfill} sản phẩm${aiPending ? `; còn ${aiPending} sản phẩm chưa có nội dung AI` : ''}${aiErrorMessage ? `. Lỗi Gemini: ${aiErrorMessage}` : ''}. Ảnh đã có nên bỏ qua: ${imageSkipped}; lượt tìm ảnh mới: ${imageLookupAttempted}; ảnh lấy được: ${imageFound}; chưa lấy được: ${imageNotFound}. Tổng kho: ${total}. Dòng không hợp lệ: ${skipped}. Dòng trùng URL đã gộp: ${duplicatesRemoved}.`);
      setError(Boolean(aiErrorMessage || aiPending));
      onImported();
    } catch (err: any) {
      setError(true); setMessage(err?.message || 'Có lỗi khi đọc CSV. Nếu đã xử lý một phần, các lượt trước vẫn được lưu; bạn có thể nhập lại toàn bộ file.');
    } finally { setBusy(false); }
  };

  return (
    <section className="bg-white border border-stone-200 rounded-2xl p-5 sm:p-6 shadow-2xs space-y-3">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div>
          <div className="flex items-center gap-2 text-stone-900 font-semibold"><FileSpreadsheet className="w-5 h-5 text-emerald-700" /> Nhập sản phẩm Shopee bằng CSV</div>
          <p className="text-xs sm:text-sm text-stone-500 mt-1">Tải file CSV sản phẩm từ nguồn Affiliate được phép, hệ thống sẽ tự đọc, phân loại và cập nhật kho quà tặng.</p>
        </div>
        <button type="button" onClick={makeTemplate} className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-700 border border-stone-300 rounded-lg px-3 py-2 hover:bg-stone-50"><Download className="w-3.5 h-3.5" /> Tải CSV mẫu</button>
      </div>
      <input type="password" value={adminToken} onChange={(event) => setAdminToken(event.target.value)} placeholder="Mã quản trị nhập sản phẩm" autoComplete="current-password" className="w-full border border-stone-300 rounded-lg px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-stone-300" />
      <label className={`flex items-center justify-center gap-2 border border-dashed rounded-xl px-4 py-5 cursor-pointer transition-colors ${busy ? 'opacity-50 pointer-events-none' : 'border-stone-300 hover:bg-stone-50'}`}>
        <Upload className="w-5 h-5 text-stone-500" />
        <span className="text-sm font-medium text-stone-700">{busy ? 'Đang nhập dữ liệu…' : 'Chọn file CSV để nhập sản phẩm'}</span>
        <input type="file" accept=".csv,text/csv" className="sr-only" disabled={busy} onChange={(event) => { importFile(event.target.files?.[0]); event.currentTarget.value = ''; }} />
      </label>
      <button
        type="button"
        onClick={handleGenerateAIForCatalog}
        disabled={busy || !adminToken.trim()}
        className="w-full inline-flex items-center justify-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-4 py-2.5 text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Sparkles className="h-4 w-4" />
        {busy ? 'Đang xử lý…' : 'Dùng Gemini tạo nội dung cho sản phẩm chưa được phân tích'}
      </button>
      {message && <div className={`flex items-start gap-2 text-sm ${error ? 'text-rose-700' : 'text-emerald-700'}`}>{error ? <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" /> : <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />}<span>{message}</span></div>}
      <p className="text-[11px] text-stone-400">Nhập mã quản trị PRODUCT_IMPORT_TOKEN trước khi tải CSV hoặc chạy Gemini. Cần cấu hình GEMINI_API_KEY trên Render và chạy thêm lệnh SQL tạo cột ai_metadata (hướng dẫn trong docs/supabase-setup.sql). Gemini sẽ tạo mô tả, lý do phù hợp, mẹo tặng, lưu ý mua hàng, tính cách và mối quan hệ riêng cho từng sản phẩm. Khi Gemini trả về 503, hệ thống tự chờ và thử lại tối đa 3 lần theo nhịp 30–60–120 giây; dữ liệu đã xử lý không bị mất. Cột CSV bắt buộc: product_name, price và product_url/affiliate_url; image_url, original_price, category và description/product_description là tùy chọn. Mô tả nguồn giúp Gemini phân tích chính xác hơn.</p>
    </section>
  );
};
