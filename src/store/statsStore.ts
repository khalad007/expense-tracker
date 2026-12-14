import { create } from 'zustand';
import type { TransactionType } from '@/db/schema';
import type { DateRange, DatePreset } from '@/lib/dates';

export type StatsPreset = Extract<
  DatePreset,
  'month' | 'lastMonth' | '3months' | '6months' | 'year'
>;
type Selection = { preset: StatsPreset } | { preset: 'custom'; range: DateRange };

type StatsStore = {
  selection: Selection;
  type: TransactionType;
  currency?: string;
  setSelection: (selection: Selection) => void;
  setType: (type: TransactionType) => void;
  setCurrency: (currency: string) => void;
};

export const useStatsStore = create<StatsStore>((set) => ({
  selection: { preset: 'month' },
  type: 'expense',
  setSelection: (selection) => set({ selection }),
  setType: (type) => set({ type }),
  setCurrency: (currency) => set({ currency }),
}));
