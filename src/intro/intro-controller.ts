// Liga a introdução (src/intro/game-intro.ts) ao jogo: o App registra a cena e a estação,
// o main.ts pede para tocar, e o quadro do jogo chama `introFrame`.
// A introdução é preparada (rua, Proprietário, sons) assim que o bar fica pronto, para o
// clique em "Abrir o bar" começar na hora.
import * as THREE from 'three';
import type { Station } from '../scene/station';
import { createGameIntro, type GameIntro } from './game-intro';

const q = new URLSearchParams(location.search);
/** ?semintro pula a introdução; os ensaios (?leve, simulador do Quest) também pulam. */
export const INTRO_ENABLED = !q.has('semintro') && !q.has('leve') && !q.has('xr-emulate');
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

/** Toca a introdução. Devolve false se não houver (o jogo começa direto). */
export async function playIntro(h: { onStartTurn: () => void; onDone: () => void }) {
  if (!INTRO_ENABLED || !ctx || ctx.gl.xr.isPresenting) return false;
  const i = await prepareIntro();
  if (!i || i.done || i.playing) return false;
  handlers = h;
  (ctx.camera() as THREE.Object3D).userData.directed = true;
  i.start(FROM);
  return true;
}

export function skipIntro() {
  if (intro?.playing) intro.skip();
}

export function introPlaying() {
  return Boolean(intro?.playing);
}

/** A cada quadro (src/app/App.tsx). */
export function introFrame(dt: number) {
  intro?.update(dt);
}
