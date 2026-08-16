'use client';

import { useRef, useState, useTransition } from 'react';

import { importTransactions } from '@/app/(chat)/finances/actions';
import { toast } from '@/components/toast';
import { Button } from '@/components/ui/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { parseBankExport, type ParsedBankRow } from '@/lib/bank-import';
import { formatCents } from '@/lib/personal';

export function BankImport() {
  const [rows, setRows] = useState<Array<ParsedBankRow>>([]);
  const [fileName, setFileName] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    const text = await file.text();
    const parsed = parseBankExport(text);
    setFileName(file.name);
    setRows(parsed);
    if (parsed.length === 0) {
      toast({
        type: 'error',
        description:
          'No transactions found in that file. Expected an ANZ or CommBank CSV export.',
      });
    }
  };

  const reset = () => {
    setRows([]);
    setFileName(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const totalIncome = rows
    .filter((row) => row.type === 'income')
    .reduce((sum, row) => sum + row.amountInCents, 0);
  const totalExpenses = rows
    .filter((row) => row.type === 'expense')
    .reduce((sum, row) => sum + row.amountInCents, 0);
  const dates = rows.map((row) => row.occurredAt).sort();

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base">Import a bank export</CardTitle>
        <CardDescription>
          Upload a CSV export from ANZ or CommBank (NetBank). Transactions are
          auto-categorised and duplicates are skipped, so re-importing the same
          file is safe.
        </CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <Input
          ref={fileInputRef}
          type="file"
          accept=".csv,text/csv"
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) handleFile(file);
          }}
        />

        {rows.length > 0 && (
          <>
            <div className="text-sm text-muted-foreground">
              <span className="font-medium text-foreground">
                {rows.length} transactions
              </span>{' '}
              in {fileName} ({dates[0]} → {dates[dates.length - 1]}) ·{' '}
              {formatCents(totalIncome)} in, {formatCents(totalExpenses)} out
            </div>

            <ul className="flex flex-col divide-y rounded-md border px-3">
              {rows.slice(0, 6).map((row, index) => (
                <li
                  key={`${row.occurredAt}-${index}`}
                  className="flex items-center gap-3 py-2 text-sm"
                >
                  <span className="text-muted-foreground w-24 shrink-0">
                    {row.occurredAt}
                  </span>
                  <span className="flex-1 min-w-0 truncate">
                    {row.description}
                  </span>
                  <span className="text-xs text-muted-foreground w-24 truncate">
                    {row.category}
                  </span>
                  <span className="tabular-nums">
                    {row.type === 'expense' ? '−' : '+'}
                    {formatCents(row.amountInCents)}
                  </span>
                </li>
              ))}
              {rows.length > 6 && (
                <li className="py-2 text-xs text-muted-foreground">
                  …and {rows.length - 6} more
                </li>
              )}
            </ul>

            <div className="flex gap-2">
              <Button
                disabled={isPending}
                onClick={() =>
                  startTransition(async () => {
                    try {
                      const result = await importTransactions(rows);
                      toast({
                        type: 'success',
                        description: `Imported ${result.imported} transactions${
                          result.skipped > 0
                            ? `, skipped ${result.skipped} duplicates`
                            : ''
                        }.`,
                      });
                      reset();
                    } catch {
                      toast({
                        type: 'error',
                        description: 'Import failed. Please try again.',
                      });
                    }
                  })
                }
              >
                {isPending
                  ? 'Importing…'
                  : `Import ${rows.length} transactions`}
              </Button>
              <Button variant="outline" onClick={reset} disabled={isPending}>
                Cancel
              </Button>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
