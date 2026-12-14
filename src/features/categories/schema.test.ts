import { categorySchema } from '@/features/categories/schema';

const valid = { name: ' Food ', type: 'expense', icon: 'restaurant-outline', color: '#123abc' };

test.each(['', '  ', 'a'.repeat(31)])('rejects invalid names %p', (name) => {
  expect(categorySchema.safeParse({ ...valid, name }).success).toBe(false);
});

test('trims names and rejects malformed hex colors', () => {
  expect(categorySchema.parse(valid).name).toBe('Food');
  expect(categorySchema.safeParse({ ...valid, color: '#xyzxyz' }).success).toBe(false);
});
