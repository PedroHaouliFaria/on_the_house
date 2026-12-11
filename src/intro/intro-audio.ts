// Sons da introdução, sintetizados por código (nada baixado), no mesmo espírito de src/audio/foley.ts.
// Cada som é renderizado uma vez num OfflineAudioContext e tocado como fonte posicional
// (ou "na cabeça", sem posição). As falas vêm de public/audio/intro/*.ogg.
import * as THREE from 'three';

type Build = (ctx: OfflineAudioContext, out: AudioNode) => void;

function noiseBuffer(ctx: BaseAudioContext, seconds: number, color: 'white' | 'brown' | 'pink' = 'white', channels = 1) {
  const b = ctx.createBuffer(channels, Math.ceil(ctx.sampleRate * seconds), ctx.sampleRate);
  for (let c = 0; c < channels; c++) {
    const d = b.getChannelData(c);
    let last = 0;
    let b0 = 0, b1 = 0, b2 = 0;
    for (let i = 0; i < d.length; i++) {
      const w = Math.random() * 2 - 1;
      if (color === 'white') d[i] = w;
      else if (color === 'brown') {
        last = (last + 0.02 * w) / 1.02;
        d[i] = last * 3.5;
      } else {
        b0 = 0.99765 * b0 + w * 0.099046;
        b1 = 0.963 * b1 + w * 0.2965164;
        b2 = 0.57 * b2 + w * 1.0526913;
        d[i] = (b0 + b1 + b2 + w * 0.1848) * 0.18;
      }
    }
  }
  return b;
}

function src(ctx: BaseAudioContext, buffer: AudioBuffer) {
  const s = ctx.createBufferSource();
  s.buffer = buffer;
  return s;
}

function filter(ctx: BaseAudioContext, type: BiquadFilterType, f: number, q = 0.7) {
  const n = ctx.createBiquadFilter();
  n.type = type;
  n.frequency.value = f;
  n.Q.value = q;
  return n;
}

function render(rate: number, seconds: number, build: Build, channels = 1) {
  const ctx = new OfflineAudioContext(channels, Math.ceil(rate * seconds), rate);
  const out = ctx.createGain();
  out.connect(ctx.destination);
  build(ctx, out);
  return ctx.startRendering();
}

// ------------------------------------------------------------------ receitas

