import { ProgressBar } from '@/components/ui';
import { useTheme } from '@/hooks/useTheme';
import type { calculateBudgetProgress } from '@/features/budgets/progress';
type Progress = ReturnType<typeof calculateBudgetProgress>;
export function BudgetProgressBar({ progress, large }: { progress: Progress; large?: boolean }) {
  const { colors } = useTheme();
  const color = { safe: colors.income, warning: colors.warning, over: colors.expense }[
    progress.status
  ];
  return <ProgressBar percentage={progress.percent} color={color} large={large} />;
}
