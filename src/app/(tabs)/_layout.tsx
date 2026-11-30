import Ionicons from '@expo/vector-icons/Ionicons';
import { Tabs } from 'expo-router';
import { useTheme } from '@/hooks/useTheme';

const tabs = [
  { name: 'index', title: 'Home', icon: 'home' },
  { name: 'transactions', title: 'Transactions', icon: 'list' },
  { name: 'stats', title: 'Stats', icon: 'pie-chart' },
  { name: 'settings', title: 'Settings', icon: 'settings' },
] as const;

export default function TabsLayout() {
  const { colors } = useTheme();
  return (
    <Tabs
      screenOptions={{
        headerStyle: { backgroundColor: colors.surface },
        headerTintColor: colors.text,
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.border },
        tabBarActiveTintColor: colors.primary,
        tabBarInactiveTintColor: colors.mutedText,
      }}
    >
      {tabs.map(({ name, title, icon }) => (
        <Tabs.Screen
          key={name}
          name={name}
          options={{
            title,
            tabBarIcon: ({ focused, size }) => (
              <Ionicons
                name={icon}
                color={focused ? colors.primary : colors.mutedText}
                size={size}
              />
            ),
          }}
        />
      ))}
    </Tabs>
  );
}
