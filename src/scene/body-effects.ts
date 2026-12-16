// Consequências que ficam no corpo depois de cada drink corporal (até o fim do turno).
// Base: os efeitos da bancada do João Guilherme (src/corporais/main.ts, 10/12/2026), refeitos
// para o VR a pedido do Felipe (11/12/2026: "tem que ser muito realista e muito bom"):
// - Toda perda: clarão vermelho na hora do corte e o coração disparado por alguns segundos.
// - Sangue: véu vermelho que pulsa com o batimento, mais forte nas bordas.
// - Olho: o visor daquele olho escurece de vez e só pulsa um vermelho escuro com o coração; o
//   outro olho continua vendo normal (no computador, a borda daquele lado).
// - Orelha: o áudio espacial do bar inteiro (piano, salão, balcão, vozes) passa só pelo ouvido
//   que sobrou, com um zumbido agudo nos primeiros segundos.
// - Dentes: as bordas da visão escurecem quando a cabeça gira rápido.
// - Coração: a vista apaga devagar quando o Proprietário bebe (o bartender morreu).
// A mão perdida (some, não age, braço termina num coto) fica nos controles e em body.ts.
//
// Tudo numa camada só, desenhada por olho por cima da cena; quando nada está ativo ela não é
// desenhada (custo zero no Quest).
import * as THREE from 'three';

type Side = 'left' | 'right' | 'center';
export interface BodyEffectState {
  effects: Partial<Record<string, Side>>;
  dead: boolean;
}

/** Batida dupla do coração (tum-tum), 0..1; `rate` em batidas por segundo. */
function heartbeat(t: number, rate: number) {
  const phase = (t * rate) % 1;
  const first = Math.exp(-((phase - 0.02) ** 2) / 0.0018);
  const second = 0.65 * Math.exp(-((phase - 0.2) ** 2) / 0.0022);
  return Math.min(1, first + second);
}

