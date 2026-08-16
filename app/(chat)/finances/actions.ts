'use server';

import { revalidatePath } from 'next/cache';

import { auth } from '@/app/(auth)/auth';
import {
  createTransaction,
  deleteTransactionById,
} from '@/lib/db/queries';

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

export async function removeTransaction(id: string) {
  const session = await auth();

  if (!session?.user?.id) {
    throw new Error('Unauthorized');
  }

  await deleteTransactionById({ id, userId: session.user.id });

  revalidatePath('/finances');
}