const RECIPES: Record<string, { seconds: number; channels?: number; build: Build }> = {
  /** chuva contínua (estéreo, em laço): chiado + gotas batendo */
  rain: {
    seconds: 8,
    channels: 2,
    build(ctx, out) {
      const hiss = src(ctx, noiseBuffer(ctx, 8, 'pink', 2));
      const hp = filter(ctx, 'highpass', 900);
      const lp = filter(ctx, 'lowpass', 7000);
      const g = ctx.createGain();
      g.gain.value = 0.55;
      hiss.connect(hp).connect(lp).connect(g).connect(out);
      hiss.start(0);
      // gotas: estalos curtos espalhados
      const drop = noiseBuffer(ctx, 0.03, 'white');
      for (let i = 0; i < 900; i++) {
        const at = Math.random() * 7.95;
        const s = src(ctx, drop);
        const bp = filter(ctx, 'bandpass', 1800 + Math.random() * 4500, 3);
        const dg = ctx.createGain();
        dg.gain.setValueAtTime(0.25 + Math.random() * 0.5, at);
        dg.gain.setTargetAtTime(0, at + 0.002, 0.006);
        const pan = ctx.createStereoPanner();
        pan.pan.value = Math.random() * 2 - 1;
        s.connect(bp).connect(dg).connect(pan).connect(out);
        s.start(at);
      }
    },
  },
  /** gotas pesadas na lona da marquise, bem perto da cabeça */
  awning: {
    seconds: 6,
    channels: 2,
    build(ctx, out) {
      for (let i = 0; i < 260; i++) {
        const at = Math.random() * 5.9;
        const osc = ctx.createOscillator();
        osc.frequency.setValueAtTime(260 + Math.random() * 160, at);
        osc.frequency.exponentialRampToValueAtTime(90, at + 0.05);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, at);
        g.gain.linearRampToValueAtTime(0.18 + Math.random() * 0.2, at + 0.002);
        g.gain.setTargetAtTime(0, at + 0.002, 0.018);
        const pan = ctx.createStereoPanner();
        pan.pan.value = Math.random() * 1.6 - 0.8;
        osc.connect(g).connect(pan).connect(out);
        osc.start(at);
        osc.stop(at + 0.15);
      }
    },
  },
  /** cidade ao longe: ronco grave */
  city: {
    seconds: 10,
    channels: 2,
    build(ctx, out) {
      const n = src(ctx, noiseBuffer(ctx, 10, 'brown', 2));
      const lp = filter(ctx, 'lowpass', 220);
      const g = ctx.createGain();
      g.gain.value = 0.9;
      n.connect(lp).connect(g).connect(out);
      n.start(0);
    },
  },
  /** sirene distante passando (12 s) */
  siren: {
    seconds: 12,
    build(ctx, out) {
      const osc = ctx.createOscillator();
      osc.type = 'triangle';
      for (let t = 0; t < 12; t += 1.4) {
        osc.frequency.setValueAtTime(640, t);
        osc.frequency.linearRampToValueAtTime(1180, t + 0.7);
        osc.frequency.linearRampToValueAtTime(640, t + 1.4);
      }
      const lp = filter(ctx, 'lowpass', 1400);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, 0);
      g.gain.linearRampToValueAtTime(0.05, 4);
      g.gain.linearRampToValueAtTime(0.07, 7);
      g.gain.linearRampToValueAtTime(0, 12);
      osc.connect(lp).connect(g).connect(out);
      osc.start(0);
    },
  },
  /** pneu no asfalto molhado (laço; o volume vem da distância do táxi) */
  tires: {
    seconds: 3,
    build(ctx, out) {
      const n = src(ctx, noiseBuffer(ctx, 3, 'pink'));
      const bp = filter(ctx, 'bandpass', 1600, 0.6);
      const lp2 = src(ctx, noiseBuffer(ctx, 3, 'brown'));
      const rum = filter(ctx, 'lowpass', 140);
      const g = ctx.createGain();
      g.gain.value = 1.2;
      n.connect(bp).connect(g).connect(out);
      lp2.connect(rum).connect(out);
      n.start(0);
      lp2.start(0);
    },
  },
  /** a folha batendo no poste */
  flap: {
    seconds: 0.4,
    build(ctx, out) {
      const n = src(ctx, noiseBuffer(ctx, 0.4));
      const bp = filter(ctx, 'bandpass', 1200, 0.8);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, 0);
      g.gain.linearRampToValueAtTime(0.9, 0.004);
      g.gain.setTargetAtTime(0, 0.004, 0.035);
      n.connect(bp).connect(g).connect(out);
      n.start(0);
      const tap = ctx.createOscillator();
      tap.frequency.setValueAtTime(180, 0);
      tap.frequency.exponentialRampToValueAtTime(70, 0.06);
      const tg = ctx.createGain();
      tg.gain.setValueAtTime(0.5, 0);
      tg.gain.setTargetAtTime(0, 0.002, 0.02);
      tap.connect(tg).connect(out);
      tap.start(0);
      tap.stop(0.2);
    },
  },
  /** passo molhado */
  step: {
    seconds: 0.35,
    build(ctx, out) {
      const n = src(ctx, noiseBuffer(ctx, 0.35));
      const bp = filter(ctx, 'bandpass', 700 + Math.random() * 500, 1.2);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, 0);
      g.gain.linearRampToValueAtTime(0.5, 0.006);
      g.gain.setTargetAtTime(0, 0.006, 0.045);
      n.connect(bp).connect(g).connect(out);
      n.start(0);
      const splash = src(ctx, noiseBuffer(ctx, 0.3));
      const hp = filter(ctx, 'highpass', 3000);
      const sg = ctx.createGain();
      sg.gain.setValueAtTime(0, 0.02);
      sg.gain.linearRampToValueAtTime(0.18, 0.03);
      sg.gain.setTargetAtTime(0, 0.03, 0.05);
      splash.connect(hp).connect(sg).connect(out);
      splash.start(0);
    },
  },
  /** trovão distante */
  thunder: {
    seconds: 7,
    channels: 2,
    build(ctx, out) {
      const n = src(ctx, noiseBuffer(ctx, 7, 'brown', 2));
      const lp = filter(ctx, 'lowpass', 380);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, 0);
      g.gain.linearRampToValueAtTime(1.6, 0.25);
      g.gain.linearRampToValueAtTime(0.9, 0.9);
      g.gain.linearRampToValueAtTime(1.3, 1.6);
      g.gain.setTargetAtTime(0, 1.8, 1.3);
      n.connect(lp).connect(g).connect(out);
      n.start(0);
      const crack = src(ctx, noiseBuffer(ctx, 1, 'pink', 2));
      const cl = filter(ctx, 'lowpass', 1600);
      const cg = ctx.createGain();
      cg.gain.setValueAtTime(0, 0.05);
      cg.gain.linearRampToValueAtTime(0.5, 0.1);
      cg.gain.setTargetAtTime(0, 0.1, 0.25);
      crack.connect(cl).connect(cg).connect(out);
      crack.start(0);
    },
  },
  /** sineta da porta */
  bell: {
    seconds: 3,
    build(ctx, out) {
      for (const [at, f] of [[0, 2093], [0.11, 2637], [0.2, 2093]] as const) {
        for (const [r, a, d] of [[1, 0.5, 0.5], [2.76, 0.25, 0.25], [5.4, 0.12, 0.12]] as const) {
          const o = ctx.createOscillator();
          o.frequency.value = f * r;
          const g = ctx.createGain();
          g.gain.setValueAtTime(0, at);
          g.gain.linearRampToValueAtTime(a * 0.35, at + 0.002);
          g.gain.setTargetAtTime(0, at + 0.002, d);
          o.connect(g).connect(out);
          o.start(at);
          o.stop(at + d * 6);
        }
      }
    },
  },
  /** dobradiça rangendo */
  creak: {
    seconds: 1.8,
    build(ctx, out) {
      const o = ctx.createOscillator();
      o.type = 'sawtooth';
      o.frequency.setValueAtTime(150, 0);
      o.frequency.linearRampToValueAtTime(92, 1.5);
      const am = ctx.createOscillator();
      am.frequency.value = 23;
      const amg = ctx.createGain();
      amg.gain.value = 0.5;
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, 0);
      g.gain.linearRampToValueAtTime(0.12, 0.2);
      g.gain.linearRampToValueAtTime(0, 1.6);
      am.connect(amg).connect(g.gain);
      const bp = filter(ctx, 'bandpass', 900, 2);
      o.connect(bp).connect(g).connect(out);
      o.start(0);
      am.start(0);
    },
  },
  /** porta fechando */
  doorShut: {
    seconds: 1.2,
    build(ctx, out) {
      const o = ctx.createOscillator();
      o.frequency.setValueAtTime(90, 0);
      o.frequency.exponentialRampToValueAtTime(45, 0.2);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0.9, 0);
      g.gain.setTargetAtTime(0, 0.003, 0.08);
      o.connect(g).connect(out);
      o.start(0);
      o.stop(0.6);
      const n = src(ctx, noiseBuffer(ctx, 0.3));
      const lp = filter(ctx, 'lowpass', 1200);
      const ng = ctx.createGain();
      ng.gain.setValueAtTime(0.5, 0);
      ng.gain.setTargetAtTime(0, 0.002, 0.03);
      n.connect(lp).connect(ng).connect(out);
      n.start(0);
    },
  },
  /** badalada do relógio de parede (grave, longa) */
  chime: {
    seconds: 5,
    build(ctx, out) {
      const f = 196;
      for (const [r, a, d] of [[1, 0.55, 1.6], [2.0, 0.3, 1.0], [2.98, 0.22, 0.7], [4.1, 0.12, 0.4], [0.5, 0.25, 2.0]] as const) {
        const o = ctx.createOscillator();
        o.frequency.value = f * r * (1 + (Math.random() - 0.5) * 0.002);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, 0);
        g.gain.linearRampToValueAtTime(a * 0.5, 0.004);
        g.gain.setTargetAtTime(0, 0.004, d);
        o.connect(g).connect(out);
        o.start(0);
        o.stop(5);
      }
    },
  },
  /** prancheta pousada / papel deslizando */
  paper: {
    seconds: 0.8,
    build(ctx, out) {
      const n = src(ctx, noiseBuffer(ctx, 0.8));
      const bp = filter(ctx, 'bandpass', 2600, 0.7);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, 0);
      g.gain.linearRampToValueAtTime(0.25, 0.05);
      g.gain.linearRampToValueAtTime(0.18, 0.35);
      g.gain.setTargetAtTime(0, 0.4, 0.08);
      n.connect(bp).connect(g).connect(out);
      n.start(0);
      const o = ctx.createOscillator();
      o.frequency.setValueAtTime(140, 0.42);
      o.frequency.exponentialRampToValueAtTime(70, 0.5);
      const og = ctx.createGain();
      og.gain.setValueAtTime(0, 0.42);
      og.gain.linearRampToValueAtTime(0.5, 0.425);
      og.gain.setTargetAtTime(0, 0.425, 0.04);
      o.connect(og).connect(out);
      o.start(0.42);
      o.stop(0.8);
    },
  },
  /** caneta-tinteiro riscando o papel (3,2 s, rabiscos) */
  pen: {
    seconds: 3.4,
    build(ctx, out) {
      const n = src(ctx, noiseBuffer(ctx, 3.4));
      const bp = filter(ctx, 'bandpass', 4200, 1.6);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, 0);
      let t = 0.05;
      while (t < 3.2) {
        const len = 0.08 + Math.random() * 0.22;
        g.gain.linearRampToValueAtTime(0.18 + Math.random() * 0.22, t + 0.02);
        g.gain.linearRampToValueAtTime(0.02, t + len);
        t += len + Math.random() * 0.06;
      }
      g.gain.linearRampToValueAtTime(0, 3.3);
      n.connect(bp).connect(g).connect(out);
      n.start(0);
    },
  },
  /** um baque surdo no peito (batimento), para a hora da assinatura */
  heart: {
    seconds: 0.9,
    build(ctx, out) {
      for (const at of [0, 0.28]) {
        const o = ctx.createOscillator();
        o.frequency.setValueAtTime(62, at);
        o.frequency.exponentialRampToValueAtTime(38, at + 0.12);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, at);
        g.gain.linearRampToValueAtTime(at ? 0.5 : 0.8, at + 0.01);
        g.gain.setTargetAtTime(0, at + 0.01, 0.06);
        o.connect(g).connect(out);
        o.start(at);
        o.stop(at + 0.5);
      }
    },
  },
  /** dedos na madeira (dois toques) */
  knock: {
    seconds: 0.6,
    build(ctx, out) {
      for (const at of [0, 0.16]) {
        const o = ctx.createOscillator();
        o.frequency.setValueAtTime(240, at);
        o.frequency.exponentialRampToValueAtTime(130, at + 0.04);
        const g = ctx.createGain();
        g.gain.setValueAtTime(0, at);
        g.gain.linearRampToValueAtTime(0.6, at + 0.002);
        g.gain.setTargetAtTime(0, at + 0.002, 0.03);
        o.connect(g).connect(out);
        o.start(at);
        o.stop(at + 0.3);
      }
    },
  },
};

