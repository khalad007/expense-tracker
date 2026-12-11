import type { ReactNode } from 'react';
import { View } from 'react-native';

import { Text } from '@/components/ui/Text';

type FormFieldProps = { label: string; error?: string; children: ReactNode };

export function FormField({ label, error, children }: FormFieldProps) {
  return (
    <View className="gap-2">
      <Text variant="subtitle">{label}</Text>
      {children}
      {error && (
        <Text accessibilityRole="alert" className="!text-red-700 dark:!text-red-300">
          {error}
        </Text>
      )}
    </View>
  );
}
