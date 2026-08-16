import { categoriseTransaction } from './personal';

export type ParsedBankRow = {
  occurredAt: string; // yyyy-mm-dd
  description: string;
  amountInCents: number; // always positive
  type: 'income' | 'expense';
  category: string;
};

const DATE_PATTERN = /^(\d{1,2})\/(\d{1,2})\/(\d{4})$/;
const AMOUNT_PATTERN = /^[+-]?\$?[\d,]+\.\d{2}$/;

function parseCsvLine(line: string) {
  const fields: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const char = line[i];
    if (inQuotes) {
      if (char === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (char === '"') {
        inQuotes = false;
      } else {
        current += char;
      }
    } else if (char === '"') {
      inQuotes = true;
    } else if (char === ',') {
      fields.push(current);
      current = '';
    } else {
      current += char;
    }
  }
  fields.push(current);
  return fields.map((field) => field.trim());
}

/**
 * Parses ANZ and Commonwealth Bank (NetBank) CSV exports.
 *
 * Both banks export rows shaped like `dd/mm/yyyy, signed amount, description`
 * (CommBank adds a trailing running-balance column; some exports include a
 * header row). Columns are detected per row rather than assumed by position.
 */
export function parseBankExport(csv: string): ParsedBankRow[] {
  const rows: ParsedBankRow[] = [];

  for (const line of csv.split(/\r?\n/)) {
    if (!line.trim()) continue;

    const fields = parseCsvLine(line);
    const dateIndex = fields.findIndex((field) => DATE_PATTERN.test(field));
    if (dateIndex === -1) continue; // header or malformed row

    const amountCandidates = fields
      .map((field, index) => ({ field, index }))
      .filter(
        ({ field, index }) => index !== dateIndex && AMOUNT_PATTERN.test(field),
      );
    if (amountCandidates.length === 0) continue;

    // CommBank rows carry [amount, ..., balance]; the transaction amount
    // comes before the running balance, so take the first numeric field.
    const amountIndex = amountCandidates[0].index;
    const balanceIndexes = new Set(
      amountCandidates.slice(1).map(({ index }) => index),
    );

    const description = fields
      .filter(
        (field, index) =>
          index !== dateIndex &&
          index !== amountIndex &&
          !balanceIndexes.has(index) &&
          field !== '',
      )
      .join(' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (!description) continue;

    const dateMatch = fields[dateIndex].match(DATE_PATTERN);
    if (!dateMatch) continue;
    const [, day, month, year] = dateMatch;
    const occurredAt = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;

    const signedAmount = Number.parseFloat(
      fields[amountIndex].replace(/[$,]/g, ''),
    );
    if (!Number.isFinite(signedAmount) || signedAmount === 0) continue;

    const signedCents = Math.round(signedAmount * 100);
    rows.push({
      occurredAt,
      description,
      amountInCents: Math.abs(signedCents),
      type: signedCents > 0 ? 'income' : 'expense',
      category: categoriseTransaction(description, signedCents),
    });
  }

  return rows;
}