export type IntroSound = keyof typeof RECIPES;

// Falas: v3 = gibberish com vozes estranhas da ElevenLabs (Felipe, 11/12/2026: "prefiro gibberish e
// nao voz real falando coisas reais"; art/audio/gerar_falas_gibberish.py). ?vozes=v2 = ElevenLabs em
// português; ?vozes=v1 = vozes do Mac.
const VOICES_VERSION = new URLSearchParams(location.search).get('vozes');
// v4 = o gibberish da v3 com volume normalizado (Felipe, 11/12/2026: "a voz do gerente no inicio ta muito baixa").
const VOICES_DIR =
  VOICES_VERSION === 'v1' ? 'audio/intro/'
  : VOICES_VERSION === 'v2' ? 'audio/intro_v2/'
  : VOICES_VERSION === 'v3' ? 'audio/intro_v3/'
  : 'audio/intro_v4/';

export const LINES = [
  'dono_vaga', 'dono_otimo', 'dono_assina1', 'dono_assina2', 'dono_assina3', 'dono_assina4', 'dono_bemvindo',
  'dono_posto', 'dono_exigentes', 'dono_espera', 'dono_aproveite', 'executivo_pedido',
] as const;
export type LineId = (typeof LINES)[number];

export function createIntroAudio(listener: THREE.AudioListener) {
  const ctx = listener.context;
  const buffers = new Map<string, AudioBuffer>();
  const loader = new THREE.AudioLoader();
  const ready = Promise.all([
    ...Object.entries(RECIPES).map(([k, r]) => render(ctx.sampleRate, r.seconds, r.build, r.channels ?? 1).then((b) => buffers.set(k, b))),
    ...LINES.map((id) =>
      loader
        .loadAsync(import.meta.env.BASE_URL + (VOICES_DIR) + id + '.ogg')
        .then((b) => buffers.set(id, b))
        .catch((e) => console.warn('[intro] fala', id, e)),
    ),
  ]);

  // eco da sala (só no bar): um convolver simples
  const loops = new Map<string, { audio: THREE.Audio<AudioNode>; target: number; filter?: BiquadFilterNode }>();

  /** som curto: posicional no objeto, ou na cabeça (sem `at`) */
  function play(name: IntroSound | LineId, at?: THREE.Object3D | null, gain = 1, opts: { ref?: number; rate?: number } = {}) {
    const b = buffers.get(name);
    if (!b) return null;
    let a: THREE.Audio<AudioNode>;
    if (at) {
      const p = new THREE.PositionalAudio(listener);
      p.setRefDistance(opts.ref ?? 1.2);
      p.setRolloffFactor(1.1);
      at.add(p);
      a = p;
    } else {
      a = new THREE.Audio(listener);
    }
    a.setBuffer(b);
    a.setVolume(gain);
    if (opts.rate) a.setPlaybackRate(opts.rate);
    a.play();
    const src = (a as unknown as { source: AudioBufferSourceNode }).source;
    src.onended = () => {
      a.disconnect();
      a.removeFromParent();
    };
    return a;
  }

  /** som contínuo em laço (chuva, cidade, pneus), com volume que pode ir mudando */
  function loop(name: IntroSound, key: string, gain: number, at?: THREE.Object3D | null, lowpass?: number) {
    const b = buffers.get(name);
    if (!b || loops.has(key)) return;
    let a: THREE.Audio<AudioNode>;
    if (at) {
      const p = new THREE.PositionalAudio(listener);
      p.setRefDistance(2);
      p.setRolloffFactor(1.4);
      at.add(p);
      a = p;
    } else a = new THREE.Audio(listener);
    a.setBuffer(b);
    a.setLoop(true);
    a.setVolume(0);
    let f: BiquadFilterNode | undefined;
    if (lowpass) {
      f = ctx.createBiquadFilter();
      f.type = 'lowpass';
      f.frequency.value = lowpass;
      a.setFilter(f);
    }
    a.offset = Math.random() * b.duration;
    a.play();
    loops.set(key, { audio: a, target: gain, filter: f });
  }

  /** muda o volume (e o abafamento) de um laço suavemente */
  function fade(key: string, gain: number, seconds = 1, lowpass?: number) {
    const l = loops.get(key);
    if (!l) return;
    l.target = gain;
    const g = (l.audio as unknown as { gain: GainNode }).gain.gain;
    g.cancelScheduledValues(ctx.currentTime);
    g.setValueAtTime(g.value, ctx.currentTime);
    g.linearRampToValueAtTime(gain, ctx.currentTime + seconds);
    if (lowpass && l.filter) l.filter.frequency.setTargetAtTime(lowpass, ctx.currentTime, seconds / 3);
  }

  function stopAll() {
    for (const l of loops.values()) {
      if (l.audio.isPlaying) l.audio.stop();
      l.audio.removeFromParent();
    }
    loops.clear();
  }

  function duration(name: string) {
    return buffers.get(name)?.duration ?? 0;
  }

  return { ready, play, loop, fade, stopAll, duration };
}
export type IntroAudio = ReturnType<typeof createIntroAudio>;
