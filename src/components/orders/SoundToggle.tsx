"use client";

import { FormControlLabel, Switch } from "@mui/material";
import { useHydrated } from "@/hooks/useHydrated";
import { playAlertTone } from "@/lib/alert-sound";
import { useSoundSettingsStore } from "@/stores/sound-settings.store";

/** Enables or disables order alert sounds on this device. Turning it on plays a preview chime. */
export function SoundToggle() {
  const hydrated = useHydrated();
  const enabled = useSoundSettingsStore((s) => s.soundEnabled);
  const setEnabled = useSoundSettingsStore((s) => s.setSoundEnabled);

  return (
    <FormControlLabel
      control={
        <Switch
          checked={hydrated && enabled}
          disabled={!hydrated}
          onChange={(_, checked) => {
            setEnabled(checked);
            if (checked) void playAlertTone("new");
          }}
          color="primary"
        />
      }
      label="Sound alerts"
      sx={{ m: 0, "& .MuiFormControlLabel-label": { fontSize: "0.875rem", fontWeight: 600, color: "#5A301F" } }}
    />
  );
}
