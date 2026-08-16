'use client';

import { useState, useTransition } from 'react';
import { Trash2 } from 'lucide-react';

import {
  addTransaction,
  removeTransaction,
} from '@/app/(chat)/finances/actions';
import { toast } from '@/components/toast';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { BankImport } from '@/components/bank-import';
import type { Transaction } from '@/lib/db/schema';
import {
  EXPENSE_CATEGORIES,
  INCOME_CATEGORIES,
  formatCents,
  isSameMonth,
  startOfWeek,
} from '@/lib/personal';

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium text-muted-foreground">
          {label}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="text-2xl font-semibold tabular-nums">{value}</div>
      </CardContent>
    </Card>
  );
}

function CategoryBars({
  totalsByCategory,
  monthTotal,
}: {
  totalsByCategory: Array<{ category: string; total: number }>;
  monthTotal: number;
}) {
  if (totalsByCategory.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No spending recorded this month yet.
      </p>
    );
  }

  const max = Math.max(...totalsByCategory.map((entry) => entry.total));

  return (
    <div className="flex flex-col gap-2">
      {totalsByCategory.map(({ category, total }) => (
        <Tooltip key={category}>
          <TooltipTrigger asChild>
            <div className="grid grid-cols-[8rem_1fr_5rem] items-center gap-3 py-0.5">
              <span className="text-sm text-muted-foreground truncate">
                {category}
              </span>
              <div className="h-3">
                <div
                  className="h-full rounded-r-[4px] bg-[#2a78d6] dark:bg-[#3987e5]"
                  style={{ width: `${Math.max((total / max) * 100, 2)}%` }}
                />
              </div>
              <span className="text-sm tabular-nums text-right">
                {formatCents(total)}
              </span>
            </div>
          </TooltipTrigger>
          <TooltipContent>
            {category}: {formatCents(total)} ·{' '}
            {Math.round((total / monthTotal) * 100)}% of this month
          </TooltipContent>
        </Tooltip>
      ))}
    </div>
  );
}

function WeeklyTrend({
  weeks,
}: {
  weeks: Array<{ label: string; total: number }>;
}) {
  const max = Math.max(...weeks.map((week) => week.total));

  if (max === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        No spending recorded in the last {weeks.length} weeks yet.
      </p>
    );
  }

  const maxIndex = weeks.findIndex((week) => week.total === max);

  return (
    <div className="flex items-end gap-2 h-36">
      {weeks.map((week, index) => {
        const isCurrent = index === weeks.length - 1;
        const showValue = week.total > 0 && (isCurrent || index === maxIndex);
        return (
          <Tooltip key={week.label}>
            <TooltipTrigger asChild>
              <div className="flex-1 flex flex-col items-center justify-end gap-1 h-full min-w-0">
                {showValue && (
                  <span className="text-xs tabular-nums text-muted-foreground">
                    {formatCents(week.total)}
                  </span>
                )}
                <div
                  className="w-full max-w-10 rounded-t-[4px] bg-[#2a78d6] dark:bg-[#3987e5]"
                  style={{
                    height: `${Math.max((week.total / max) * 100, week.total > 0 ? 2 : 0)}%`,
                  }}
                />
                <span className="text-xs text-muted-foreground truncate">
                  {week.label}
                </span>
              </div>
            </TooltipTrigger>
            <TooltipContent>
              Week of {week.label}: {formatCents(week.total)}
              {isCurrent && ' (so far)'}
            </TooltipContent>
          </Tooltip>
        );
      })}
    </div>
  );
}

const WEEKS_SHOWN = 8;

