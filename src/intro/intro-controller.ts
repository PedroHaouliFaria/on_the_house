// Liga a introdução (src/intro/game-intro.ts) ao jogo: o App registra a cena e a estação,
// o main.ts pede para tocar, e o quadro do jogo chama `introFrame`.
// A introdução é preparada (rua, Proprietário, sons) assim que o bar fica pronto, para o
// clique em "Abrir o bar" começar na hora.
import * as THREE from 'three';
import type { Station } from '../scene/station';
import { createGameIntro, type GameIntro } from './game-intro';

const q = new URLSearchParams(location.search);
/**
 * ?semintro pula a introdução; os ensaios (?leve, simulador do Quest) também pulam.
 * ?xr-emulate&comintro: a introdução no Quest simulado (para testar a versão VR).
 */
// ?pedido=N também pula (Felipe, 11/12/2026: "quando colocamos a url tipo pedido=8 era pra ir direto
// pro cliente entrando, sem nada da cutscene").
export const INTRO_ENABLED =
  !q.has('semintro') && !q.has('pedido') && !q.has('leve') && (!q.has('xr-emulate') || q.has('comintro'));
/** ?intro=<s>: começa a introdução nesse segundo (para revisar um trecho) */
const FROM = Number(q.get('intro') ?? 0) || 0;

let ctx: { scene: THREE.Scene; camera: () => THREE.Camera; gl: THREE.WebGLRenderer; station: Station } | null = null;
let intro: GameIntro | null = null;
let preparing: Promise<GameIntro | null> | null = null;
let handlers: { onStartTurn: () => void; onDone: () => void } | null = null;

export function registerIntroContext(c: NonNullable<typeof ctx>) {
  ctx = c;
}

/** Monta a introdução (carrega a rua e o Proprietário). Pode ser chamada mais de uma vez. */
export function prepareIntro() {
  if (!INTRO_ENABLED || !ctx) return Promise.resolve(null);
  if (!preparing) {
    const c = ctx;
    preparing = c.station.whenReady
      .then(() =>
        createGameIntro({
          scene: c.scene,
          camera: c.camera() as THREE.PerspectiveCamera,
          renderer: c.gl,
          hooks: c.station.introHooks(),
          onStartTurn: () => handlers?.onStartTurn(),
          onDone: () => {
            (c.camera() as THREE.Object3D).userData.directed = false;
            handlers?.onDone();
          },
        }),
      )
      .then(async (i) => {
        await i.ready;
        intro = i;
        (window as any).__intro = i;
        return i;
      })
      .catch((e) => {
        console.error('Falha ao montar a introdução', e);
        return null;
      });
  }
  return preparing;
}

/** O som da introdução usa o mesmo contexto de áudio do jogo: liberado no clique (Entrar em VR). */
export function unlockIntroAudio() {
  const c = THREE.AudioContext.getContext() as unknown as globalThis.AudioContext;
  if (c.state === 'suspended') c.resume().catch(() => {});
}

/** Espera o óculos começar a desenhar (a sessão existe um pouco antes). */
async function presenting(gl: THREE.WebGLRenderer, ms = 6000) {
  const t0 = performance.now();
  // no Quest o requestAnimationFrame da janela para durante o VR: espera por tempo
  while (!gl.xr.isPresenting && performance.now() - t0 < ms) await new Promise((r) => setTimeout(r, 50));
  // alguns quadros para a pose da cabeça chegar
  await new Promise((r) => setTimeout(r, 250));
  return gl.xr.isPresenting;
}

let started = false;
let waitingForVRIntro = false;

export function setWaitingForVRIntro(waiting: boolean) {
  waitingForVRIntro = waiting;
}

export function isWaitingForVRIntro() {
  return waitingForVRIntro;
}

/**
 * Toca a introdução. Devolve false se não houver (o jogo começa direto).
 * `xr`: no óculos (a introdução de verdade, desde 08/12/2026); sem `xr`, no computador (revisão).
 */
export async function playIntro(h: { onStartTurn: () => void; onDone: () => void; xr?: boolean }) {
  if (!INTRO_ENABLED || !ctx || started) return false;
  if (h.xr && !(await presenting(ctx.gl))) return false;
  if (!h.xr && ctx.gl.xr.isPresenting) return false;
  const i = await prepareIntro();
  if (!i || i.done || i.playing || started || Boolean(h.xr) !== ctx.gl.xr.isPresenting) return false;
  started = true;
  handlers = h;
  if (!h.xr) (ctx.camera() as THREE.Object3D).userData.directed = true;
  await i.start(FROM);
  return true;
}

export function skipIntro() {
  if (intro && started && !intro.done) intro.skip();
}

export function introPlaying() {
  return started && !intro?.done;
}

/** A cada quadro (src/app/App.tsx). */
export function introFrame(dt: number, frame?: XRFrame) {
  intro?.update(dt, frame);
}
