import { create } from 'zustand';
import { startOfMonth } from '@/lib/dates';

type DashboardStore = {
  month: number | null;
  moveMonth: (offset: -1 | 1) => void;
  goToToday: () => void;
};

export const useDashboardStore = create<DashboardStore>((set) => ({
  month: null,
  moveMonth: (offset) =>
    set(({ month }) => {
      const now = startOfMonth(new Date());
      const selected = month === null ? now : new Date(month);
      const target = new Date(selected.getFullYear(), selected.getMonth() + offset, 1).getTime();
      return { month: target >= now.getTime() ? null : target };
    }),
  goToToday: () => set({ month: null }),
}));
