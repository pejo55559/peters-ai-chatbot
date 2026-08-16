import { redirect } from 'next/navigation';

import { auth } from '@/app/(auth)/auth';
import { GroceryList } from '@/components/grocery-list';
import { PageHeader } from '@/components/page-header';
import { getGroceryItemsByUserId } from '@/lib/db/queries';

export const metadata = {
  title: 'Groceries',
};

export default async function Page() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect('/login');
  }

  const items = await getGroceryItemsByUserId({ userId: session.user.id });

  return (
    <div className="flex flex-col min-w-0 h-dvh bg-background overflow-y-auto">
      <PageHeader
        title="Groceries"
        description="Your shared shopping list"
      />
      <GroceryList items={items} />
    </div>
  );
}
