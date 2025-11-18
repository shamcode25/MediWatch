import { create } from 'zustand';
import type { AppSettings } from '../types/settings';

export type DateRangeOption = '1h' | '4h' | '24h' | '7d';

interface UserInfo {
  name: string;
  role: string;
}

interface AppState {
  dateRange: DateRangeOption;
  realtime: boolean;
  user: UserInfo;
  settings: AppSettings;
  setDateRange: (range: DateRangeOption) => void;
  toggleRealtime: () => void;
  setRealtime: (value: boolean) => void;
  setSettings: (settings: Partial<AppSettings>) => void;
}

const defaultSettings: AppSettings = {
  realtime_enabled: true,
  critical_alert_sound: true,
  theme: 'light',
  default_ward: 'ALL',
  default_time_range: '24h',
};

export const useAppStore = create<AppState>((set) => ({
  dateRange: '24h',
  realtime: true,
  user: { name: 'Nurse Olivia', role: 'Clinical Analyst' },
  settings: defaultSettings,
  setDateRange: (range) => set({ dateRange: range }),
  toggleRealtime: () => set((state) => ({ realtime: !state.realtime })),
  setRealtime: (value) => set({ realtime: value }),
  setSettings: (settings) =>
    set((state) => ({ settings: { ...state.settings, ...settings } })),
}));