export function FinanceDashboard({
  transactions,
}: {
  transactions: Array<Transaction>;
}) {
  const [type, setType] = useState<'expense' | 'income'>('expense');
  const [isPending, startTransition] = useTransition();

  const now = new Date();
  const monthLabel = now.toLocaleDateString('en-AU', {
    month: 'long',
    year: 'numeric',
  });
  const today = now.toISOString().slice(0, 10);

  let balance = 0;
  let monthIncome = 0;
  let monthExpenses = 0;
  const categoryTotals = new Map<string, number>();

  for (const entry of transactions) {
    balance +=
      entry.type === 'income' ? entry.amountInCents : -entry.amountInCents;

    if (isSameMonth(new Date(entry.occurredAt), now)) {
      if (entry.type === 'income') {
        monthIncome += entry.amountInCents;
      } else {
        monthExpenses += entry.amountInCents;
        categoryTotals.set(
          entry.category,
          (categoryTotals.get(entry.category) ?? 0) + entry.amountInCents,
        );
      }
    }
  }

  const totalsByCategory = Array.from(categoryTotals.entries())
    .map(([category, total]) => ({ category, total }))
    .sort((a, b) => b.total - a.total);

  const currentWeekStart = startOfWeek(now);
  const weekBuckets = Array.from({ length: WEEKS_SHOWN }, (_, index) => {
    const start = new Date(currentWeekStart);
    start.setDate(start.getDate() - (WEEKS_SHOWN - 1 - index) * 7);
    return {
      time: start.getTime(),
      label: start.toLocaleDateString('en-AU', {
        day: 'numeric',
        month: 'short',
      }),
      total: 0,
    };
  });
  for (const entry of transactions) {
    if (entry.type !== 'expense') continue;
    const weekTime = startOfWeek(new Date(entry.occurredAt)).getTime();
    const bucket = weekBuckets.find((week) => week.time === weekTime);
    if (bucket) bucket.total += entry.amountInCents;
  }
  const thisWeek = weekBuckets[WEEKS_SHOWN - 1].total;
  const lastWeek = weekBuckets[WEEKS_SHOWN - 2].total;

  const categories = type === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;

  return (
    <div className="flex flex-col gap-4 p-4 md:p-6 max-w-4xl w-full mx-auto">
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatTile label="Balance" value={formatCents(balance)} />
        <StatTile
          label={`Income · ${monthLabel}`}
          value={formatCents(monthIncome)}
        />
        <StatTile
          label={`Spending · ${monthLabel}`}
          value={formatCents(monthExpenses)}
        />
      </div>

      <Card>
        <CardHeader className="flex flex-row items-baseline justify-between space-y-0">
          <CardTitle className="text-base">Weekly spending</CardTitle>
          <span className="text-sm text-muted-foreground tabular-nums">
            This week {formatCents(thisWeek)}
            {lastWeek > 0 &&
              ` · last week ${formatCents(lastWeek)} (${
                thisWeek >= lastWeek ? '+' : '−'
              }${Math.abs(
                Math.round(((thisWeek - lastWeek) / lastWeek) * 100),
              )}%)`}
          </span>
        </CardHeader>
        <CardContent>
          <WeeklyTrend
            weeks={weekBuckets.map(({ label, total }) => ({ label, total }))}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">
            Spending by category · {monthLabel}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <CategoryBars
            totalsByCategory={totalsByCategory}
            monthTotal={monthExpenses}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add a transaction</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end"
            action={async (formData) => {
              try {
                await addTransaction(formData);
              } catch {
                toast({
                  type: 'error',
                  description:
                    'Could not save the transaction. Check the fields and try again.',
                });
              }
            }}
          >
            <div className="flex flex-col gap-1.5 lg:col-span-2">
              <Label htmlFor="description">Description</Label>
              <Input
                id="description"
                name="description"
                placeholder="e.g. Weekly shop"
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="amount">Amount</Label>
              <Input
                id="amount"
                name="amount"
                type="number"
                inputMode="decimal"
                step="0.01"
                min="0.01"
                placeholder="0.00"
                required
              />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Type</Label>
              <Select
                name="type"
                value={type}
                onValueChange={(value) =>
                  setType(value as 'expense' | 'income')
                }
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="expense">Expense</SelectItem>
                  <SelectItem value="income">Income</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Category</Label>
              <Select name="category" key={type} defaultValue={categories[0]}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {categories.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="occurredAt">Date</Label>
              <Input
                id="occurredAt"
                name="occurredAt"
                type="date"
                defaultValue={today}
                required
              />
            </div>
            <Button type="submit" className="lg:col-span-6 sm:col-span-2 w-fit">
              Add transaction
            </Button>
          </form>
        </CardContent>
      </Card>

      <BankImport />

      <Card>
        <CardHeader>
          <CardTitle className="text-base">Recent transactions</CardTitle>
        </CardHeader>
        <CardContent>
          {transactions.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No transactions yet. Add your first one above.
            </p>
          ) : (
            <ul className="flex flex-col divide-y">
              {transactions.slice(0, 30).map((transaction) => (
                <li
                  key={transaction.id}
                  className="flex items-center gap-3 py-2.5"
                >
                  <div className="flex flex-col min-w-0 flex-1">
                    <span className="text-sm font-medium truncate">
                      {transaction.description}
                    </span>
                    <span className="text-xs text-muted-foreground">
                      {transaction.category} ·{' '}
                      {new Date(transaction.occurredAt).toLocaleDateString(
                        'en-AU',
                        { day: 'numeric', month: 'short', year: 'numeric' },
                      )}
                    </span>
                  </div>
                  <span className="text-sm tabular-nums">
                    {transaction.type === 'expense' ? '−' : '+'}
                    {formatCents(transaction.amountInCents)}
                  </span>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="size-8 text-muted-foreground"
                    aria-label={`Delete ${transaction.description}`}
                    disabled={isPending}
                    onClick={() =>
                      startTransition(async () => {
                        try {
                          await removeTransaction(transaction.id);
                        } catch {
                          toast({
                            type: 'error',
                            description: 'Could not delete the transaction.',
                          });
                        }
                      })
                    }
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
