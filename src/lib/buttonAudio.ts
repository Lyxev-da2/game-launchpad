type ExtendedWindow = Window &
  typeof globalThis & {
    webkitAudioContext?: new () => AudioContext;
  };

let audioContext: AudioContext | null = null;
let cachedNoise: AudioBuffer | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;

  const AudioContextClass =
    window.AudioContext ??
    (window as ExtendedWindow).webkitAudioContext;

  if (!AudioContextClass) return null;

  if (!audioContext) {
    try {
      audioContext = new AudioContextClass();
    } catch {
      return null;
    }
  }

  if (audioContext.state === "suspended") {
    void audioContext.resume().catch(() => undefined);
  }

  return audioContext;
}

function getNoise(context: AudioContext): AudioBuffer {
  if (cachedNoise) return cachedNoise;

  const duration = 0.12;
  const buffer = context.createBuffer(
    1,
    Math.floor(context.sampleRate * duration),
    context.sampleRate,
  );
  const channel = buffer.getChannelData(0);

  for (let i = 0; i < channel.length; i += 1) {
    const envelope = 1 - i / channel.length;
    channel[i] = (Math.random() * 2 - 1) * envelope;
  }

  cachedNoise = buffer;
  return buffer;
}

function playNoiseTick(
  context: AudioContext,
  start: number,
  duration: number,
  frequency: number,
  volume: number,
  type: BiquadFilterType = "bandpass",
): void {
  const source = context.createBufferSource();
  const filter = context.createBiquadFilter();
  const gain = context.createGain();

  source.buffer = getNoise(context);
  filter.type = type;
  filter.frequency.setValueAtTime(frequency, start);
  filter.Q.setValueAtTime(0.85, start);

  gain.gain.setValueAtTime(0.0001, start);
  gain.gain.exponentialRampToValueAtTime(volume, start + 0.004);
  gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);

  source.connect(filter);
  filter.connect(gain);
  gain.connect(context.destination);
  source.start(start);
  source.stop(start + duration + 0.01);
}

/** The soft compression of the mechanism as the cap travels downward. */
export function playPressSound(): void {
  const context = getAudioContext();
  if (!context) return;

  const now = context.currentTime;
  const oscillator = context.createOscillator();
  const oscillatorGain = context.createGain();

  oscillator.type = "sine";
  oscillator.frequency.setValueAtTime(165, now);
  oscillator.frequency.exponentialRampToValueAtTime(72, now + 0.09);

  oscillatorGain.gain.setValueAtTime(0.0001, now);
  oscillatorGain.gain.exponentialRampToValueAtTime(0.11, now + 0.008);
  oscillatorGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.16);

  oscillator.connect(oscillatorGain);
  oscillatorGain.connect(context.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.18);

  playNoiseTick(context, now, 0.055, 720, 0.032, "lowpass");
}

/** A crunchy, compact release that lands with the visual pop. */
export function playReleaseSound(): void {
  const context = getAudioContext();
  if (!context) return;

  const now = context.currentTime;
  const oscillator = context.createOscillator();
  const oscillatorGain = context.createGain();

  oscillator.type = "triangle";
  oscillator.frequency.setValueAtTime(560, now);
  oscillator.frequency.exponentialRampToValueAtTime(240, now + 0.045);

  oscillatorGain.gain.setValueAtTime(0.0001, now);
  oscillatorGain.gain.exponentialRampToValueAtTime(0.065, now + 0.003);
  oscillatorGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);

  oscillator.connect(oscillatorGain);
  oscillatorGain.connect(context.destination);
  oscillator.start(now);
  oscillator.stop(now + 0.1);

  playNoiseTick(context, now, 0.028, 2050, 0.042, "bandpass");
  playNoiseTick(context, now + 0.006, 0.045, 380, 0.025, "lowpass");

  // Crisp, subtle twin-note golden coin chime behind the mechanical pop.
  const pitchJitter = 0.985 + Math.random() * 0.03;
  const playChime = (freq: number, delay: number, peak: number, dur: number) => {
    const osc = context.createOscillator();
    const gain = context.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(freq * pitchJitter, now + delay);
    gain.gain.setValueAtTime(0.0001, now + delay);
    gain.gain.exponentialRampToValueAtTime(peak, now + delay + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + delay + dur);
    osc.connect(gain);
    gain.connect(context.destination);
    osc.start(now + delay);
    osc.stop(now + delay + dur + 0.01);
  };

  playChime(987.77, 0.008, 0.038, 0.14); // B5
  playChime(1318.51, 0.048, 0.046, 0.26); // E6
}
