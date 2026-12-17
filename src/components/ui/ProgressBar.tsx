import { View } from 'react-native';

export function ProgressBar({
  percentage,
  color,
  large,
}: {
  large?: boolean;
  percentage: number;
  color: string;
}) {
  const percent = Math.max(0, Math.min(100, percentage));
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: 100, now: percent }}
      style={{ height: large ? 14 : 6 }}
      className="overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700"
    >
      <View
        className="h-full rounded-full"
        style={{ width: `${percent}%`, backgroundColor: color }}
      />
    </View>
  );
}
