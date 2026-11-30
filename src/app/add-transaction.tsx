import { router } from 'expo-router';
import { Button, Screen, Text } from '@/components/ui';

export default function AddTransaction() {
  return (
    <Screen scroll edges={['left', 'right', 'bottom']}>
      <Text variant="title" accessibilityRole="header">
        Add Transaction (coming in Step 4)
      </Text>
      <Button
        label="Close"
        onPress={() => {
          if (router.canDismiss()) {
            router.dismiss();
          } else {
            router.replace('/');
          }
        }}
      />
    </Screen>
  );
}
