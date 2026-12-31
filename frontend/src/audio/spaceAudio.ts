/**
 * The sound of the scene, synthesised: no audio files to download.
 *
 * Everything is tuned to B flat, the note NASA measured in the pressure waves
 * around the Perseus black hole. Four beds (sub rumble, organ-like pad, plasma
 * wind, long hall) follow the camera; shockwaves and photons play on top.
 */

const ROOT = 58.27; // B flat 1
const hz = (semitones: number) => ROOT * 2 ** (semitones / 12);

// Five voices, moved by the smallest steps from chord to chord.
const CHORDS = [
  [0, 12, 19, 24, 27], // B flat minor
  [-4, 8, 15, 24, 27], // G flat
  [-7, 5, 17, 24, 32], // E flat minor
  [-5, 7, 19, 24, 26], // F suspended
];
const CHORD_SECONDS = 15;
const BELLS = [36, 39, 43, 46, 48, 51];

export interface SpaceAudio {
  /** Call about 20 times a second. `dive` -1..1 scroll momentum, `depth` 0 far .. 1 horizon. */
  tick(dive: number, depth: number): void;
  /** Gravitational wave. */
  boom(strength: number): void;
  /** Photons falling in, `seconds` until they arrive. `pan` -1..1. */
  fall(seconds: number, pan: number): void;
  setLevel(level: number, seconds: number): void;
}

function noiseBuffer(ctx: BaseAudioContext, seconds: number, brown: boolean): AudioBuffer {
  const n = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buffer.getChannelData(c);
    let last = 0;
    for (let i = 0; i < n; i++) {
      const white = Math.random() * 2 - 1;
      last = brown ? (last + 0.02 * white) / 1.02 : last * 0.86 + white * 0.14;
      d[i] = brown ? last * 3.4 : last * 1.8;
    }
    // cross-fade the seam so the loop never clicks
    const f = Math.floor(ctx.sampleRate * 0.25);
    for (let i = 0; i < f; i++) {
      const k = i / f;
      d[n - f + i] = d[n - f + i]! * (1 - k) + d[i]! * k * (1 - k) + d[0]! * k * k;
    }
  }
  return buffer;
}

/** A hall with no walls: a slow bloom, then a tail that darkens as it fades. */
function impulse(ctx: BaseAudioContext, seconds: number): AudioBuffer {
  const n = Math.floor(ctx.sampleRate * seconds);
  const buffer = ctx.createBuffer(2, n, ctx.sampleRate);
  for (let c = 0; c < 2; c++) {
    const d = buffer.getChannelData(c);
    let low = 0;
    for (let i = 0; i < n; i++) {
      const t = i / n;
      low += (Math.random() * 2 - 1 - low) * (0.5 * (1 - t) ** 2 + 0.025);
      d[i] = low * Math.min(t * 24, 1) * Math.exp(-5.2 * t);
    }
  }
  return buffer;
}

/**
 * @param phone for speakers the size of a fingernail: they play next to nothing
 * below 400 Hz, so the pad moves up an octave, the deep parts are heard through
 * their overtones, and the whole mix is louder. Also a shorter, cheaper hall.
 */
