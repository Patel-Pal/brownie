"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

interface SoundSettingsState {
  soundEnabled: boolean;
  setSoundEnabled: (enabled: boolean) => void;
}

/** Per-device alert sound preference (kitchen and waiter dashboards). */
export const useSoundSettingsStore = create<SoundSettingsState>()(
  persist(
    (set) => ({
      soundEnabled: true,
      setSoundEnabled: (enabled) => set({ soundEnabled: enabled }),
    }),
    {
      name: "bb-sound-settings",
      storage: createJSONStorage(() => localStorage),
    }
  )
);
