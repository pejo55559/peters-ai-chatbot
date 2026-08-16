'use server';

import { revalidatePath } from 'next/cache';

import { auth } from '@/app/(auth)/auth';
import {
  createTransaction,
  createTransactions,
  deleteTransactionById,
  getTransactionsByUserId,
} from '@/lib/db/queries';
import type { ParsedBankRow } from '@/lib/bank-import';

export async function addTransaction(formData: FormData) {
  const session = await auth();

  if (!session?.user?.id) {
    throw new Error('Unauthorized');
  }

  const description = formData.get('description')?.toString().trim();
  const category = formData.get('category')?.toString().trim();
  const type = formData.get('type')?.toString();
  const amount = Number.parseFloat(formData.get('amount')?.toString() ?? '');
  const occurredAt = formData.get('occurredAt')?.toString();

  if (
    !description ||
    !category ||
    (type !== 'income' && type !== 'expense') ||
    !Number.isFinite(amount) ||
    amount <= 0 ||
    !occurredAt
  ) {
    throw new Error('Invalid transaction');
  }

  await createTransaction({
    userId: session.user.id,
    description,
    category,
    type,
    amountInCents: Math.round(amount * 100),
    occurredAt: new Date(occurredAt),
  });

  revalidatePath('/finances');
}

const MAX_IMPORT_ROWS = 5000;

export async function importTransactions(rows: Array<ParsedBankRow>) {
  const session = await auth();

  if (!session?.user?.id) {
    throw new Error('Unauthorized');
  }

  if (!Array.isArray(rows) || rows.length === 0) {
    throw new Error('Nothing to import');
  }
  if (rows.length > MAX_IMPORT_ROWS) {
    throw new Error(`Imports are capped at ${MAX_IMPORT_ROWS} rows at a time`);
  }

  const valid = rows.filter(
    (row) =>
      typeof row.description === 'string' &&
      row.description.trim() !== '' &&
      typeof row.category === 'string' &&
      (row.type === 'income' || row.type === 'expense') &&
      Number.isInteger(row.amountInCents) &&
      row.amountInCents > 0 &&
      /^\d{4}-\d{2}-\d{2}$/.test(row.occurredAt) &&
      !Number.isNaN(new Date(row.occurredAt).getTime()),
  );

  const existing = await getTransactionsByUserId({ userId: session.user.id });
  const dedupeKey = (
    occurredAt: string,
    amountInCents: number,
    type: string,
    description: string,
  ) =>
    `${occurredAt}|${amountInCents}|${type}|${description.trim().toLowerCase()}`;

  const seen = new Set(
    existing.map((entry) =>
      dedupeKey(
        new Date(entry.occurredAt).toISOString().slice(0, 10),
        entry.amountInCents,
        entry.type,
        entry.description,
      ),
    ),
  );

  const fresh: typeof valid = [];
  for (const row of valid) {
    const key = dedupeKey(
      row.occurredAt,
      row.amountInCents,
      row.type,
      row.description,
    );
    if (seen.has(key)) continue;
    seen.add(key);
    fresh.push(row);
  }

  await createTransactions({
    userId: session.user.id,
    rows: fresh.map((row) => ({
      description: row.description.trim().slice(0, 500),
      category: row.category.trim().slice(0, 64) || 'Other',
      type: row.type,
      amountInCents: row.amountInCents,
      occurredAt: new Date(row.occurredAt),
    })),
  });

  revalidatePath('/finances');

  return {
    imported: fresh.length,
    skipped: rows.length - fresh.length,
  };
}

export async function removeTransaction(id: string) {
  const session = await auth();

  if (!session?.user?.id) {
    throw new Error('Unauthorized');
  }

  await deleteTransactionById({ id, userId: session.user.id });

  revalidatePath('/finances');
}
