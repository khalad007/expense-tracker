import type { ReactNode } from 'react';
import { ScrollView, View, type ScrollViewProps } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';

type ScreenProps = {
  children: ReactNode;
  scroll?: boolean;
  edges?: readonly Edge[];
  overlay?: ReactNode;
  refreshControl?: ScrollViewProps['refreshControl'];
};

export function Screen({ children, scroll = false, edges, overlay, refreshControl }: ScreenProps) {
  return (
    <View className="flex-1 bg-slate-50 dark:bg-slate-950">
      <SafeAreaView style={{ flex: 1 }} edges={edges}>
        {scroll ? (
          <ScrollView className="flex-1" refreshControl={refreshControl}>
            <View className={overlay ? 'gap-4 px-5 pb-24 pt-5' : 'gap-4 p-5'}>{children}</View>
          </ScrollView>
        ) : (
          <View className="flex-1 gap-4 p-5">{children}</View>
        )}
        {overlay}
      </SafeAreaView>
    </View>
  );
}
