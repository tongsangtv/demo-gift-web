type SupabaseErrorPayload = {
  code?: string;
  message?: string;
  details?: string;
  hint?: string;
};

export function parseSupabaseErrorBody(body: string): SupabaseErrorPayload {
  try {
    const parsed = JSON.parse(body);
    return {
      code: typeof parsed?.code === 'string' ? parsed.code : undefined,
      message: typeof parsed?.message === 'string' ? parsed.message : undefined,
      details: typeof parsed?.details === 'string' ? parsed.details : undefined,
      hint: typeof parsed?.hint === 'string' ? parsed.hint : undefined,
    };
  } catch {
    return { message: body.trim().slice(0, 1500) || 'Không có nội dung lỗi từ Supabase.' };
  }
}

export function explainSupabaseImportError(
  status: number,
  error: SupabaseErrorPayload,
): string {
  const code = error.code || 'unknown';
  const message = error.message || 'Supabase từ chối yêu cầu.';
  const detail = error.details ? ` Chi tiết: ${error.details}` : '';

  if (code === 'PGRST204' || /schema cache|column .* does not exist|could not find the .* column/i.test(message)) {
    return `Bảng products đang thiếu cột hoặc Supabase chưa cập nhật schema cache. Hãy chạy docs/supabase-import-fix.sql trong Supabase SQL Editor rồi thử lại. (Supabase ${status}, mã ${code}) ${message}${detail}`;
  }
  if (code === '42P10' || /no unique or exclusion constraint matching/i.test(message)) {
    return `Bảng products chưa có unique index cho product_url. Hãy chạy docs/supabase-import-fix.sql trong Supabase SQL Editor rồi thử lại. (Supabase ${status}, mã ${code}) ${message}${detail}`;
  }
  if (code === '21000' || /cannot affect row a second time/i.test(message)) {
    return `CSV có nhiều dòng cùng product_url trong một lượt nhập. Source mới sẽ tự gộp các dòng trùng trước khi lưu. (Supabase ${status}, mã ${code}) ${message}${detail}`;
  }
  return `Supabase từ chối lưu dữ liệu (HTTP ${status}, mã ${code}): ${message}${detail}${error.hint ? ` Gợi ý: ${error.hint}` : ''}`;
}
