export interface ParsedTelegramExpense {
  amount: number;
  description: string;
}

const MAX_AMOUNT = 1e11;
const EXPENSE_LINE =
  /^\s*(?:(?:spent|paid)\s+)?(?:[$₹€£¥]\s*)?((?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d{1,4})?)\s+(?:(?:on|for)\s+)?(.+?)\s*$/i;

export const parseTelegramExpenseText = (text: string): ParsedTelegramExpense | null => {
  for (const line of text.split(/\r?\n/)) {
    const match = EXPENSE_LINE.exec(line);
    if (!match?.[1] || !match[2]) {
      continue;
    }
    const amount = Number(match[1].replace(/,/g, ''));
    const description = match[2].replace(/^[\s:,-]+|[\s.,!?;:]+$/g, '').trim();
    if (Number.isFinite(amount) && amount > 0 && amount <= MAX_AMOUNT && description.length > 0 && description.length <= 100) {
      return {amount, description};
    }
  }
  return null;
};
