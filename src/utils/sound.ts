export type SoundKind = 'tap' | 'open' | 'success';

let audioCtx: AudioContext | null = null;

function getContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  if (!audioCtx) {
    const Ctx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (Ctx) {
      audioCtx = new Ctx();
    }
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume().catch(() => {});
  }
  return audioCtx;
}

function playSoftNote(
  ctx: AudioContext,
  freq: number,
  startOffset: number,
  duration: number,
  peakGain: number
): void {
  const start = ctx.currentTime + startOffset;
  const osc = ctx.createOscillator();
  const harmonic = ctx.createOscillator();
  const gain = ctx.createGain();
  const harmGain = ctx.createGain();

  osc.type = 'sine';
  osc.frequency.setValueAtTime(freq, start);

  harmonic.type = 'sine';
  harmonic.frequency.setValueAtTime(freq * 2, start);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.linearRampToValueAtTime(peakGain, start + 0.008);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  harmGain.gain.setValueAtTime(0.0001, start);
  harmGain.gain.linearRampToValueAtTime(peakGain * 0.25, start + 0.006);
  harmGain.gain.exponentialRampToValueAtTime(0.0001, start + duration * 0.75);

  osc.connect(gain);
  harmonic.connect(harmGain);
  gain.connect(ctx.destination);
  harmGain.connect(ctx.destination);

  osc.start(start);
  harmonic.start(start);
  osc.stop(start + duration + 0.02);
  harmonic.stop(start + duration + 0.02);
}

/** Compulsory touch feedback sound across the entire app (no mute option). */
export function playTouchSound(kind: SoundKind = 'tap'): void {
  const ctx = getContext();
  if (!ctx) return;

  try {
    if (kind === 'tap') {
      // Sweet, delicate water-kalimba bell droplet (C6 + soft E6 shimmer)
      playSoftNote(ctx, 1046.5, 0, 0.095, 0.036);
      playSoftNote(ctx, 1318.51, 0.018, 0.085, 0.02);
    } else if (kind === 'open') {
      // Silky ascending two-note crystal chime (G5 -> C6)
      playSoftNote(ctx, 783.99, 0, 0.11, 0.034);
      playSoftNote(ctx, 1046.5, 0.045, 0.14, 0.036);
    } else {
      // Warm harmonic 3-note triad chime (C6 -> E6 -> G6)
      playSoftNote(ctx, 1046.5, 0, 0.12, 0.032);
      playSoftNote(ctx, 1318.51, 0.045, 0.13, 0.028);
      playSoftNote(ctx, 1567.98, 0.09, 0.18, 0.028);
    }
  } catch {
    // ignore Web Audio playback errors
  }
}
