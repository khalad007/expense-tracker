import { z } from 'zod';
import { toMinorUnits } from '@/lib/money';

export function amountSchema(positiveOnly: boolean) {
  return z
    .string()
    .trim()
    .transform((value, context) => {
      const pattern = positiveOnly ? /^(?:\d+|\d*[.,]\d{1,2})$/ : /^-?(?:\d+|\d*[.,]\d{1,2})$/;
      if (!pattern.test(value)) {
        context.addIssue({
          code: 'custom',
          message: positiveOnly
            ? 'Enter a positive amount with up to two decimal places.'
            : 'Enter a balance with up to two decimal places.',
        });
        return z.NEVER;
      }
      const [whole, fraction = ''] = value.replace(/^-/, '').split(/[.,]/);
      try {
        const minor = toMinorUnits(Number(whole)) + toMinorUnits(Number('0.' + fraction));
        if (Number.isSafeInteger(minor)) {
          if (!positiveOnly || minor > 0)
            return value.startsWith('-') && minor !== 0 ? -minor : minor;
          context.addIssue({ code: 'custom', message: 'Amount must be greater than zero.' });
          return z.NEVER;
        }
      } catch {
        // The amount exceeded the supported minor-unit range.
      }
      context.addIssue({ code: 'custom', message: 'Amount is too large.' });
      return z.NEVER;
    });
}

export function minorToEntry(minor: number) {
  const digits = String(Math.abs(minor)).padStart(3, '0');
  return `${minor < 0 ? '-' : ''}${digits.slice(0, -2)}.${digits.slice(-2)}`;
}
