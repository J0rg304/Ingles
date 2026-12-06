let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!AudioCtx) return null;

  if (!sharedAudioCtx) {
    sharedAudioCtx = new AudioCtx();
  }
  if (sharedAudioCtx.state === "suspended") {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

function playTone(
  frequency: number,
  startOffset: number,
  duration: number,
  type: OscillatorType = "sine",
  gainPeak = 0.08
): void {
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime + startOffset;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(frequency, now);

    gain.gain.setValueAtTime(0.001, now);
    gain.gain.exponentialRampToValueAtTime(gainPeak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(now);
    osc.stop(now + duration + 0.02);
  } catch {
    // Ignore browser autoplay or Web Audio restrictions
  }
}

export function playSuccessChime(enabled = true): void {
  if (!enabled) return;
  playTone(523.25, 0, 0.14, "sine", 0.07); // C5
  playTone(659.25, 0.09, 0.18, "sine", 0.07); // E5
}

export function playErrorTone(enabled = true): void {
  if (!enabled) return;
  playTone(260, 0, 0.14, "triangle", 0.06);
  playTone(210, 0.11, 0.18, "triangle", 0.05);
}

export function playLevelComplete(enabled = true): void {
  if (!enabled) return;
  playTone(523.25, 0, 0.14, "sine", 0.065); // C5
  playTone(659.25, 0.09, 0.14, "sine", 0.065); // E5
  playTone(783.99, 0.18, 0.16, "sine", 0.065); // G5
  playTone(1046.5, 0.28, 0.28, "sine", 0.075); // C6
}
