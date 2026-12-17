import { useMutation } from '@tanstack/react-query';
import { set } from '@/features/settings/repository';
import type { Settings, SettingKey } from '@/features/settings/settings';
import { hydrateSettings, useSettingsStore } from '@/store/settingsStore';

export const useSettings = useSettingsStore;
export function useSetSetting() {
  return useMutation({
    mutationFn: ({
      key,
      value,
    }: { [K in SettingKey]: { key: K; value: Settings[K] } }[SettingKey]) => set(key, value),
    onSuccess: hydrateSettings,
  });
}
