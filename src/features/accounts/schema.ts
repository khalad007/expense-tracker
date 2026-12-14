import { z } from 'zod';
import { amountSchema } from '@/lib/amountSchema';

export const CURRENCIES = ['USD', 'EUR', 'GBP', 'BDT', 'INR', 'CNY', 'JPY', 'CAD', 'AUD'] as const;

export const accountSchema = z.object({
  name: z.string().trim().min(1, 'Enter a name.').max(30, 'Use 30 characters or fewer.'),
  type: z.enum(['cash', 'bank', 'card', 'other']),
  currency: z.enum(CURRENCIES, { error: 'Choose a supported currency.' }),
  initialBalance: amountSchema(false),
});
export type AccountFormInput = z.input<typeof accountSchema>;
export type AccountFormValues = z.output<typeof accountSchema>;
