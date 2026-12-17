import { z } from 'zod';
import { amountSchema } from '@/lib/amountSchema';
export const budgetSchema = z.object({
  categoryId: z.string().trim().min(1, 'Choose a category or Overall.').nullable(),
  currency: z.string().regex(/^[A-Z]{3}$/, 'Choose a currency.'),
  amount: amountSchema(true),
});
