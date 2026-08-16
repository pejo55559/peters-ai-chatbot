# Personal Assistant: Finances & Groceries

Alongside the chat, the app includes two personal-assistant views, linked from
the sidebar. Both are scoped to the signed-in user and protected by the same
auth middleware as the chat.

## Finances (`/finances`)

Track income and spending:

- **Stat tiles** — all-time balance, plus income and spending for the current
  month.
- **Spending by category** — a bar breakdown of the current month's expenses.
- **Add a transaction** — description, amount, income/expense, category, and
  date. Amounts are stored as integer cents (`amountInCents`) to avoid
  floating-point drift; display formatting is AUD via `lib/personal.ts`
  (change the locale/currency there).
- **Recent transactions** — the latest entries, with per-row delete.

## Groceries (`/groceries`)

A shopping list:

- Add items with an optional quantity and a category.
- Items are grouped by category; tap the circle to mark an item as picked up
  (optimistic update), and clear all picked-up items in one click.

## Data model

Two tables, added in migration `0006_bright_pantry`:

- `Transaction` — `description`, `category`, `type` (`income` | `expense`),
  `amountInCents`, `occurredAt`.
- `GroceryItem` — `name`, `quantity`, `category`, `completed`.

Both reference `User.id`. Queries live in `lib/db/queries.ts`; server actions
in `app/(chat)/finances/actions.ts` and `app/(chat)/groceries/actions.ts`.

Run `pnpm db:migrate` (or deploy — the build runs migrations) to apply the
schema.
