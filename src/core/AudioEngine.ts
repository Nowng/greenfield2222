/**
 * AudioEngine — 100% procedural Web Audio.
 *
 * Design decisions:
 *  - No audio files at all: BGM is a step-sequenced synth loop, SFX are
 *    short synthesized envelopes. Zero downloads, works offline, and the
 *    "熱血電子" style maps naturally to square/saw leads + noise hits.
 *  - Three mixer buses: master -> destination, music -> master, sfx -> master.
 *    Volume controls map onto bus gains; a compressor on master keeps the
 *    mix from clipping when many SFX fire at once.
 *  - AudioContext is created lazily on first user gesture (browser policy).
 *  - The context factory is injectable so unit tests can run with a mock.
 */

export type SfxName =
  | 'shoot'
  | 'explode'
  | 'pickup'
  | 'shield'
  | 'upgrade'
  | 'warning'
  | 'bossSkill'
  | 'bomb'
  | 'phase';

export type BgmVariant = 'menu' | 'level' | 'boss';

export interface VolumeSettings {
  master: number;
  music: number;
  sfx: number;
}

const clamp01 = (v: number) => Math.min(1, Math.max(0, v));

/** Per-variant music seeds: tempo (BPM), root note, scale, lead pattern. */
interface BgmSpec {
  bpm: number;
  root: number; // MIDI note
  scale: number[]; // semitone offsets
  bassPattern: number[]; // scale-degree indices, -1 = rest
  leadPattern: number[]; // scale-degree indices (octave up), -1 = rest
  wave: OscillatorType;
}

const SCALES = {
  minorPent: [0, 3, 5, 7, 10],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
};

const BGM_SPECS: Record<BgmVariant, BgmSpec> = {
  // Menu: calm, sparse, mid-tempo.
  menu: {
    bpm: 100,
    root: 45, // A2
    scale: SCALES.minorPent,
    bassPattern: [0, -1, 2, -1, 0, -1, 3, -1],
    leadPattern: [4, -1, -1, 3, -1, 2, -1, -1, 4, -1, 3, -1, 2, -1, -1, -1],
    wave: 'triangle',
  },
  // Level: driving 140 BPM dorian, urgent but not boss-level.
  level: {
    bpm: 140,
    root: 43, // G2
    scale: SCALES.dorian,
    bassPattern: [0, 0, -1, 0, 2, -1, 1, -1],
    leadPattern: [4, 5, 4, 2, 4, -1, 5, 6, 4, 5, 4, 2, 1, -1, 2, -1],
    wave: 'square',
  },
  // Boss: 160 BPM phrygian, darker and denser.
  boss: {
    bpm: 160,
    root: 41, // F2
    scale: SCALES.phrygian,
    bassPattern: [0, 0, 1, 0, 0, 0, 4, 3],
    leadPattern: [6, 5, 6, 4, 6, 5, 4, 2, 4, 2, 1, 2, 0, -1, 1, -1],
    wave: 'sawtooth',
  },
};

const midiToFreq = (m: number) => 440 * Math.pow(2, (m - 69) / 12);

export class AudioEngine {
  private ctx: AudioContext | null = null;
  private masterGain!: GainNode;
  private musicGain!: GainNode;
  private sfxGain!: GainNode;

  private volumes: VolumeSettings = { master: 0.8, music: 0.6, sfx: 0.8 };

  private bgmTimer: number | null = null;
  private bgmStep = 0;
  private currentVariant: BgmVariant | null = null;

  constructor(private ctxFactory: () => AudioContext = () => new AudioContext()) {}

  /** Lazily build the graph. Safe to call multiple times. */
  private ensureContext(): AudioContext {
    if (!this.ctx) {
      this.ctx = this.ctxFactory();
      const comp = this.ctx.createDynamicsCompressor();
      comp.connect(this.ctx.destination);

      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.volumes.master;
      this.masterGain.connect(comp);

      this.musicGain = this.ctx.createGain();
      this.musicGain.gain.value = this.volumes.music;
      this.musicGain.connect(this.masterGain);

      this.sfxGain = this.ctx.createGain();
      this.sfxGain.gain.value = this.volumes.sfx;
      this.sfxGain.connect(this.masterGain);
    }
    return this.ctx;
  }

  /** Call from a user gesture (pointerdown/keydown) to satisfy autoplay policy. */
  ensureStarted(): void {
    const ctx = this.ensureContext();
    if (ctx.state === 'suspended') void ctx.resume();
  }

  get context(): AudioContext | null {
    return this.ctx;
  }

  get currentBgm(): BgmVariant | null {
    return this.currentVariant;
  }

  getVolumes(): VolumeSettings {
    return { ...this.volumes };
  }

  setMasterVolume(v: number): void {
    this.volumes.master = clamp01(v);
    if (this.masterGain) this.masterGain.gain.value = this.volumes.master;
  }

  setMusicVolume(v: number): void {
    this.volumes.music = clamp01(v);
    if (this.musicGain) this.musicGain.gain.value = this.volumes.music;
  }

  setSfxVolume(v: number): void {
    this.volumes.sfx = clamp01(v);
    if (this.sfxGain) this.sfxGain.gain.value = this.volumes.sfx;
  }

