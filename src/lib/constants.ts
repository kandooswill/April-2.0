/* ═══════════════════════════════════════════════════
   April.ink — Shared Constants
   ═══════════════════════════════════════════════════ */

export const LOW_STOCK_THRESHOLD = 10;
export const GST_RATE = 0.18;
export const SGST_RATE = GST_RATE / 2;
export const CGST_RATE = GST_RATE / 2;
export const CURRENCY_LOCALE = "en-IN";
export const CURRENCY_SYMBOL = "₹";

export const formatCurrency = (amount: number, options?: { minimumFractionDigits?: number; maximumFractionDigits?: number }) => {
  return `${CURRENCY_SYMBOL}${amount.toLocaleString(CURRENCY_LOCALE, {
    minimumFractionDigits: options?.minimumFractionDigits ?? 0,
    maximumFractionDigits: options?.maximumFractionDigits ?? 2,
  })}`;
};

export const formatDate = (dateStr: string, options?: Intl.DateTimeFormatOptions) => {
  return new Date(dateStr).toLocaleDateString(CURRENCY_LOCALE, {
    day: "numeric",
    month: "short",
    year: "numeric",
    ...options,
  });
};

export const formatDateLong = (dateStr: string) => {
  return new Date(dateStr).toLocaleDateString(CURRENCY_LOCALE, {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
};

export const formatRelativeDate = (dateStr: string) => {
  const date = new Date(dateStr);
  const now = new Date();
  const diffMs = now.getTime() - date.getTime();
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24));

  if (diffDays === 0) return "Today";
  if (diffDays === 1) return "Yesterday";
  if (diffDays < 7) return `${diffDays} days ago`;
  if (diffDays < 30) return `${Math.floor(diffDays / 7)} weeks ago`;
  return formatDate(dateStr);
};
