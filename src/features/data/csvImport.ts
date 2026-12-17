import { z } from 'zod';
import { columns } from '@/features/data/csv';
import { accountSchema } from '@/features/accounts/schema';
import { amountSchema } from '@/lib/amountSchema';
import { formatDate, type DateFormat } from '@/lib/dates';
import type { Account, Category, Transaction } from '@/db/schema';

export class CsvError extends Error {}
export const CSV_LIMIT = 5 * 1024 * 1024;
export const ROW_LIMIT = 10000;
type RecordRow = { row: number; cells: string[] };
export function parseCsv(input: string): RecordRow[] {
  if (input.length > CSV_LIMIT) throw new CsvError('CSV exceeds 5 MB.');
  const text = input.replace(/^\uFEFF/, '');
  const rows: RecordRow[] = [];
  let cells: string[] = [],
    field = '',
    quoted = false,
    closed = false,
    line = 1,
    row = 1;
  function push() {
    if (cells.length > 100) throw new CsvError('Too many columns on row ' + row + '.');
    cells.push(field);
    field = '';
    closed = false;
  }
  for (let i = 0; i <= text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === undefined) throw new CsvError('Unclosed quote on row ' + row + '.');
      if (c === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          quoted = false;
          closed = true;
        }
      } else {
        if (c === '\n') line++;
        field += c;
      }
    } else if (c === ',') push();
    else if (c === undefined || c === '\n' || c === '\r') {
      if (cells.length || field || closed) {
        push();
        rows.push({ row, cells });
        cells = [];
      }
      if (rows.length > ROW_LIMIT + 1) throw new CsvError('Maximum 10,000 data rows.');
      if (c === '\r' && text[i + 1] === '\n') i++;
      row = ++line;
    } else if (c === '"' && !field && !closed) quoted = true;
    else if (closed || c === '"') throw new CsvError('Invalid quote on row ' + row + '.');
    else field += c;
  }
  return rows;
}
function localDate(value: string, format: DateFormat) {
  const match = /^(\d{1,4})([-/.])(\d{1,2})\2(\d{1,4})$/.exec(value);
  if (!match) return null;
  const order = match[1].length === 4 && match[2] === '-' ? 'YMD' : format;
  const parts = [match[1], match[3], match[4]];
  const year = parts[order.indexOf('Y')],
    month = parts[order.indexOf('M')],
    day = parts[order.indexOf('D')];
  if (year.length !== 4 || +year < 1000 || day.length > 2 || month.length > 2) return null;
  const date = new Date(+year, +month - 1, +day);
  return date.getFullYear() === +year && date.getMonth() === +month - 1 && date.getDate() === +day
    ? date
    : null;
}
const unescapeCell = (s: string) => (/^'(?:'|\s*[=+@-])/.test(s) ? s.slice(1) : s);
function rowSchema(format: DateFormat, latest: Date) {
  const name = z.string().transform(unescapeCell).pipe(accountSchema.shape.name);

  return z.object({
    date: z
      .string()
      .trim()
      .transform((v) => localDate(v, format))
      .pipe(
        z.date({ error: 'Invalid calendar date.' }).max(latest, 'Date is too far in the future.'),
      )
      .transform((d) => d.getTime()),
    type: z.enum(['income', 'expense']),
    amount: amountSchema(true),
    currency: accountSchema.shape.currency,
    category: name,
    account: name,
    note: z
      .string()
      .transform(unescapeCell)
      .pipe(z.string().max(200))
      .transform((v) => v || null),
  });
}
export type CsvRow = z.output<ReturnType<typeof rowSchema>>;
type Ledger = { accounts: Account[]; categories: Category[]; transactions: Transaction[] };
const normalize = (name: string) => name.trim().toLowerCase();
export const categoryKey = (type: string, name: string) => JSON.stringify([type, normalize(name)]);
export function duplicateKey(
  row: Pick<CsvRow, 'date' | 'amount' | 'account' | 'category' | 'type' | 'note'>,
) {
  return JSON.stringify([
    formatDate(new Date(row.date), 'YMD'),
    row.amount,
    row.type,
    normalize(row.category),
    normalize(row.account),
    row.note ?? '',
  ]);
}
export function previewCsv(
  input: string,
  format: DateFormat,
  ledger: Ledger,
  latest = new Date(8640000000000000),
) {
  const [header, ...records] = parseCsv(input);
  if (
    !header ||
    header.cells.length !== columns.length ||
    columns.some((field, i) => header.cells[i].trim().toLowerCase() !== field)
  )
    throw new CsvError('Expected header: ' + columns.join(', '));
  const accounts = new Map(ledger.accounts.map((a) => [normalize(a.name), a.currency]));
  const categories = new Set(ledger.categories.map((c) => categoryKey(c.type, c.name)));
  const accountNames = new Map(ledger.accounts.map((a) => [a.id, a.name]));
  const categoryNames = new Map(ledger.categories.map((c) => [c.id, c.name]));
  const seen = new Set(
    ledger.transactions.map((t) =>
      duplicateKey({
        ...t,
        category: categoryNames.get(t.categoryId) ?? '',
        account: accountNames.get(t.accountId) ?? '',
      }),
    ),
  );
  const newAccounts = new Map<string, string>(),
    newCategories = new Map<string, string>();
  const schema = rowSchema(format, latest);
  const errors: { row: number; reason: string }[] = [];
  const valid: { data: CsvRow; duplicate: boolean; unknown: boolean }[] = [];
  for (const { cells, row } of records) {
    if (cells.length !== columns.length || cells.some((c) => c.includes('\0'))) {
      errors.push({ row, reason: 'Expected seven fields without null characters.' });
      continue;
    }
    const result = schema.safeParse(Object.fromEntries(columns.map((key, i) => [key, cells[i]])));
    if (!result.success) {
      errors.push({
        row,
        reason: result.error.issues.map((i) => i.path.join('.') + ' — ' + i.message).join('; '),
      });
      continue;
    }
    const data = result.data;
    const account = normalize(data.account),
      category = categoryKey(data.type, data.category);
    const currency = accounts.get(account);
    if (currency && currency !== data.currency) {
      errors.push({ row, reason: 'Account currency does not match.' });
      continue;
    }
    if (!currency) {
      accounts.set(account, data.currency);
      newAccounts.set(account, data.account + ' (' + data.currency + ')');
    }
    if (!categories.has(category))
      newCategories.set(category, data.category + ' (' + data.type + ')');
    const key = duplicateKey(data);
    valid.push({
      data,
      duplicate: seen.has(key),
      unknown: newAccounts.has(account) || newCategories.has(category),
    });
    seen.add(key);
  }
  return {
    valid,
    errors,
    accounts: [...newAccounts.values()],
    categories: [...newCategories.values()],
  };
}
