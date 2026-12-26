// Short Web Audio tones. No sound files. Fails silently if audio is blocked.

export type ToneKind = "select" | "word" | "perfect" | "dump" | "miss" | "level";

let ctx: AudioContext | null = null;

function audioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const Ctor = window.AudioContext || (window as Window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctor) return null;
  if (!ctx) ctx = new Ctor();
  return ctx;
}

export function unlockAudio(): void {
  const audio = audioContext();
  if (!audio) return;
  if (audio.state === "suspended") {
    void audio.resume();
  }
}

function beep(frequency: number, duration: number, type: OscillatorType, gainValue: number) {
  const audio = audioContext();
  if (!audio) return;
  try {
    const osc = audio.createOscillator();
    const gain = audio.createGain();
    osc.type = type;
    osc.frequency.value = frequency;
    gain.gain.value = gainValue;
    osc.connect(gain);
    gain.connect(audio.destination);
    const now = audio.currentTime;
    gain.gain.setValueAtTime(gainValue, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.start(now);
    osc.stop(now + duration);
  } catch {
    // Audio is optional.
  }
}

export function playTone(kind: ToneKind): void {
  unlockAudio();
  if (kind === "select") beep(520, 0.06, "triangle", 0.04);
  else if (kind === "word") beep(660, 0.1, "sine", 0.06);
  else if (kind === "perfect") {
    beep(740, 0.12, "sine", 0.07);
    beep(980, 0.16, "sine", 0.05);
  } else if (kind === "dump") beep(420, 0.1, "triangle", 0.05);
  else if (kind === "miss") beep(180, 0.18, "sawtooth", 0.05);
  else if (kind === "level") {
    beep(600, 0.1, "square", 0.04);
    beep(800, 0.14, "square", 0.04);
  }
}
