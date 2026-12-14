import { View } from 'react-native';

export function Skeleton({ className = '' }: { className?: string }) {
  return (
    <View accessible={false} className={`rounded-lg bg-slate-200 dark:bg-slate-700 ${className}`} />
  );
}
