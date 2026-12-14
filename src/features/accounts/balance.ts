export function calculateAccountBalance(
  initialBalance: number,
  income: number,
  expense: number,
): number {
  return initialBalance + income - expense;
}
