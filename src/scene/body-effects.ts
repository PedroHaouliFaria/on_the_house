// Consequências que ficam no corpo depois de cada drink corporal (até o fim do turno).
// Porta dos efeitos da bancada do João Guilherme (src/corporais/main.ts, 10/12/2026):
// - Sangue: a visão ganha um véu vermelho leve.
// - Olho: o olho do headset daquele lado fica escuro (no computador, a borda daquele lado).
// - Orelha: o som some daquele lado (o mix inteiro do bar: piano, salão e balcão).
// - Dentes: as bordas da visão escurecem quando a cabeça gira rápido.
// - Coração: a vista apaga devagar quando o Proprietário bebe (o bartender morreu).
// A mão perdida é tratada nos controles (src/interaction/controls.ts).
//
// Tudo numa camada só, desenhada por olho por cima da cena; quando nada está ativo ela não é
// desenhada (custo zero no Quest).
import * as THREE from 'three';

type Side = 'left' | 'right' | 'center';
export interface BodyEffectState {
  effects: Partial<Record<string, Side>>;
  dead: boolean;
}

export function bodyEffects(scene: THREE.Scene, gl: THREE.WebGLRenderer, listener: THREE.AudioListener) {
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    depthTest: false,
    uniforms: { blood: { value: 0 }, blind: { value: 0 }, edge: { value: 0 }, teeth: { value: 0 }, dark: { value: 0 } },
    vertexShader: 'varying vec2 pos; void main(){ pos = position.xy; gl_Position = vec4(position.xy, 0., 1.); }',
    fragmentShader: /* glsl */ `
      varying vec2 pos; uniform float blood, blind, edge, teeth, dark;
      void main() {
        float mask = max(blind, step(.78, pos.x * edge));
        float rim = teeth * smoothstep(.46, 1.08, length(pos));
        float red = blood * (1. - rim) * (1. - mask);
        float opacity = max(mask, rim + red);
        vec3 color = vec3(.48, .012, .015) * red / max(opacity, .001);
        gl_FragColor = vec4(color * (1. - dark), max(opacity, dark));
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
  let deadSince = -1;
  const lastView = new THREE.Quaternion();
  const view = new THREE.Quaternion();
  let tracked = false;

  veil.onBeforeRender = (_renderer, _scene, eye) => {
    const side = current.effects.eye;
    const xr = gl.xr.isPresenting;
    material.uniforms.blood.value = current.effects.blood ? 0.085 : 0;
    material.uniforms.teeth.value = teethVeil;
    material.uniforms.dark.value = darkness;
    material.uniforms.edge.value = side && !xr ? (side === 'left' ? -1 : 1) : 0;
    const cams = xr ? (gl.xr.getCamera() as THREE.ArrayCamera).cameras : [];
    const index = side === 'left' ? 0 : side === 'right' ? 1 : -1;
    material.uniforms.blind.value = xr && index >= 0 && cams[index] === eye ? 1 : 0;
    material.uniformsNeedUpdate = true;
  };

  // Orelha: o mix do bar passa por um divisor de canais; o lado perdido fica mudo.
  let channels: GainNode[] | null = null;
  function hearing(side: Side | undefined) {
    if (!side && !channels) return;
    const ctx = listener.context;
    if (!channels) {
      const splitter = ctx.createChannelSplitter(2);
      const merger = ctx.createChannelMerger(2);
      channels = [ctx.createGain(), ctx.createGain()];
      listener.gain.disconnect();
      listener.gain.connect(splitter);
      channels.forEach((gain, i) => {
        splitter.connect(gain, i);
        gain.connect(merger, 0, i);
      });
      merger.connect(ctx.destination);
    }
    channels[0].gain.value = side === 'left' ? 0 : 1;
    channels[1].gain.value = side === 'right' ? 0 : 1;
  }

  function anyActive() {
    const fx = current.effects;
    return Boolean(fx.blood || fx.eye || teethVeil > 0.002 || darkness > 0.002);
  }

  return {
    /** Estado do jogo mudou (pedido servido, reinício). */
    sync(state: BodyEffectState) {
      const wasDead = current.dead;
      current = { effects: { ...state.effects }, dead: state.dead };
      hearing(state.effects.ear);
      if (state.dead && !wasDead) deadSince = performance.now();
      if (!state.dead) {
        deadSince = -1;
        darkness = 0;
      }
      if (!state.effects.teeth) teethVeil = 0;
      veil.visible = anyActive();
    },
    /** Cada quadro: dentes acompanham a velocidade do olhar; a morte apaga a vista. */
    frame(dt: number, camera: THREE.Camera) {
      if (current.effects.teeth && dt > 0) {
        camera.getWorldQuaternion(view);
        const turn = tracked ? lastView.angleTo(view) / dt : 0;
        lastView.copy(view);
        tracked = true;
        const target = 0.24 + 0.48 * THREE.MathUtils.clamp(turn / 2, 0, 1);
        teethVeil = THREE.MathUtils.lerp(teethVeil, target, 1 - Math.exp(-dt * 12));
      } else tracked = false;
      if (deadSince >= 0) {
        // Apaga em 3 s, fica no escuro e volta a meia-luz para o jogador poder reabrir o bar.
        const t = (performance.now() - deadSince) / 1000;
        darkness = t < 3 ? t / 3 : t < 7 ? 1 : Math.max(0.55, 1 - (t - 7) / 3);
      }
      veil.visible = anyActive();
    },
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