export function bodyEffects(scene: THREE.Scene, gl: THREE.WebGLRenderer, listener: THREE.AudioListener) {
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    uniforms: {
      blood: { value: 0 },
      blind: { value: 0 },
      edge: { value: 0 },
      teeth: { value: 0 },
      dark: { value: 0 },
      beat: { value: 0 },
      hurt: { value: 0 },
    },
    vertexShader: 'varying vec2 pos; void main(){ pos = position.xy; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: /* glsl */ `
      varying vec2 pos; uniform float blood, blind, edge, teeth, dark, beat, hurt;
      void main() {
        float r = length(pos);
        // olho perdido: escuro de vez, só um vermelho fundo que pulsa (mais no centro)
        vec3 lost = vec3(.2, .004, .012) * (.25 + .75 * beat) * (1.1 - .55 * r);
        // computador: a borda daquele lado
        float side = step(.78, pos.x * edge);
        float rim = teeth * smoothstep(.46, 1.08, r);
        // sangue: véu que pulsa, mais denso nas bordas
        float red = blood * (.75 + .5 * beat) * (.6 + .8 * smoothstep(.2, 1.1, r));
        float flash = hurt * (.35 + .65 * smoothstep(0., 1.2, r));
        float veil = clamp(red + flash, 0., .92) * (1. - rim);
        float opacity = max(side, rim + veil);
        vec3 color = vec3(.5, .012, .016) * veil / max(opacity, .001);
        vec4 sight = vec4(color * (1. - dark), max(opacity, dark));
        // v2 de 11/12/2026 (véu translúcido para a transmissão ver o bar) desfeita a pedido do Felipe:
        // "volte para como estava a visao antes [...] tava bem melhor antes". O olho perdido apaga.
        gl_FragColor = mix(sight, vec4(lost * (1. - dark), 1.), blind);
      }`,
  });
  const veil = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  veil.name = 'efeitos-do-corpo';
  veil.frustumCulled = false;
  veil.renderOrder = 100;
  veil.raycast = () => {};
  veil.visible = false;
  scene.add(veil);

  let current: BodyEffectState = { effects: {}, dead: false };
  let teethVeil = 0;
  let darkness = 0;
  /** piscada longa (cena do contrato): tempo desde o começo, -1 parada */
  let blinkT = -1;
  let shut = 0;
  let deadSince = -1;
  /** 0..1: força do clarão da última perda (decai em ~1,5 s) */
  let hurt = 0;
  /** coração disparado depois de cada perda (decai em ~8 s) */
  let panic = 0;
  /** o olho perdido escurece em 0,6 s, não de uma vez */
  let blindness = 0;
  let clock = 0;
  const lastView = new THREE.Quaternion();
  const view = new THREE.Quaternion();
  let tracked = false;

  veil.onBeforeRender = (_renderer, _scene, eye) => {
    const side = current.effects.eye;
    const xr = gl.xr.isPresenting;
    const u = material.uniforms;
    u.blood.value = current.effects.blood ? 0.085 : 0;
    u.teeth.value = teethVeil;
    u.dark.value = Math.max(darkness, shut);
    u.hurt.value = hurt;
    u.beat.value = heartbeat(clock, 1.15 + 0.9 * panic);
    u.edge.value = side && !xr ? (side === 'left' ? -1 : 1) * blindness : 0;
    const cams = xr ? (gl.xr.getCamera() as THREE.ArrayCamera).cameras : [];
    const index = side === 'left' ? 0 : side === 'right' ? 1 : -1;
    u.blind.value = xr && index >= 0 && cams[index] === eye ? blindness : 0;
    material.uniformsNeedUpdate = true;
  };

  // Orelha: o mix do bar (todo áudio posicional passa pelo listener) vai por um divisor de
  // canais; o lado perdido fica mudo e o outro ouve um zumbido que some aos poucos.
  let channels: GainNode[] | null = null;
  let merger: ChannelMergerNode | null = null;
  function route() {
    const ctx = listener.context;
    if (channels) return channels;
    const splitter = ctx.createChannelSplitter(2);
    merger = ctx.createChannelMerger(2);
    channels = [ctx.createGain(), ctx.createGain()];
    listener.gain.disconnect();
    listener.gain.connect(splitter);
    channels.forEach((gain, i) => {
      splitter.connect(gain, i);
      gain.connect(merger!, 0, i);
    });
    merger.connect(ctx.destination);
    return channels;
  }
  function hearing(side: Side | undefined, fresh: boolean) {
    if (!side && !channels) return;
    const [left, right] = route();
    const now = listener.context.currentTime;
    for (const [gain, lost] of [
      [left, side === 'left'],
      [right, side === 'right'],
    ] as const) {
      gain.gain.cancelScheduledValues(now);
      gain.gain.setValueAtTime(gain.gain.value, now);
      gain.gain.linearRampToValueAtTime(lost ? 0 : 1, now + (fresh ? 0.25 : 0.01));
    }
    if (fresh && (side === 'left' || side === 'right')) ring(side === 'left' ? 1 : 0);
  }
  /** Zumbido agudo no ouvido que sobrou (canal `keep`), 4 s até sumir. */
  function ring(keep: number) {
    const ctx = listener.context;
    if (!merger) return;
    const now = ctx.currentTime;
    const tone = ctx.createOscillator();
    tone.frequency.value = 6200;
    const wobble = ctx.createOscillator();
    wobble.frequency.value = 5;
    const depth = ctx.createGain();
    depth.gain.value = 18;
    wobble.connect(depth).connect(tone.frequency);
    const level = ctx.createGain();
    level.gain.setValueAtTime(0, now);
    level.gain.linearRampToValueAtTime(0.045, now + 0.05);
    level.gain.exponentialRampToValueAtTime(0.0005, now + 4);
    tone.connect(level).connect(merger, 0, keep);
    tone.start(now);
    wobble.start(now);
    tone.stop(now + 4.1);
    wobble.stop(now + 4.1);
  }

  function anyActive() {
    const fx = current.effects;
    return Boolean(fx.blood || fx.eye || hurt > 0.002 || teethVeil > 0.002 || darkness > 0.002 || shut > 0.002);
  }

  return {
    /** Estado do jogo mudou (pedido servido, reinício). Partes novas disparam o momento da perda. */
    sync(state: BodyEffectState) {
      const before = current.effects;
      const wasDead = current.dead;
      current = { effects: { ...state.effects }, dead: state.dead };
      const fresh = Object.keys(state.effects).filter((part) => !before[part]);
      if (fresh.length) {
        hurt = 1;
        panic = 1;
      }
      if (!state.effects.eye) blindness = 0;
      hearing(state.effects.ear, fresh.includes('ear'));
      if (state.dead && !wasDead) deadSince = performance.now();
      if (!state.dead) {
        deadSince = -1;
        darkness = 0;
      }
      if (!Object.keys(state.effects).length) hurt = panic = 0;
      if (!state.effects.teeth) teethVeil = 0;
      veil.visible = anyActive();
    },
    /** Cada quadro: batimento, clarão, olho escurecendo, dentes e morte. */
    frame(dt: number, camera: THREE.Camera) {
      clock += dt;
      hurt = Math.max(0, hurt - dt / 1.5);
      panic = Math.max(0, panic - dt / 8);
      if (current.effects.eye) blindness = Math.min(1, blindness + dt / 0.6);
      if (current.effects.teeth && dt > 0) {
        camera.getWorldQuaternion(view);
        const turn = tracked ? lastView.angleTo(view) / dt : 0;
        lastView.copy(view);
        tracked = true;
        const target = 0.24 + 0.48 * THREE.MathUtils.clamp(turn / 2, 0, 1);
        teethVeil = THREE.MathUtils.lerp(teethVeil, target, 1 - Math.exp(-dt * 12));
      } else tracked = false;
      if (blinkT >= 0) {
        // fecha em 0,22 s, fica fechado 0,4 s e abre em 0,35 s
        blinkT += dt;
        shut = blinkT < 0.22 ? blinkT / 0.22 : blinkT < 0.62 ? 1 : Math.max(0, 1 - (blinkT - 0.62) / 0.35);
        if (blinkT > 0.97) blinkT = -1;
      } else shut = 0;
      if (deadSince >= 0) {
        // Apaga em 3 s, fica no escuro e volta a meia-luz para o jogador poder reabrir o bar.
        const t = (performance.now() - deadSince) / 1000;
        darkness = t < 3 ? t / 3 : t < 7 ? 1 : Math.max(0.55, 1 - (t - 7) / 3);
      }
      veil.visible = anyActive();
    },
    /**
     * Piscada longa: a vista escurece, fica no escuro e volta (~1 s). Resolve no meio, com os
     * olhos fechados (é quando a cena troca o que está à frente do jogador).
     */
    blink() {
      blinkT = 0;
      veil.visible = true;
      return new Promise<void>((done) => setTimeout(done, 400));
    },
    /** Ensaios: escuridão do olho perdido, clarão, pânico e o volume de cada ouvido. */
    debug: () => ({ blindness, hurt, panic, ear: channels?.map((g) => g.gain.value) ?? [1, 1] }),
    dispose() {
      veil.removeFromParent();
      material.dispose();
      veil.geometry.dispose();
      if (channels) {
        listener.gain.disconnect();
        listener.gain.connect(listener.context.destination);
      }
    },
  };
}
