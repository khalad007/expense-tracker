const MINOR_UNITS = 100;
const MAX_SAFE_MINOR = BigInt(Number.MAX_SAFE_INTEGER);

export function toMinorUnits(value: number): number {
  if (!Number.isFinite(value)) throw new RangeError('Money must be finite.');

  // Round the decimal representation to cents, with ties away from zero.
  const [coefficient, exponent = '0'] = Math.abs(value).toString().split('e');
  const [whole, fraction = ''] = coefficient.split('.');
  const digits = BigInt(whole + fraction);
  const shift = Number(exponent) + 2 - fraction.length;
  const divisor = 10n ** BigInt(Math.max(-shift, 0));
  const minor = (digits * 10n ** BigInt(Math.max(shift, 0)) + divisor / 2n) / divisor;

  if (minor > MAX_SAFE_MINOR) throw new RangeError('Money exceeds the safe range in cents.');
  return Number(value < 0 ? -minor : minor);
}

function assertMinorUnits(value: number) {
  if (!Number.isSafeInteger(value)) throw new RangeError('Money in cents must be a safe integer.');
}

export function fromMinorUnits(value: number): number {
  assertMinorUnits(value);
  return value / MINOR_UNITS;
}

const compactFormat = new Intl.NumberFormat('en', {
  notation: 'compact',
  maximumFractionDigits: 1,
});

const smallNumberFormat = new Intl.NumberFormat('en', { maximumFractionDigits: 2 });

export function formatCompactNumber(value: number): string {
  return Math.abs(value) < 1 ? smallNumberFormat.format(value) : compactFormat.format(value);
}

export function formatMoney(minor: number | bigint, currency: string): string {
  if (typeof minor === 'number') assertMinorUnits(minor);
  const digits = String(minor < 0 ? -minor : minor).padStart(3, '0');
  const decimal =
    `${minor < 0 ? '-' : ''}${digits.slice(0, -2)}.${digits.slice(-2)}` as `${number}`;
  return new Intl.NumberFormat(undefined, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(decimal);
}

export function currencySymbol(currency: string) {
  return (
    new Intl.NumberFormat(undefined, {
      style: 'currency',
      currency,
      currencyDisplay: 'narrowSymbol',
    })
      .formatToParts(0)
      .find(({ type }) => type === 'currency')?.value ?? currency
  );
}