export function createSpaceAudio(ctx: BaseAudioContext, phone: boolean): SpaceAudio {
  const gain = (value: number, to: AudioNode) => {
    const g = ctx.createGain();
    g.gain.value = value;
    g.connect(to);
    return g;
  };
  const filter = (type: BiquadFilterType, frequency: number, q: number, to: AudioNode) => {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = frequency;
    f.Q.value = q;
    f.connect(to);
    return f;
  };
  const panner = (pan: number, to: AudioNode) => {
    const p = ctx.createStereoPanner();
    p.pan.value = pan;
    p.connect(to);
    return p;
  };
  const osc = (type: OscillatorType, frequency: number, to: AudioNode, detune = 0) => {
    const o = ctx.createOscillator();
    o.type = type;
    o.frequency.value = frequency;
    o.detune.value = detune;
    o.connect(to);
    o.start();
    return o;
  };
  const lfo = (rate: number, depth: number, param: AudioParam) => osc('sine', rate, gainTo(depth, param));
  const gainTo = (value: number, param: AudioParam) => {
    const g = ctx.createGain();
    g.gain.value = value;
    g.connect(param);
    return g;
  };
  const loop = (buffer: AudioBuffer, to: AudioNode, rate = 1) => {
    const s = ctx.createBufferSource();
    s.buffer = buffer;
    s.loop = true;
    s.playbackRate.value = rate;
    s.connect(to);
    s.start();
  };

  // ---- output: glue compressor, then a limiter, then the on/off fader
  const master = gain(0, ctx.destination);
  const limiter = ctx.createDynamicsCompressor();
  limiter.threshold.value = -5;
  limiter.knee.value = 2;
  limiter.ratio.value = 20;
  limiter.attack.value = 0.002;
  limiter.release.value = 0.18;
  limiter.connect(master);
  const glue = ctx.createDynamicsCompressor();
  glue.threshold.value = -12;
  glue.knee.value = 10;
  glue.ratio.value = 1.8;
  glue.attack.value = 0.03;
  glue.release.value = 0.4;
  if (phone) {
    const lift = filter('highshelf', 520, 0.7, gain(1.5, limiter));
    lift.gain.value = 7;
    glue.connect(filter('highpass', 95, 0.7, lift));
  } else glue.connect(limiter);

  const hall = ctx.createConvolver();
  hall.buffer = impulse(ctx, phone ? 3.6 : 6.5);
  hall.connect(gain(0.8, glue));
  const dry = gain(0.8, glue);
  if (phone) {
    // The ear fills in a bass note from its overtones alone.
    const grit = ctx.createWaveShaper();
    grit.curve = Float32Array.from({ length: 1025 }, (_, i) => {
      const x = (i - 512) / 512;
      return Math.tanh(x * 7) - 0.35 * Math.tanh(x * 7) ** 2;
    });
    grit.oversample = '2x';
    grit.connect(filter('highpass', 330, 0.7, filter('lowpass', 1500, 0.5, gain(0.30, limiter))));
    dry.connect(filter('lowpass', 170, 0.7, grit));
  }

  // ---- 1. rumble: what you feel. Saturated, so its overtones survive phone speakers
  const brown = noiseBuffer(ctx, 9, true);
  const rumble = gain(0.06, dry);
  const drive = ctx.createWaveShaper();
  drive.curve = Float32Array.from({ length: 513 }, (_, i) => Math.tanh(((i - 256) / 256) * 2.6));
  drive.connect(rumble);
  const rumbleTone = filter('lowpass', 95, 0.9, drive);
  loop(brown, rumbleTone, 0.8);
  lfo(0.07, 22, rumbleTone.frequency);
  const sub = gain(0.06, dry);
  const subOsc = osc('sine', hz(-12), sub);
  const subFifth = osc('sine', hz(-5), gain(0.3, sub));
  lfo(0.11, 0.025, sub.gain);

  // ---- 2. pad: slow minor chords, half organ, half distant choir
  const up = phone ? 12 : 0;
  const open = phone ? 2.3 : 1;
  const padTone = filter('lowpass', 520 * open, 0.6, dry);
  padTone.connect(gain(0.75, hall));
  const pad = gain(0.26, padTone);
  lfo(0.05, 150 * open, padTone.frequency);
  const voices = CHORDS[0]!.map((base, i) => {
    const note = base + up;
    const level = gain([0.17, 0.15, 0.12, 0.095, 0.08][i]!, panner([0, -0.3, 0.35, -0.55, 0.6][i]!, pad));
    lfo(0.06 + i * 0.023, level.gain.value * 0.35, level.gain);
    const soft = gain(0.42, level);
    return [
      osc('sawtooth', hz(note), soft, -7 - i),
      osc('sawtooth', hz(note), soft, 7 + i),
      osc('sine', hz(note), level),
      osc('sine', hz(note + 12), gain(0.5, level), 3),
    ];
  });

  // ---- 3. plasma wind: two bands of filtered noise crossing the stereo field
  const airy = noiseBuffer(ctx, 7, false);
  const wind = gain(0.06, dry);
  wind.connect(gain(0.9, hall));
  const bands = [
    { at: 340, sweep: 170, rate: 0.043, pan: -0.6 },
    { at: 820, sweep: 380, rate: 0.031, pan: 0.6 },
  ].map((b, i) => {
    const p = panner(b.pan, wind);
    lfo(b.rate * 1.7, 0.35, p.pan);
    const f = filter('bandpass', b.at, 1.5, p);
    lfo(b.rate, b.sweep, f.frequency);
    loop(airy, f, 0.7 + i * 0.25);
    return f;
  });

  let chord = 0;
  let nextChord = ctx.currentTime + CHORD_SECONDS;
  let nextBell = ctx.currentTime + 4;
  let lastFall = -1;

  const bell = (now: number) => {
    const f = hz(BELLS[Math.floor(Math.random() * BELLS.length)]!);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, now);
    g.gain.linearRampToValueAtTime(0.028 + Math.random() * 0.02, now + 0.04);
    g.gain.exponentialRampToValueAtTime(1e-4, now + 3.4);
    const p = panner(Math.random() * 1.6 - 0.8, hall);
    g.connect(p);
    for (const [ratio, amount] of [[1, 1], [2.756, 0.28]] as const) {
      const o = ctx.createOscillator();
      o.frequency.value = f * ratio;
      o.connect(gain(amount, g));
      o.start(now);
      o.stop(now + 3.6);
    }
  };

  return {
    tick(dive, depth) {
      const now = ctx.currentTime;
      const rush = Math.max(dive, 0);
      const away = Math.max(-dive, 0);
      const to = (p: AudioParam, v: number, tau = 0.12) => p.setTargetAtTime(v, now, tau);

      // Falling in: the floor swells, the filters open, the wind picks up.
      to(rumble.gain, 0.06 + 0.04 * depth + 0.32 * rush - 0.02 * away);
      to(rumbleTone.frequency, 88 + 40 * depth + 190 * rush, 0.18);
      to(sub.gain, 0.06 + 0.04 * depth + 0.18 * rush - 0.02 * away);
      to(pad.gain, 0.26 + 0.08 * depth + 0.4 * rush - 0.05 * away, 0.25);
      to(padTone.frequency, (480 + 420 * depth + 1500 * rush) * open, 0.25);
      to(wind.gain, 0.06 + 0.04 * depth + 0.4 * rush + 0.1 * away, 0.15);
      bands.forEach((b) => to(b.detune, 1150 * rush - 500 * away, 0.2));

      // Gravitational redshift: near the horizon everything sinks by a whole tone.
      const sink = -200 * depth * depth - 60 * rush;
      to(subOsc.detune, sink, 0.6);
      to(subFifth.detune, sink, 0.6);
      voices.forEach((v, i) => {
        to(v[0]!.detune, sink - 7 - i, 0.6);
        to(v[1]!.detune, sink + 7 + i, 0.6);
        to(v[2]!.detune, sink, 0.6);
        to(v[3]!.detune, sink + 3, 0.6);
      });

      if (now >= nextChord) {
        nextChord = now + CHORD_SECONDS;
        chord = (chord + 1) % CHORDS.length;
        CHORDS[chord]!.forEach((note, i) => {
          voices[i]!.forEach((o, k) => o.frequency.setTargetAtTime(hz(note + up + (k === 3 ? 12 : 0)), now, 1.1));
        });
      }
      if (now >= nextBell) {
        nextBell = now + 3.5 + Math.random() * 6;
        bell(now);
      }
    },

    boom(strength) {
      const now = ctx.currentTime;
      const out = gain(0.95 * strength, dry);
      out.connect(gain(0.8, hall));
      for (const [from, end, level, type] of [[96, 26, 1, 'sine'], [192, 52, 0.3, 'triangle']] as const) {
        const o = ctx.createOscillator();
        o.type = type;
        o.frequency.setValueAtTime(from, now);
        o.frequency.exponentialRampToValueAtTime(end, now + 1.5);
        const g = gain(0, out);
        g.gain.setValueAtTime(0, now);
        g.gain.linearRampToValueAtTime(level, now + 0.012);
        g.gain.exponentialRampToValueAtTime(1e-4, now + 3.2);
        o.connect(g);
        o.start(now);
        o.stop(now + 3.3);
      }
      const s = ctx.createBufferSource();
      s.buffer = airy;
      const g = gain(0, out);
      g.gain.setValueAtTime(0.9, now);
      g.gain.exponentialRampToValueAtTime(1e-4, now + 1.6);
      const bright = phone ? 3800 : 1600;
      const f = filter('lowpass', bright, 0.7, g);
      f.frequency.setValueAtTime(bright, now);
      f.frequency.exponentialRampToValueAtTime(phone ? 260 : 70, now + 1.3);
      s.connect(f);
      s.start(now, Math.random() * 4, 1.7);
    },

    fall(seconds, pan) {
      const now = ctx.currentTime;
      if (now - lastFall < 0.13) return;
      lastFall = now;
      const o = ctx.createOscillator();
      const from = hz(BELLS[Math.floor(Math.random() * 4)]! - 12);
      o.frequency.setValueAtTime(from, now);
      o.frequency.exponentialRampToValueAtTime(hz(-6), now + seconds);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, now);
      g.gain.linearRampToValueAtTime(0.05, now + 0.03);
      g.gain.exponentialRampToValueAtTime(0.016, now + seconds * 0.8);
      g.gain.linearRampToValueAtTime(0, now + seconds);
      const p = panner(Math.max(-1, Math.min(1, pan)), hall);
      p.pan.linearRampToValueAtTime(0, now + seconds);
      p.connect(gain(0.45, dry));
      o.connect(g).connect(p);
      o.start(now);
      o.stop(now + seconds + 0.05);
    },

    setLevel(level, seconds) {
      const now = ctx.currentTime;
      master.gain.cancelScheduledValues(now);
      master.gain.setTargetAtTime(level, now, seconds / 3);
    },
  };
}
