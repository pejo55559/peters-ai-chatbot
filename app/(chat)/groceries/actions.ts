'use server';

import { revalidatePath } from 'next/cache';

import { auth } from '@/app/(auth)/auth';
import {
  createGroceryItem,
  deleteCompletedGroceryItems,
  deleteGroceryItemById,
  updateGroceryItemCompleted,
} from '@/lib/db/queries';

export async function addGroceryItem(formData: FormData) {
  const session = await auth();

  if (!session?.user?.id) {
    throw new Error('Unauthorized');
  }

  const name = formData.get('name')?.toString().trim();
  const quantity = formData.get('quantity')?.toString().trim();
  const category = formData.get('category')?.toString().trim() || 'Other';

  if (!name) {
    throw new Error('Invalid grocery item');
  }

  await createGroceryItem({
    userId: session.user.id,
    name,
    quantity: quantity || undefined,
    category,
  });

  revalidatePath('/groceries');
}

export async function toggleGroceryItem(id: string, completed: boolean) {
  const session = await auth();

  if (!session?.user?.id) {
    throw new Error('Unauthorized');
  }

  await updateGroceryItemCompleted({ id, userId: session.user.id, completed });

  revalidatePath('/groceries');
}

export async function removeGroceryItem(id: string) {
  const session = await auth();

  if (!session?.user?.id) {
    throw new Error('Unauthorized');
  }

  await deleteGroceryItemById({ id, userId: session.user.id });

  revalidatePath('/groceries');
}

export async function clearCompletedGroceryItems() {
  const session = await auth();

  if (!session?.user?.id) {
    throw new Error('Unauthorized');
  }

  await deleteCompletedGroceryItems({ userId: session.user.id });

  revalidatePath('/groceries');
}
