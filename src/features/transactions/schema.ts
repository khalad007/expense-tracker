import { z } from 'zod';

import { amountSchema } from '@/lib/amountSchema';

export function maximumTransactionDate() {
  const limit = new Date();
  limit.setDate(limit.getDate() + 1);
  limit.setHours(23, 59, 59, 999);
  return limit;
}

export const transactionFormSchema = z.object({
  type: z.enum(['income', 'expense']),
  amount: amountSchema(true),
  categoryId: z.string({ error: 'Choose a category.' }).trim().min(1, 'Choose a category.'),
  accountId: z.string({ error: 'Choose an account.' }).trim().min(1, 'Choose an account.'),
  date: z
    .date({ error: 'Choose a valid date.' })
    .refine(
      (date) => date <= maximumTransactionDate(),
      'Date must be today, tomorrow, or earlier.',
    ),
  note: z.string().max(200, 'Use 200 characters or fewer.').optional(),
});

export type TransactionFormInput = z.input<typeof transactionFormSchema>;
export type TransactionFormValues = z.infer<typeof transactionFormSchema>;
