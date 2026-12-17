import '../../global.css';
import { useSettingsStore, hydrateSettings } from '@/store/settingsStore';
import { colorScheme } from 'nativewind';

import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useMigrations } from 'drizzle-orm/expo-sqlite/migrator';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useLayoutEffect, useEffect, useState, type ReactNode } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { Screen, Text } from '@/components/ui';
import { initializeDatabase, type Database } from '@/db/client';
import { seedDatabase } from '@/db/seed';
import { useTheme } from '@/hooks/useTheme';
import migrations from '@/migrations';

export const unstable_settings = { anchor: '(tabs)' };

const queryClient = new QueryClient({
  defaultOptions: {
    queries: { networkMode: 'always' },
    mutations: { networkMode: 'always' },
  },
});

type StartupState<T> =
  { status: 'pending' } | { status: 'ready'; value: T } | { status: 'failed'; error: unknown };

function StartupMessage({ message, failed = false }: { message: string; failed?: boolean }) {
  const { colors } = useTheme();

  return (
    <Screen>
      <View className="flex-1 items-center justify-center gap-3">
        {!failed && (
          <ActivityIndicator color={Platform.OS === 'web' ? undefined : colors.primary} />
        )}
        <Text accessibilityRole={failed ? 'alert' : undefined} className="text-center">
          {message}
        </Text>
      </View>
    </Screen>
  );
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : String(error);
}

function MigrateDatabase({ db, children }: { db: Database; children: ReactNode }) {
  // Drizzle RC still declares the old journal field, but reads the generated migration map.
  const { success, error } = useMigrations(db, { ...migrations, journal: { entries: [] } });
  const [seed, setSeed] = useState<StartupState<void>>({ status: 'pending' });

  useEffect(() => {
    if (!success) return;

    let active = true;
    Promise.resolve()
      .then(() => {
        if (active) {
          seedDatabase(db);
          return hydrateSettings();
        }
      })
      .then(
        () => {
          if (active) setSeed({ status: 'ready', value: undefined });
        },
        (error: unknown) => {
          if (active) setSeed({ status: 'failed', error });
        },
      );
    return () => {
      active = false;
    };
  }, [db, success]);

  if (error) return <StartupMessage failed message={`Migration failed: ${errorMessage(error)}`} />;
  if (seed.status === 'failed') {
    return (
      <StartupMessage failed message={`Database seeding failed: ${errorMessage(seed.error)}`} />
    );
  }
  if (!success || seed.status !== 'ready') {
    return <StartupMessage message="Preparing the database…" />;
  }
  return children;
}

function DatabaseGate({ children }: { children: ReactNode }) {
  const [startup, setStartup] = useState<StartupState<Database>>({ status: 'pending' });

  useEffect(() => {
    let active = true;
    Promise.resolve()
      .then(initializeDatabase)
      .then(
        (db) => {
          if (active) setStartup({ status: 'ready', value: db });
        },
        (error: unknown) => {
          if (active) setStartup({ status: 'failed', error });
        },
      );
    return () => {
      active = false;
    };
  }, []);

  if (startup.status === 'failed') {
    return (
      <StartupMessage
        failed
        message={`Could not open the database: ${errorMessage(startup.error)}`}
      />
    );
  }
  if (startup.status === 'pending') return <StartupMessage message="Opening the database…" />;
  return <MigrateDatabase db={startup.value}>{children}</MigrateDatabase>;
}

export default function RootLayout() {
  const { colors, isDark } = useTheme();
  const baseTheme = isDark ? DarkTheme : DefaultTheme;

  const mode = useSettingsStore((s) => s.themeMode);
  useLayoutEffect(() => {
    if (Platform.OS === 'web') document.documentElement.classList.toggle('dark', isDark);
    else colorScheme.set(mode);
  }, [mode, isDark]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <ThemeProvider
        value={{
          ...baseTheme,
          colors: {
            ...baseTheme.colors,
            background: colors.background,
            card: colors.surface,
            text: colors.text,
            primary: colors.primary,
            border: colors.border,
            notification: colors.expense,
          },
        }}
      >
        <StatusBar style={isDark ? 'light' : 'dark'} />
        <QueryClientProvider client={queryClient}>
          <DatabaseGate>
            <Stack
              screenOptions={{
                headerStyle: { backgroundColor: colors.surface },
                headerTintColor: colors.text,
                contentStyle: { backgroundColor: colors.background },
              }}
            >
              <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
              <Stack.Screen
                name="settings/import"
                options={{ presentation: 'modal', title: 'Import transactions' }}
              />
              <Stack.Screen
                name="settings/export"
                options={{ presentation: 'modal', title: 'Export transactions' }}
              />
              <Stack.Screen
                name="budgets/edit"
                options={{ presentation: 'modal', title: 'Add budget' }}
              />
              <Stack.Screen
                name="add-transaction"
                options={{ presentation: 'modal', title: 'Add Transaction' }}
              />
            </Stack>
          </DatabaseGate>
        </QueryClientProvider>
      </ThemeProvider>
    </GestureHandlerRootView>
  );
}
