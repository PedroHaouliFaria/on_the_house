// Grave contínuo da cena do contrato (Felipe, 14/12/2026: "Um som grave e contínuo toma o salão.
// Ninguém fala."). Sintetizado no navegador, sem arquivo: duas cordas graves quase na mesma nota
// (batem devagar), um sub que pulsa como respiração e um ruído escuro de sala. Não é posicional:
// entra pelo listener, então a orelha perdida também o perde.
import * as THREE from 'three';

export function createDread(listener: THREE.AudioListener) {
  const ctx = listener.context;
  const out = ctx.createGain();
  out.gain.value = 0;
  out.connect(listener.getInput());
  let nodes: AudioScheduledSourceNode[] = [];

  function build() {
    const now = ctx.currentTime;
    const body = ctx.createBiquadFilter();
    body.type = 'lowpass';
    body.frequency.value = 180;
    body.Q.value = 0.8;
    body.connect(out);
    // Lá bemol grave e um quarto de tom acima: o batimento lento incomoda sem virar nota.
    for (const [freq, type, level] of [
      [51.9, 'sawtooth', 0.22],
      [52.6, 'sawtooth', 0.22],
      [25.95, 'sine', 0.6],
      [77.8, 'triangle', 0.06],
    ] as const) {
      const osc = ctx.createOscillator();
      osc.type = type;
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = level;
      osc.connect(g).connect(body);
      osc.start(now);
      nodes.push(osc);
    }
    // Respiração: o filtro abre e fecha a cada ~5 s.
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.19;
    const depth = ctx.createGain();
    depth.gain.value = 70;
    lfo.connect(depth).connect(body.frequency);
    lfo.start(now);
    nodes.push(lfo);
    // Ruído de sala (marrom), bem baixo.
    const seconds = 3;
    const buffer = ctx.createBuffer(1, ctx.sampleRate * seconds, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < data.length; i++) {
      last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
      data[i] = last * 3.5;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const ng = ctx.createGain();
    ng.gain.value = 0.25;
    noise.connect(ng).connect(body);
    noise.start(now);
    nodes.push(noise);
  }

  let on = false;
  let stopTimer = 0;
  return {
    /** Liga (sobe em ~1,2 s) ou desliga (cai em ~0,4 s). */
    set(next: boolean) {
      if (next === on) return;
      on = next;
      const now = ctx.currentTime;
      out.gain.cancelScheduledValues(now);
      out.gain.setValueAtTime(out.gain.value, now);
      if (on) {
        clearTimeout(stopTimer);
        if (!nodes.length) build();
        out.gain.linearRampToValueAtTime(0.55, now + 1.2);
      } else {
        out.gain.linearRampToValueAtTime(0, now + 0.4);
        stopTimer = window.setTimeout(() => {
          for (const n of nodes) n.stop();
          nodes = [];
        }, 600);
      }
    },
    get on() {
      return on;
    },
  };
}
