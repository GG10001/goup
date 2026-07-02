export const EXPENSE_ITEMS = [
  "海底撈",
  "山姆",
  "奶茶咖啡",
  "交通",
  "酒店住宿",
  "購物",
  "自訂",
] as const;

export function filterAmountInput(text: string) {
  const cleaned = text.replace(/[^0-9.]/g, "");
  const parts = cleaned.split(".");
  if (parts.length <= 1) return cleaned;
  return `${parts[0]}.${parts.slice(1).join("")}`;
}
