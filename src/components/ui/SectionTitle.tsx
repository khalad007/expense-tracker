import type { ReactNode } from 'react';
import { Text } from '@/components/ui/Text';

export function SectionTitle({ children }: { children: ReactNode }) {
  return (
    <Text variant="subtitle" accessibilityRole="header">
      {children}
    </Text>
  );
}
