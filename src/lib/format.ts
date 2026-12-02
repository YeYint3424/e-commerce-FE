const currency = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const date = new Intl.DateTimeFormat("en-US", { year: "numeric", month: "short", day: "numeric" });

export function formatCurrency(amount: number | string | null | undefined) {
  return currency.format(Number(amount) || 0);
}

export function formatDate(value: string | Date | null | undefined) {
  if (!value) return "";
  return date.format(new Date(value));
}

export function timeAgo(value: string) {
  const minutes = Math.floor((Date.now() - new Date(value).getTime()) / 60000);
  if (minutes < 1) return "just now";
  if (minutes < 60) return `${minutes}m ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;
  return formatDate(value);
}

export function hasDiscount(p: { price: number; discountPrice?: number | null }) {
  return p.discountPrice !== undefined && p.discountPrice !== null && Number(p.discountPrice) < Number(p.price);
}
