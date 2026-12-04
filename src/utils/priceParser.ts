/**
 * Parse VND prices from Shopee Affiliate CSV exports.
 *
 * Examples:
 * - "10,0k"   -> 10000
 * - "100k+"   -> 100000
 * - "1,5tr"   -> 1500000
 * - "1.500đ"  -> 1500
 * - "159000"  -> 159000
 *
 * For a price range, the first (starting/minimum) amount is used, which is
 * consistent with Shopee product-list exports that show a "from" price.
 */
export function parseShopeePrice(value: string): number {
  const normalized = String(value ?? '')
    .trim()
    .toLowerCase()
    .replace(/vnd/g, '')
    .replace(/[₫đ]/g, '')
    .replace(/\s+/g, '')
    .replace(/\+/g, '');

  if (!normalized) return Number.NaN;

  // Shopee exports may abbreviate prices with k/nghìn or tr/triệu.
  // Select the first match so "10,0k - 80,0k" becomes the starting price 10,000đ.
  const unitMatch = normalized.match(
    /(\d[\d.,]*)(nghìn|ngàn|thousand|triệu|million|tr|k|m)(?![a-z])/i,
  );

  if (unitMatch) {
    let amountText = unitMatch[1];

    // Vietnamese decimals usually use a comma (10,5k); when both separators
    // appear, treat the last separator as decimal and the other as grouping.
    if (amountText.includes(',') && amountText.includes('.')) {
      if (amountText.lastIndexOf(',') > amountText.lastIndexOf('.')) {
        amountText = amountText.replace(/\./g, '').replace(',', '.');
      } else {
        amountText = amountText.replace(/,/g, '');
      }
    } else if (amountText.includes(',')) {
      amountText = amountText.replace(',', '.');
    }

    const amount = Number(amountText);
    const unit = unitMatch[2].toLowerCase();
    const multiplier = ['tr', 'triệu', 'million', 'm'].includes(unit)
      ? 1_000_000
      : 1_000;
    const result = amount * multiplier;
    return Number.isFinite(result) && result >= 0 && result <= Number.MAX_SAFE_INTEGER
      ? Math.round(result)
      : Number.NaN;
  }

  // Full VND values may contain grouping punctuation, for example "1.500.000đ".
  // If the cell is a range, only use the first number instead of concatenating both.
  const firstNumber = normalized.match(/\d[\d.,]*/)?.[0];
  if (!firstNumber) return Number.NaN;
  const digits = firstNumber.replace(/\D/g, '');
  const parsed = Number(digits);
  return Number.isSafeInteger(parsed) ? parsed : Number.NaN;
}
