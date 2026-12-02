import type { Settings } from "../storage";

type ExtendedWindow = Window & {
  webkitAudioContext?: typeof AudioContext;
};

class AudioEngine {
  private context: AudioContext | null = null;
  private master: GainNode | null = null;
  private settings: Settings = { soundEffects: true, bgm: true };
  private bgmTimer: number | null = null;
  private bgmStep = 0;

  configure(settings: Settings): void {
    this.settings = settings;
    if (!settings.bgm) {
      this.stopBgm();
    } else if (this.context) {
      this.startBgm();
    }
  }

  unlock(): void {
    const context = this.ensureContext();
    if (!context) {
      return;
    }
    if (context.state === "suspended") {
      void context.resume();
    }
    if (this.settings.bgm) {
      this.startBgm();
    }
  }

  private ensureContext(): AudioContext | null {
    if (this.context) {
      return this.context;
    }
    const extended = window as ExtendedWindow;
    const ContextClass = window.AudioContext ?? extended.webkitAudioContext;
    if (!ContextClass) {
      return null;
    }
    try {
      this.context = new ContextClass();
      this.master = this.context.createGain();
      this.master.gain.value = 0.9;
      this.master.connect(this.context.destination);
      return this.context;
    } catch {
      return null;
    }
  }

  private tone(
    frequency: number,
    duration: number,
    type: OscillatorType = "sine",
    gain = 0.12,
    delay = 0,
    slideTo?: number,
  ): void {
    const context = this.context;
    const master = this.master;
    if (!context || !master) {
      return;
    }
    const start = context.currentTime + delay;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    if (slideTo !== undefined) {
      oscillator.frequency.exponentialRampToValueAtTime(
        Math.max(20, slideTo),
        start + duration,
      );
    }
    envelope.gain.setValueAtTime(0.0001, start);
    envelope.gain.exponentialRampToValueAtTime(gain, start + 0.015);
    envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
    oscillator.connect(envelope);
    envelope.connect(master);
    oscillator.start(start);
    oscillator.stop(start + duration + 0.05);
  }

  private noise(duration: number, gain: number): void {
    const context = this.context;
    const master = this.master;
    if (!context || !master) {
      return;
    }
    const frames = Math.floor(context.sampleRate * duration);
    const buffer = context.createBuffer(1, frames, context.sampleRate);
    const data = buffer.getChannelData(0);
    for (let index = 0; index < frames; index += 1) {
      data[index] = (Math.random() * 2 - 1) * (1 - index / frames);
    }
    const source = context.createBufferSource();
    source.buffer = buffer;
    const filter = context.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.value = 1800;
    const envelope = context.createGain();
    envelope.gain.value = gain;
    source.connect(filter);
    filter.connect(envelope);
    envelope.connect(master);
    source.start();
  }

  private ensureSound(): AudioContext | null {
    if (!this.settings.soundEffects) {
      return null;
    }
    const context = this.ensureContext();
    if (context && context.state === "suspended") {
      void context.resume();
    }
    return context;
  }

  click(): void {
    if (!this.ensureSound()) {
      return;
    }
    this.tone(520, 0.05, "square", 0.035);
  }

  start(): void {
    if (!this.ensureSound()) {
      return;
    }
    this.tone(392, 0.09, "triangle", 0.09);
    this.tone(523.25, 0.12, "triangle", 0.08, 0.08);
    this.tone(659.25, 0.16, "triangle", 0.07, 0.16);
  }

  correct(): void {
    if (!this.ensureSound()) {
      return;
    }
    this.tone(659.25, 0.09, "sine", 0.1);
    this.tone(987.77, 0.14, "sine", 0.08, 0.07);
  }

  wrong(): void {
    if (!this.ensureSound()) {
      return;
    }
    this.tone(220, 0.22, "sawtooth", 0.07, 0, 110);
  }

  tick(): void {
    if (!this.ensureSound()) {
      return;
    }
    this.tone(880, 0.035, "square", 0.028);
  }

  hacked(): void {
    if (!this.ensureSound()) {
      return;
    }
    this.noise(0.45, 0.09);
    this.tone(160, 0.5, "sawtooth", 0.08, 0, 55);
    this.tone(880, 0.08, "square", 0.045, 0.1, 220);
  }

  neurotic(): void {
    if (!this.ensureSound()) {
      return;
    }
    this.tone(740, 0.16, "triangle", 0.06, 0, 620);
    this.tone(700, 0.16, "triangle", 0.06, 0.18, 580);
    this.tone(660, 0.24, "triangle", 0.06, 0.36, 480);
  }

  acquitted(): void {
    if (!this.ensureSound()) {
      return;
    }
    this.tone(523.25, 0.22, "sine", 0.08, 0, 440);
    this.tone(415.3, 0.32, "sine", 0.07, 0.2, 329.63);
    this.tone(261.63, 0.45, "sine", 0.06, 0.45, 196);
  }

  clear(): void {
    if (!this.ensureSound()) {
      return;
    }
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((frequency, index) => {
      this.tone(frequency, 0.18, "triangle", 0.08, index * 0.1);
    });
  }

  timeout(): void {
    if (!this.ensureSound()) {
      return;
    }
    this.tone(392, 0.18, "square", 0.05);
    this.tone(294, 0.3, "square", 0.05, 0.16, 196);
  }

  playOutcome(presentationKey: string): void {
    if (presentationKey === "hacked") {
      this.hacked();
      return;
    }
    if (presentationKey === "acquitted") {
      this.acquitted();
      return;
    }
    if (presentationKey === "neurotic") {
      this.neurotic();
      return;
    }
    this.wrong();
  }

  private startBgm(): void {
    if (this.bgmTimer !== null || !this.settings.bgm) {
      return;
    }
    const context = this.ensureContext();
    if (!context) {
      return;
    }
    const notes = [261.63, 329.63, 392, 440, 523.25, 392, 329.63, 293.66];
    this.bgmStep = 0;
    const play = (): void => {
      if (!this.settings.bgm || !this.context) {
        return;
      }
      if (this.context.state === "suspended") {
        return;
      }
      const note = notes[this.bgmStep % notes.length];
      if (note !== undefined) {
        this.tone(note, 0.45, "triangle", 0.014);
        if (this.bgmStep % 4 === 0) {
          this.tone(note / 2, 0.6, "sine", 0.012);
        }
      }
      this.bgmStep += 1;
    };
    play();
    this.bgmTimer = window.setInterval(play, 480);
  }

  private stopBgm(): void {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }
}

export const audio = new AudioEngine();