  /* ------------------------------- BGM ------------------------------- */

  playBgm(variant: BgmVariant): void {
    if (this.currentVariant === variant) return; // idempotent
    this.stopBgm();
    this.currentVariant = variant;
    this.bgmStep = 0;
    this.ensureStarted();
    // Schedule steps with a simple interval; each step fires one note.
    const spec = BGM_SPECS[variant];
    const stepMs = (60 / spec.bpm / 2) * 1000; // 8th notes
    this.bgmTimer = setInterval(() => this.scheduleBgmStep(spec), stepMs);
  }

  stopBgm(): void {
    if (this.bgmTimer !== null) {
      clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
    this.currentVariant = null;
  }

  private scheduleBgmStep(spec: BgmSpec): void {
    const ctx = this.ctx;
    if (!ctx || ctx.state !== 'running') return;
    const t = ctx.currentTime;
    const step = this.bgmStep;

    // Bass: every step, low triangle blip.
    const bassDeg = spec.bassPattern[step % spec.bassPattern.length];
    if (bassDeg >= 0) {
      const midi = spec.root + spec.scale[bassDeg % spec.scale.length];
      this.playTone(midiToFreq(midi), t, 0.22, 'triangle', 0.16, this.musicGain);
    }
    // Lead: 16-step pattern, one octave up, short pluck.
    const leadDeg = spec.leadPattern[step % spec.leadPattern.length];
    if (leadDeg >= 0) {
      const midi = spec.root + 12 + spec.scale[leadDeg % spec.scale.length];
      this.playTone(midiToFreq(midi), t, 0.12, spec.wave, 0.07, this.musicGain);
    }
    // Hi-hat noise on every other step for drive.
    if (step % 2 === 0) this.playNoise(t, 0.03, 0.05, this.musicGain);

    this.bgmStep++;
  }

  /* ------------------------------- SFX ------------------------------- */

  playSfx(name: SfxName): void {
    const ctx = this.ensureContext();
    if (ctx.state !== 'running') return;
    const t = ctx.currentTime;
    switch (name) {
      case 'shoot':
        // Short descending square blip; throttled by caller.
        this.playTone(880, t, 0.06, 'square', 0.05, this.sfxGain, 440);
        break;
      case 'explode':
        this.playNoise(t, 0.35, 0.3, this.sfxGain, 900);
        this.playTone(120, t, 0.3, 'sawtooth', 0.18, this.sfxGain, 40);
        break;
      case 'pickup':
        this.playTone(660, t, 0.07, 'sine', 0.12, this.sfxGain, 990);
        this.playTone(990, t + 0.07, 0.09, 'sine', 0.12, this.sfxGain, 1320);
        break;
      case 'shield':
        this.playTone(320, t, 0.18, 'sine', 0.14, this.sfxGain, 640);
        break;
      case 'upgrade':
        this.playTone(523, t, 0.08, 'square', 0.1, this.sfxGain);
        this.playTone(659, t + 0.08, 0.08, 'square', 0.1, this.sfxGain);
        this.playTone(784, t + 0.16, 0.12, 'square', 0.12, this.sfxGain);
        break;
      case 'warning':
        this.playTone(740, t, 0.15, 'sawtooth', 0.14, this.sfxGain, 700);
        this.playTone(740, t + 0.2, 0.15, 'sawtooth', 0.14, this.sfxGain, 700);
        break;
      case 'bossSkill':
        this.playNoise(t, 0.5, 0.25, this.sfxGain, 400);
        this.playTone(80, t, 0.5, 'sawtooth', 0.2, this.sfxGain, 50);
        break;
      case 'bomb':
        this.playNoise(t, 0.8, 0.4, this.sfxGain, 1200);
        this.playTone(60, t, 0.8, 'sine', 0.3, this.sfxGain, 30);
        break;
      case 'phase':
        this.playTone(220, t, 0.25, 'sawtooth', 0.16, this.sfxGain, 880);
        break;
    }
  }

  /* --------------------------- synth helpers -------------------------- */

  private playTone(
    freq: number,
    when: number,
    dur: number,
    type: OscillatorType,
    gain: number,
    dest: AudioNode,
    slideTo?: number,
  ): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, when);
    if (slideTo !== undefined) osc.frequency.exponentialRampToValueAtTime(Math.max(1, slideTo), when + dur);

    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, when);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    osc.connect(g);
    g.connect(dest);
    osc.start(when);
    osc.stop(when + dur + 0.02);
  }

  private playNoise(when: number, dur: number, gain: number, dest: AudioNode, lowpass = 2000): void {
    const ctx = this.ctx!;
    const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
    const buffer = ctx.createBuffer(1, len, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;

    const src = ctx.createBufferSource();
    src.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(lowpass, when);

    const g = ctx.createGain();
    g.gain.setValueAtTime(gain, when);
    g.gain.exponentialRampToValueAtTime(0.0001, when + dur);

    src.connect(filter);
    filter.connect(g);
    g.connect(dest);
    src.start(when);
    src.stop(when + dur + 0.02);
  }
}

/** Shared engine instance. */
export const audio = new AudioEngine();