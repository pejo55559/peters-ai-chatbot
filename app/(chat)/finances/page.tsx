import { redirect } from 'next/navigation';

import { auth } from '@/app/(auth)/auth';
import { FinanceDashboard } from '@/components/finance-dashboard';
import { PageHeader } from '@/components/page-header';
import { getTransactionsByUserId } from '@/lib/db/queries';

export const metadata = {
  title: 'Finances',
};

export default async function Page() {
  const session = await auth();

  if (!session?.user?.id) {
    redirect('/login');
  }

  const transactions = await getTransactionsByUserId({
    userId: session.user.id,
  });

  return (
    <div className="flex flex-col min-w-0 h-dvh bg-background overflow-y-auto">
      <PageHeader
        title="Finances"
        description="Track income and spending at a glance"
      />
      <FinanceDashboard transactions={transactions} />
    </div>
  );
}
