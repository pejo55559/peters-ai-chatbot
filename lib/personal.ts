export const EXPENSE_CATEGORIES = [
  'Housing',
  'Utilities',
  'Groceries',
  'Transport',
  'Dining out',
  'Health',
  'Entertainment',
  'Shopping',
  'Subscriptions',
  'Other',
] as const;

export const INCOME_CATEGORIES = [
  'Salary',
  'Investments',
  'Refunds',
  'Other',
] as const;

export const GROCERY_CATEGORIES = [
  'Produce',
  'Meat & Seafood',
  'Dairy & Eggs',
  'Bakery',
  'Pantry',
  'Frozen',
  'Drinks',
  'Household',
  'Other',
] as const;

const currencyFormatter = new Intl.NumberFormat('en-AU', {
  style: 'currency',
  currency: 'AUD',
});

export function formatCents(amountInCents: number) {
  return currencyFormatter.format(amountInCents / 100);
}

export function isSameMonth(date: Date, reference: Date) {
  return (
    date.getFullYear() === reference.getFullYear() &&
    date.getMonth() === reference.getMonth()
  );
}

/** Monday 00:00 local time of the week containing `date`. */
export function startOfWeek(date: Date) {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const day = start.getDay();
  start.setDate(start.getDate() - ((day + 6) % 7));
  return start;
}

const AUTO_CATEGORY_RULES: Array<{ pattern: RegExp; category: string }> = [
  { pattern: /woolworths|coles|aldi|iga\b|foodworks|harris farm/i, category: 'Groceries' },
  { pattern: /uber\s?\*?\s?eats|menulog|doordash|deliveroo|mcdonald|kfc|hungry jack|domino|cafe|coffee|restaurant|thai|sushi/i, category: 'Dining out' },
  { pattern: /uber(?!\s?\*?\s?eats)|didi|taxi|opal|myki|translink|shell|bp\b|caltex|ampol|7-eleven|linkt|e-?toll/i, category: 'Transport' },
  { pattern: /netflix|spotify|youtube|disney|binge|stan\b|apple\.com|prime|patreon|openai|anthropic/i, category: 'Subscriptions' },
  { pattern: /chemist|pharmacy|medicare|medical|dental|physio|optometr|hospital|priceline/i, category: 'Health' },
  { pattern: /agl\b|origin energy|energyaustralia|telstra|optus|vodafone|belong|aussie broadband|water corp|council rates/i, category: 'Utilities' },
  { pattern: /rent|real estate|mortgage|home loan/i, category: 'Housing' },
  { pattern: /kmart|target|big w|amazon|ebay|jb hi-?fi|bunnings|ikea|myer|david jones/i, category: 'Shopping' },
  { pattern: /cinema|hoyts|event\b|ticketek|ticketmaster|steam|playstation|xbox/i, category: 'Entertainment' },
];

/** Best-effort category for an imported bank transaction description. */
export function categoriseTransaction(description: string, amountInCents: number) {
  if (amountInCents > 0) {
    if (/salary|payroll|pay\b|wages|heidi/i.test(description)) return 'Salary';
    if (/dividend|interest|distribution/i.test(description)) return 'Investments';
    if (/refund|reversal|cashback/i.test(description)) return 'Refunds';
    return 'Other';
  }
  for (const rule of AUTO_CATEGORY_RULES) {
    if (rule.pattern.test(description)) return rule.category;
  }
  return 'Other';
}
