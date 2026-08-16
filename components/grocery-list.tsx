'use client';

import { useOptimistic, useTransition } from 'react';
import { Check, Trash2 } from 'lucide-react';

import {
  addGroceryItem,
  clearCompletedGroceryItems,
  removeGroceryItem,
  toggleGroceryItem,
} from '@/app/(chat)/groceries/actions';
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
import type { GroceryItem } from '@/lib/db/schema';
import { GROCERY_CATEGORIES } from '@/lib/personal';
import { cn } from '@/lib/utils';

export function GroceryList({ items }: { items: Array<GroceryItem> }) {
  const [isPending, startTransition] = useTransition();
  const [optimisticItems, setOptimisticItem] = useOptimistic(
    items,
    (state, update: { id: string; completed: boolean }) =>
      state.map((item) =>
        item.id === update.id
          ? { ...item, completed: update.completed }
          : item,
      ),
  );

  const completedCount = optimisticItems.filter(
    (item) => item.completed,
  ).length;

  const groups = new Map<string, Array<GroceryItem>>();
  for (const item of optimisticItems) {
    const group = groups.get(item.category) ?? [];
    group.push(item);
    groups.set(item.category, group);
  }
  const sortedGroups = Array.from(groups.entries()).sort(([a], [b]) =>
    a.localeCompare(b),
  );

  const handleToggle = (item: GroceryItem) => {
    startTransition(async () => {
      setOptimisticItem({ id: item.id, completed: !item.completed });
      try {
        await toggleGroceryItem(item.id, !item.completed);
      } catch {
        toast({
          type: 'error',
          description: 'Could not update the item.',
        });
      }
    });
  };

  return (
    <div className="flex flex-col gap-4 p-4 md:p-6 max-w-2xl w-full mx-auto">
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Add an item</CardTitle>
        </CardHeader>
        <CardContent>
          <form
            className="grid grid-cols-1 sm:grid-cols-[1fr_6rem_10rem_auto] gap-3 items-end"
            action={async (formData) => {
              try {
                await addGroceryItem(formData);
              } catch {
                toast({
                  type: 'error',
                  description: 'Could not add the item.',
                });
              }
            }}
          >
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="name">Item</Label>
              <Input id="name" name="name" placeholder="e.g. Milk" required />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="quantity">Qty</Label>
              <Input id="quantity" name="quantity" placeholder="2L" />
            </div>
            <div className="flex flex-col gap-1.5">
              <Label>Category</Label>
              <Select name="category" defaultValue="Other">
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {GROCERY_CATEGORIES.map((category) => (
                    <SelectItem key={category} value={category}>
                      {category}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button type="submit">Add</Button>
          </form>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between space-y-0">
          <CardTitle className="text-base">
            Shopping list
            {optimisticItems.length > 0 && (
              <span className="ml-2 text-sm font-normal text-muted-foreground">
                {completedCount} of {optimisticItems.length} picked up
              </span>
            )}
          </CardTitle>
          {completedCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              disabled={isPending}
              onClick={() =>
                startTransition(async () => {
                  try {
                    await clearCompletedGroceryItems();
                  } catch {
                    toast({
                      type: 'error',
                      description: 'Could not clear picked-up items.',
                    });
                  }
                })
              }
            >
              Clear picked up
            </Button>
          )}
        </CardHeader>
        <CardContent>
          {optimisticItems.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Your list is empty. Add your first item above.
            </p>
          ) : (
            <div className="flex flex-col gap-4">
              {sortedGroups.map(([category, groupItems]) => (
                <div key={category} className="flex flex-col gap-1">
                  <h3 className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
                    {category}
                  </h3>
                  <ul className="flex flex-col divide-y">
                    {groupItems.map((item) => (
                      <li
                        key={item.id}
                        className="flex items-center gap-3 py-2"
                      >
                        <button
                          type="button"
                          aria-label={
                            item.completed
                              ? `Mark ${item.name} as not picked up`
                              : `Mark ${item.name} as picked up`
                          }
                          aria-pressed={item.completed}
                          onClick={() => handleToggle(item)}
                          className={cn(
                            'flex items-center justify-center size-5 rounded-full border shrink-0 transition-colors',
                            item.completed
                              ? 'bg-foreground border-foreground text-background'
                              : 'border-muted-foreground/50 hover:border-foreground',
                          )}
                        >
                          {item.completed && <Check className="size-3.5" />}
                        </button>
                        <span
                          className={cn(
                            'text-sm flex-1 min-w-0 truncate',
                            item.completed &&
                              'line-through text-muted-foreground',
                          )}
                        >
                          {item.name}
                          {item.quantity && (
                            <span className="ml-2 text-xs text-muted-foreground no-underline">
                              {item.quantity}
                            </span>
                          )}
                        </span>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="size-8 text-muted-foreground"
                          aria-label={`Delete ${item.name}`}
                          disabled={isPending}
                          onClick={() =>
                            startTransition(async () => {
                              try {
                                await removeGroceryItem(item.id);
                              } catch {
                                toast({
                                  type: 'error',
                                  description: 'Could not delete the item.',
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
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
