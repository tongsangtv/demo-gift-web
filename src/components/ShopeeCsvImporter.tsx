import React, { useState } from 'react';
import { parseShopeePrice } from '../utils/priceParser';
import { Download, FileSpreadsheet, Upload, CheckCircle2, AlertCircle } from 'lucide-react';

type ImportedProduct = {
  id: string;
  title: string;
  price: number;
  originalPrice?: number;
  image: string;
  productUrl: string;
  affiliateUrl: string;
  categoryName: string;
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


function inferCategory(raw: string): string {
  const value = raw.toLowerCase();
  if (/hoa|nến|nen|trang sức|vòng|nhẫn|mỹ phẩm|my pham|thời trang/.test(value)) return 'Thời trang & Trang sức';
  if (/sách|sach|boardgame|tranh|handmade|thủ công|thu cong|đồ diy/.test(value)) return 'Nghệ thuật & Handmade';
  if (/du lịch|du lich|vé|ve|workshop|trải nghiệm|hen hò|hẹn hò/.test(value)) return 'Trải nghiệm & Hẹn hò';
  if (/chăm sóc|cham soc|skincare|spa|massage|wellness/.test(value)) return 'Chăm sóc bản thân & Thư giãn';
  if (/tai nghe|loa|điện tử|dien tu|công nghệ|cong nghe|đèn ngủ|den ngu/.test(value)) return 'Công nghệ & Tiện ích';
  if (/trà|tra |cà phê|ca phe|bánh|banh|đồ ăn|do an|snack/.test(value)) return 'Ẩm thực & Cà phê';
  if (/sách|sach|truyện|truyen|game/.test(value)) return 'Sách & Boardgame';
  if (/thể thao|the thao|gym|yoga/.test(value)) return 'Thể thao & Hoạt động';
  return raw || 'Quà tặng khác';
}

function makeTemplate() {
  const csv = [
    'product_name,price,original_price,product_url,affiliate_url,image_url,category',
    'Gấu bông dễ thương,159000,199000,https://shopee.vn/product/123456/789012,https://s.shopee.vn/your-affiliate-link,,Quà sinh nhật',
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
        return {
          id: `shopee-csv-${index}-${btoa(unescape(encodeURIComponent(productUrl || affiliateUrl))).replace(/[^a-z0-9]/gi, '').slice(0, 18)}`,
          title, price,
          originalPrice: originalRaw ? parseShopeePrice(originalRaw) : undefined,
          image: getValue(row, indexes, 'image'),
          productUrl,
          affiliateUrl,
          categoryName: inferCategory(rawCategory || title),
          shortDesc: 'Sản phẩm được nhập từ danh sách Shopee Affiliate.',
        };
      }).filter((item) => item.title && Number.isFinite(item.price) && item.price >= 0 && (/^https?:\/\//i.test(item.productUrl) || /^https?:\/\//i.test(item.affiliateUrl)));
      if (!products.length) throw new Error('Không tìm thấy dòng hợp lệ. Kiểm tra giá và link product_url/affiliate_url trong CSV.');
      if (!adminToken.trim()) throw new Error('Nhập mã quản trị PRODUCT_IMPORT_TOKEN trước khi tải CSV.');
      let imported = 0;
      let skipped = 0;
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
        imageFound += Number(result.imageFound || 0);
        imageNotFound += Number(result.imageNotFound || 0);
        imageSkipped += Number(result.imageSkipped || 0);
        imageLookupAttempted += Number(result.imageLookupAttempted || 0);
        total = Number(result.total || total);
        setMessage(`Đang xử lý ${Math.min(offset + chunk.length, products.length)}/${products.length} sản phẩm…`);
      }
      setMessage(`Hoàn tất: ${imported} sản phẩm đã nhập/cập nhật. Ảnh đã có nên bỏ qua tìm kiếm: ${imageSkipped}; số lượt tìm ảnh mới: ${imageLookupAttempted}; lấy được ảnh: ${imageFound}; chưa lấy được: ${imageNotFound}. Tổng kho: ${total}. Dòng không hợp lệ: ${skipped}.`);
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
      {message && <div className={`flex items-start gap-2 text-sm ${error ? 'text-rose-700' : 'text-emerald-700'}`}>{error ? <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" /> : <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />}<span>{message}</span></div>}
      <p className="text-[11px] text-stone-400">Nhập mã quản trị trước khi tải lên. Cột bắt buộc: product_name, price và một trong hai cột product_url/affiliate_url. Có thể chỉ cung cấp affiliate_url; hệ thống sẽ thử phân giải link để tìm sản phẩm. Giữ nguyên affiliate_url để dùng cho nút mua hàng; image_url có thể để trống để máy chủ thử lấy ảnh. Giá dạng 10,0k hoặc 1,5tr được tự đổi thành VND; nếu là khoảng giá, hệ thống lấy mức đầu tiên. Hỗ trợ thêm original_price và category.</p>
    </section>
  );
};
