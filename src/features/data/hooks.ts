import { create } from 'zustand';
import { useQueryClient } from '@tanstack/react-query';
import { hydrateSettings } from '@/store/settingsStore';
import { useDashboardStore } from '@/store/dashboardStore';
import { useStatsStore } from '@/store/statsStore';

// A different ledger invalidates any local search and ID filters.
export const useLedgerRevision = create<number>(() => 0);
export function useRefreshData() {
  const client = useQueryClient();
  return async (replaced: boolean) => {
    if (replaced) {
      await hydrateSettings();
      useDashboardStore.getState().goToToday();
      useStatsStore.setState({ ...useStatsStore.getInitialState(), currency: undefined });
      client.removeQueries({ type: 'inactive' });
      useLedgerRevision.setState((n) => n + 1);
    }
    await client.invalidateQueries();
  };
}
// Let the busy indicator paint before a synchronous SQLite transaction.
export const beforeWrite = () => new Promise<void>((resolve) => setTimeout(resolve, 60));
