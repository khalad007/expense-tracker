import { z } from 'zod';
import Ionicons from '@expo/vector-icons/Ionicons';
import type { IconName } from '@/constants/icons';

export const categorySchema = z.object({
  name: z.string().trim().min(1, 'Enter a name.').max(30, 'Use 30 characters or fewer.'),
  type: z.enum(['expense', 'income']),
  icon: z.custom<IconName>(
    (value) => typeof value === 'string' && Object.hasOwn(Ionicons.glyphMap, value),
    'Choose a valid icon.',
  ),
  color: z.string().regex(/^#[\da-f]{6}$/i, 'Choose a valid color.'),
});

export type CategoryFormValues = z.infer<typeof categorySchema>;
