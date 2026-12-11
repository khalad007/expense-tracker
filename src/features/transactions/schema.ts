import { z } from 'zod';

import { toMinorUnits } from '@/lib/money';

export function maximumTransactionDate() {
  const limit = new Date();
  limit.setDate(limit.getDate() + 1);
  limit.setHours(23, 59, 59, 999);
  return limit;
}

const amount = z
  .string()
  .trim()
  .transform((value, context) => {
    if (!/^\d*[.,]\d{1,2}$|^\d+$/.test(value)) {
      context.addIssue({
        code: 'custom',
        message: 'Enter a positive amount with up to two decimal places.',
      });
      return z.NEVER;
    }

    const [whole, fraction = ''] = value.split(/[.,]/);
    // Convert the parts separately so large amounts retain their exact cents.
    try {
      const minor = toMinorUnits(Number(whole)) + toMinorUnits(Number('0.' + fraction));
      if (Number.isSafeInteger(minor)) {
        if (minor > 0) return minor;
        context.addIssue({ code: 'custom', message: 'Amount must be greater than zero.' });
        return z.NEVER;
      }
    } catch {
      // Out-of-range amounts are reported on the field below.
    }
    context.addIssue({ code: 'custom', message: 'Amount is too large.' });
    return z.NEVER;
  });

export const transactionFormSchema = z.object({
  type: z.enum(['income', 'expense']),
  amount,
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
