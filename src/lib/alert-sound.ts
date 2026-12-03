"use client";

export type AlertTone = "new" | "ready";

let audioContext: AudioContext | null = null;

/**
 * Plays a short synthesized chime using the Web Audio API (no audio file needed).
 * Browsers only allow audio after a user gesture; the sound toggle is that gesture.
 */
export async function playAlertTone(tone: AlertTone = "new"): Promise<void> {
  if (typeof window === "undefined") return;
  const AudioCtor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtor) return;

  audioContext ??= new AudioCtor();
  const ctx = audioContext;
  if (ctx.state === "suspended") {
    await ctx.resume().catch(() => undefined);
  }

  const notes = tone === "ready" ? [660, 880] : [880, 880, 1100];
  const start = ctx.currentTime;
  notes.forEach((frequency, index) => {
    const oscillator = ctx.createOscillator();
    const gain = ctx.createGain();
    const at = start + index * 0.22;
    oscillator.type = "sine";
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, at);
    gain.gain.exponentialRampToValueAtTime(0.25, at + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.18);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(at);
    oscillator.stop(at + 0.2);
  });
}
