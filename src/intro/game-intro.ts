// Introdução v2: a cutscene roda DENTRO do jogo (pedido do Felipe, 08/12/2026: "ao ele chega o
// jogo deve comecar, e nao fechar a cena ... deve ser como se fosse o jogo mesmo").
// - O bar é o próprio bar do jogo: a bancada já está montada quando o jogador entra.
// - No fim, o turno começa e o Executivo do jogo entra pela porta uma vez só; o controle volta
//   ao jogador sem corte.
// - Mais curta que a v1 (src/intro/cutscene.ts, ~1 min 55 s): ~1 min 18 s, piscadas rápidas.
// Tudo o que se vê é função do tempo `t`; os sons são eventos no tempo.
//
// No VR (pedido do Felipe, 08/12/2026: "logico que tem que ser feito em vr, e leve [...] SO vai
// ser pra vr") a cabeça é do jogador: nada de câmera dirigida nem zoom. Em cada piscada o mundo
// é que muda de lugar em volta da cabeça (como o "Altura" do jogo), virado para onde ele olha.
// A rua usa a versão leve (street.ts) e os materiais são compilados antes, com os olhos fechados,
// para nenhuma troca de cena engasgar no óculos.
import * as THREE from 'three';
import { QUEST } from '../app/device';
import type { BarScene } from '../lab/bar';
import { loadModels } from '../lab/assets';
import { createContract, createPen } from './contract';
import { createIntroAudio, type IntroSound, type LineId } from './intro-audio';
import { createEyelids, createSubtitles } from './overlay';
import { buildStreet } from './street';
import { mergeStatic } from '../scene/merge-static';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const smooth = (a: number, b: number, t: number) => THREE.MathUtils.smoothstep(t, a, b);

/** O que a estação do jogo empresta para a introdução (src/scene/station.ts). */
export interface IntroHooks {
  /** mundo da estação (espaço do bar: o bartender na origem olhando -Z) */
  root: THREE.Object3D;
  bar: BarScene;
  tablePeople: THREE.Object3D[];
  startPiano(): void;
  startRoom(): void;
  pausePiano(paused: boolean): void;
  /** liga/desliga o modo cutscene: esconde a interface do jogo no mundo, a porta não abre sozinha */
  setCutscene(on: boolean): void;
}

const HEAD = 1.6;
/** os cortes (piscadas) */
export const T = {
  door: 17.5,
  contract: 23.9,
  behind: 47.9,
  fill: 71.8, // piscada: o salão enche e o dono some
  startTurn: 75.2, // o turno começa: a porta abre e o Executivo do jogo entra
  release: 79.4, // o olhar volta para o jogador (depois de ver a cidade pela porta aberta)
} as const;
const PLACES = {
  door: V(-2.3, HEAD, -9.3),
  contract: V(0, HEAD, -1.6),
  behind: V(0, HEAD, 0),
};
/** No VR não há zoom: na rua o jogador fica a 1,4 m do cartaz (no computador, a 3,4 m). */
const XR_STREET = V(0.35, 1.62, -0.7);
/**
 * No VR o jogador entra uns passos (no corredor entre as mesas): o dono fica mais perto (sem zoom)
 * e o salão vazio fica às costas, fora do desenho (da porta, o salão inteiro passava o custo do jogo).
 */
const XR_DOOR = V(-0.85, HEAD, -4.1);
/** Pálpebras: [começa a fechar, fechado, começa a abrir, aberto] */
const BLINKS: [number, number, number, number][] = [
  [-1, -1, 0.5, 2.6],
  [16.6, 17.2, T.door + 0.1, T.door + 0.8],
  [23.0, 23.6, T.contract + 0.1, T.contract + 0.8],
  [47.0, 47.6, T.behind + 0.1, T.behind + 0.8],
  [71.4, 71.65, 72.0, 72.5],
];
const OWNER = 'Proprietário';

type Look = THREE.Vector3 | (() => THREE.Vector3);
type Key = [number, Look, number];

export async function createGameIntro(opts: {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  hooks: IntroHooks;
  /** começa o turno do jogo (o Executivo entra pela porta) */
  onStartTurn: () => void;
  /** a cutscene acabou: o controle volta ao jogador */
  onDone: () => void;
}) {
  const { scene, camera, renderer, hooks } = opts;
  const { root, bar } = hooks;
  const listener = new THREE.AudioListener();
  camera.add(listener);
  const audio = createIntroAudio(listener);
  const [street, [owner]] = await Promise.all([buildStreet(renderer, { light: QUEST }), loadModels(['mascara_proprietario'])]);
  const streetPlace = street.player.clone();
  street.root.visible = false;
  scene.add(street.root);

  // o Proprietário, a luz no rosto dele e a cabeça (de onde sai a voz)
  owner.name = 'proprietario_intro';
  // pessoa rígida (vira e se debruça inteira): as peças de mesmo material viram uma malha só
  const ownerParts = { before: 0, after: 0 };
  Object.assign(ownerParts, mergeStatic(owner));
  owner.visible = false;
  root.add(owner);
  const ownerHead = new THREE.Object3D();
  ownerHead.position.set(0, 1.78, 0);
  const ownerKey = new THREE.PointLight('#ffb070', 4, 3.2, 2);
  ownerKey.position.set(0.15, 2.15, -0.7);
  owner.add(ownerHead, ownerKey);

  // contrato e caneta em cima do balcão (altura medida no modelo do bar)
  const contract = createContract();
  contract.group.rotation.y = Math.PI;
  contract.group.visible = false;
  root.add(contract.group);
  root.updateMatrixWorld(true);
  const ray = new THREE.Raycaster(root.localToWorld(V(0, 2.2, -1.0)), V(0, -1, 0));
  const hit = ray.intersectObject(bar.root, true).find((h) => h.point.y > 0.8 && h.point.y < 1.3);
  const CY = (hit ? root.worldToLocal(hit.point.clone()).y : 1.09) + 0.006;
  const pen = createPen();
  pen.visible = false;
  contract.group.add(pen);

  // âncoras de som
  const streetDoor = new THREE.Object3D();
  streetDoor.position.copy(street.markers['porta_dobradica'] ?? V(2.1, 1.4, -1.7));
  streetDoor.position.y = 1.4;
  street.root.add(streetDoor);
  const taxi = street.root.getObjectByName('taxi') ?? null;
  const ear = new THREE.Object3D();
  ear.position.set(-0.22, 0.02, 0.18);
  camera.add(ear);

  const lids = createEyelids();
  const subs = createSubtitles();
  // no VR a legenda não fica presa ao rosto: flutua à frente e acompanha o olhar devagar
  const subsHolder = new THREE.Group();
  subsHolder.name = 'legenda_vr';
  // as camadas só entram na câmera quando a introdução começa (antes cobririam o menu)
  let addedCamera = false;

  // ---------- o olhar ----------
  const SIGN = V(-0.05, CY, -1.01);
  const ownerFace = V(0, 1.62, -1.75);
  let xr = false;
  /**
   * Cada lugar define o ponto de vista, o enquadramento animado e o cenário
   * que se alinha ao jogador na versão VR.
   */
  type Shot = {
    from: number;
    to: number;
    at: () => THREE.Vector3;
    world: boolean;
    keys: Key[];
    holder: () => THREE.Object3D;
  };
  const SHOTS: Shot[] = [
    {
      from: -Infinity,
      to: T.door,
      at: () => (xr ? XR_STREET : streetPlace),
      world: true,
      holder: () => street.root,
      keys: [
        [0, V(0, 1.45, -14), 72],
        [1.9, V(0, 1.45, -14), 72],
        [3.3, V(-0.82, 1.5, -1.5), 66],
        [4.3, V(-0.82, 1.5, -1.5), 66],
        [5.8, V(-0.82, 1.52, -1.5), 34],
        [8.0, V(-0.82, 1.52, -1.5), 34],
        [9.0, V(-0.6, 1.5, -3.0), 72],
        [10.2, V(-0.3, 1.55, 0.4), 72],
        [11.4, V(-0.3, 1.55, 1.4), 70],
        [12.2, V(-0.3, 1.55, 1.4), 70],
        [13.4, V(2.0, 1.3, -1.7), 66],
        [17.5, V(2.0, 1.32, -1.75), 62],
      ],
    },
    {
      from: T.door,
      to: T.contract,
      at: () => (xr ? XR_DOOR : PLACES.door),
      world: false,
      holder: () => root,
      keys: [
        [T.door, V(-1.6, 1.45, -6.5), 64],
        [18.6, V(0.18, 1.58, -0.2), 12],
        [22.3, V(0.18, 1.62, -0.2), 11],
        [23.2, V(1.4, 2.4, -2.0), 56],
      ],
    },
    {
      from: T.contract,
      to: T.behind,
      at: () => PLACES.contract,
      world: false,
      holder: () => root,
      keys: [
        [T.contract, V(0, 1.75, -0.3), 60],
        [25.2, V(0, 1.75, -0.3), 60],
        [26.2, V(0, CY, -0.98), 52],
        [27.2, V(0, CY, -0.89), 20],
        [28.4, V(0.03, CY, -0.94), 13],
        [30.0, V(0.05, CY, -0.97), 12],
        [31.0, V(0, CY, -1.042), 17],
        [32.4, V(0, CY, -1.042), 16],
        [33.0, V(0, 1.9, -0.45), 56],
        [34.8, V(0, 1.92, -0.45), 56],
        [35.8, SIGN, 22],
        [41.6, SIGN, 19],
        [43.4, SIGN, 13],
        [44.2, V(0, 1.75, -0.35), 56],
        [47.4, V(0, 1.78, -0.3), 54],
      ],
    },
    {
      from: T.behind,
      to: Infinity,
      at: () => PLACES.behind,
      world: false,
      holder: () => root,
      keys: [
        [T.behind, ownerFace, 64],
        [51.2, ownerFace, 64],
        [52.4, V(0.99, 1.28, -0.12), 50],
        [55.2, V(0.99, 1.28, -0.12), 50],
        [56.4, ownerFace, 62],
        [60.6, ownerFace, 62],
        [61.8, V(-2.6, 1.0, -5.0), 66],
        [63.4, V(-2.6, 1.0, -5.0), 66],
        [64.6, ownerFace, 60],
        [71.5, ownerFace, 60],
        [72.8, V(0, 1.58, -1.75), 58], // onde ele estava: ninguém
        [73.8, V(0, 1.58, -1.75), 58],
        [74.8, V(-1.2, 1.2, -5.2), 70],
        // a porta abre e o olhar chega perto: um pouco da cidade lá fora enquanto o Executivo entra
        [76.0, V(-2.25, 1.55, -10.3), 34],
        [78.0, V(-2.15, 1.5, -9.4), 34],
        [90, V(-2.15, 1.5, -9.4), 34],
      ],
    },
  ];
  const baseFov = camera.fov;
  const look = new THREE.Vector3();
  const pos = new THREE.Vector3();
  const qa = new THREE.Quaternion();
  const qb = new THREE.Quaternion();
  const m = new THREE.Matrix4();
  const UP = V(0, 1, 0);
  const resolve = (l: Look) => (typeof l === 'function' ? l() : l);
  const toWorld = (v: THREE.Vector3, world: boolean, out: THREE.Vector3) => (world ? out.copy(v) : root.localToWorld(out.copy(v)));
  function aim(from: THREE.Vector3, target: THREE.Vector3, out: THREE.Quaternion) {
    m.lookAt(from, target, UP);
    return out.setFromRotationMatrix(m);
  }
  // ---------- VR: o mundo se ajeita em volta da cabeça a cada piscada ----------
  const head = new THREE.Vector3();
  const headQ = new THREE.Quaternion();
  const fwd = new THREE.Vector3();
  function readHead() {
    const xrCam = renderer.xr.getCamera();
    xrCam.getWorldPosition(head);
    xrCam.getWorldQuaternion(headQ);
    fwd.set(0, 0, -1).applyQuaternion(headQ);
    fwd.y = 0;
    if (fwd.lengthSq() < 1e-6) fwd.set(0, 0, -1);
    fwd.normalize();
    return Math.atan2(-fwd.x, -fwd.z);
  }
  let shotNow: Shot | null = null;
  const shotOrigin = new THREE.Vector3();
  const shotForward = new THREE.Quaternion();
  const directedRotation = new THREE.Quaternion();
  const upright = new THREE.Quaternion();
  function direct(t: number) {
    const shot = SHOTS.find((s) => t >= s.from && t < s.to)!;
    const keys = shot.keys;
    let i = keys.findIndex((k) => k[0] > t);
    if (i === -1) i = keys.length;
    const a = keys[Math.max(0, i - 1)];
    const b = keys[Math.min(keys.length - 1, i)];
    const w = a === b ? 1 : smooth(0, 1, (t - a[0]) / (b[0] - a[0]));
    if (xr) {
      if (shot !== shotNow) {
        shotNow = shot;
        shotForward.setFromAxisAngle(UP, readHead());
        shotOrigin.copy(head);
      }
      const place = shot.at();
      // Enquadra pelos mesmos alvos do notebook. O headset mantém a própria pose
      // e projeção estereoscópica; a direção atua sobre o cenário.
      aim(place, resolve(a[1]), qa);
      aim(place, resolve(b[1]), qb);
      directedRotation.slerpQuaternions(qa, qb, w).invert().premultiply(shotForward);
      directedRotation.slerp(upright, smooth(T.release - 1.4, T.release, t));
      const holder = shot.holder();
      holder.quaternion.copy(directedRotation);
      holder.position.copy(shotOrigin).sub(pos.copy(place).applyQuaternion(directedRotation));
      holder.updateMatrixWorld(true);
      return shot;
    }
    toWorld(shot.at(), shot.world, pos);
    pos.y += Math.sin(t * 1.35) * 0.006;
    pos.x += Math.sin(t * 0.43) * 0.004;
    camera.position.copy(pos);
    aim(pos, toWorld(resolve(a[1]), shot.world, look), qa);
    aim(pos, toWorld(resolve(b[1]), shot.world, look), qb);
    camera.quaternion.slerpQuaternions(qa, qb, w);
    camera.rotateX(Math.sin(t * 0.61) * 0.006 + nod(t));
    camera.rotateY(Math.sin(t * 0.37) * 0.008);
    // no fim, o zoom volta ao do jogo
    const keyFov = THREE.MathUtils.lerp(a[2], b[2], w);
    const fov = THREE.MathUtils.lerp(keyFov, baseFov, smooth(T.release - 1.4, T.release, t));
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    return shot;
  }
  function nod(t: number) {
    const k = (t - 21.2) / 1.2;
    if (k < 0 || k > 1) return 0;
    return -0.13 * Math.sin(k * Math.PI * 2) ** 2 * (1 - k * 0.4);
  }
  function lidOpen(t: number) {
    let open = 1;
    for (const [a, b, c, d] of BLINKS) {
      const closed = t < a || t > d ? 0 : t < b ? smooth(a, b, t) : t < c ? 1 : 1 - smooth(c, d, t);
      open = Math.min(open, 1 - closed);
    }
    return open;
  }

  // ---------- o que se vê ----------
  const streetFog = new THREE.FogExp2('#121a29', 0.075);
  const streetBg = new THREE.Color('#121a29');
  const saved = { fog: scene.fog, background: scene.background, environment: scene.environment };
  let streetEnv: THREE.Texture | null = null;
  let baked = false;
  let inStreetNow: boolean | null = null;
  let cleared = false;
  const hidden: THREE.Object3D[] = [];
  /** o que o jogo deixa no balcão em cima de onde o contrato desliza (comanda, espeto, campainha) */
  const atP = new THREE.Vector3();
  function coversContract(o: THREE.Object3D) {
    if (o.name === 'suporte_copos') return true;
    root.worldToLocal(o.getWorldPosition(atP));
    return Math.abs(atP.x) < 0.42 && atP.z < -0.6 && atP.z > -1.45 && atP.y > 0.95 && atP.y < 1.8;
  }
  /**
   * VR: cópias juntadas por material dos objetos do jogo (garrafas, potes, utensílios), só para
   * os planos do lado do cliente, onde ninguém mexe neles. Da porta e do contrato se vê a
   * estante inteira; com as cópias o desenho fica no custo do jogo. No posto voltam os originais.
   */
  let snap: { door: THREE.Group; contract: THREE.Group; items: THREE.Object3D[] } | null = null;
  let snapShown: THREE.Group | null = null;
  function buildSnap() {
    const skip = (o: THREE.Object3D) =>
      o === bar.root || o === owner || o === contract.group || o.name === 'customer' || o.name.startsWith('event-') || o.name.startsWith('itens_intro') || (o as THREE.Light).isLight;
    const items = root.children.filter((o) => o.visible && !skip(o));
    const make = (name: string, keep: (o: THREE.Object3D) => boolean) => {
      const g = new THREE.Group();
      g.name = name;
      for (const o of items) if (keep(o)) g.add(o.clone(true));
      mergeStatic(g);
      g.visible = false;
      root.add(g);
      return g;
    };
    const door = make('itens_intro_porta', () => true);
    const atContract = make('itens_intro_contrato', (o) => !coversContract(o));
    return { door, contract: atContract, items };
  }
  function pose(t: number, dt: number) {
    const inStreet = t < T.door;
    if (inStreet !== inStreetNow) {
      inStreetNow = inStreet;
      street.root.visible = inStreet;
      root.visible = !inStreet;
      scene.fog = inStreet ? streetFog : saved.fog;
      scene.background = inStreet ? streetBg : saved.background;
      if (!inStreet) {
        scene.environment = saved.environment;
        // a rua sai da memória: dentro do bar ela só existe pela porta
        street.root.removeFromParent();
      }
    }
    if (inStreet) {
      if (!baked) {
        street.update(t, 0);
        street.bakeEnv?.(renderer, scene);
        streetEnv = scene.environment;
        baked = true;
      }
      scene.environment = streetEnv;
      street.door.openness = 0.4 + 0.45 * smooth(12.0, 14.5, t);
      street.update(t, dt);
    }

    owner.visible = t >= T.door && t < T.fill;
    if (t < T.contract) {
      owner.position.set(0.2, 0, -0.15);
      const from = xr ? XR_DOOR : PLACES.door;
      const toPlayer = Math.atan2(-(from.x - 0.2), -(from.z + 0.15));
      owner.rotation.set(0, toPlayer + smooth(22.2, 22.9, t) * 0.9, 0);
    } else if (t < T.behind) {
      const lean = Math.max(smooth(30.6, 31.4, t) * 0.5, smooth(32.8, 33.6, t), smooth(34.8, 35.4, t)) * (1 - smooth(41.4, 43.0, t));
      owner.position.set(0, 0, -0.3 - lean * 0.1);
      owner.rotation.set(-lean * 0.13, 0, 0);
    } else {
      owner.position.set(0, 0, -1.75);
      const turn = smooth(61.0, 62.2, t) * (1 - smooth(63.6, 64.6, t));
      owner.rotation.set(0, Math.PI - turn * 0.9, 0);
    }

    contract.group.visible = t >= 25.0 && t < T.behind;
    // o lugar do cliente do jogo (a banqueta) é de onde o jogador assina: fica vazio até o turno
    for (const c of root.children) if (c.name === 'customer') c.visible = t >= T.startTurn;
    // VR, do lado do cliente: os objetos do jogo aparecem pelas cópias juntadas (menos desenhos)
    const copy = xr && snap ? (t >= T.door && t < T.contract ? snap.door : t >= T.contract && t < T.behind ? snap.contract : null) : null;
    if (snap && copy !== snapShown) {
      snapShown = copy;
      snap.door.visible = copy === snap.door;
      snap.contract.visible = copy === snap.contract;
      for (const o of snap.items) o.visible = !copy;
    }
    // o que o jogo deixa no balcão em cima do contrato (comanda, espeto, campainha) sai da frente
    const clear = t >= T.contract && t < T.behind;
    if (clear !== cleared) {
      cleared = clear;
      if (clear) {
        for (const o of root.children) if (o !== contract.group && o !== owner && o.visible && coversContract(o)) hidden.push(o);

        for (const o of hidden) o.visible = false;
      } else {
        for (const o of hidden) o.visible = true;
        hidden.length = 0;
      }
    }
    contract.group.position.set(0, CY, THREE.MathUtils.lerp(-0.55, -1.0, smooth(25.3, 26.1, t)));
    contract.setProgress(smooth(38.4, 41.4, t) ** 0.9);
    contract.setDry(smooth(41.6, 43.6, t));
    const penIn = smooth(37.8, 38.4, t) * (1 - smooth(41.5, 42.1, t));
    pen.visible = contract.group.visible && penIn > 0.01;
    if (pen.visible) {
      contract.nib(pen.position);
      const writing = t > 38.4 && t < 41.4;
      pen.position.y += writing ? Math.abs(Math.sin(t * 23)) * 0.002 : 0.004;
      pen.position.x += (1 - penIn) * 0.12;
      pen.position.z += (1 - penIn) * 0.1;
      pen.rotation.set(0.55, 0, -0.4);
    }

    // o salão: as mesas vazias até a piscada
    const full = t >= T.fill;
    for (const p of hooks.tablePeople) p.visible = full;
  }

  // ---------- sons ----------
  const lineLen = (id: LineId) => audio.duration(id) || 2.5;
  function say(id: LineId, who: string, text: string, at: THREE.Object3D | null, ref = 1.6, gain = 1) {
    audio.play(id, at, gain, { ref });
    subs.show(who, text, lineLen(id) + 0.5);
  }
  const fx = (name: IntroSound, at: THREE.Object3D | null = null, gain = 1, rate?: number) => () => void audio.play(name, at, gain, { rate });
  const EVENTS: [number, () => void][] = [
    [0.0, () => {
      audio.loop('rain', 'rain', 0, null, 16000);
      audio.loop('awning', 'awning', 0, null);
      audio.loop('city', 'city', 0, null, 16000);
      audio.fade('rain', 0.55, 2);
      audio.fade('awning', 0.32, 2);
      audio.fade('city', 0.28, 3);
    }],
    [2.0, fx('flap', null, 0.7)],
    [2.75, fx('flap', null, 0.5)],
    [3.6, fx('siren', null, 0.2)],
    [9.6, fx('step', null, 0.35)],
    [10.2, fx('heart', null, 0.5)],
    [10.8, fx('step', null, 0.3)],
    [12.0, () => {
      audio.play('creak', streetDoor, 0.9, { ref: 2 });
      audio.play('bell', streetDoor, 0.55, { ref: 2 });
    }],
    [14.4, () => {
      if (taxi) audio.loop('tires', 'tires', 0, taxi);
      audio.fade('tires', 1.1, 1.2);
    }],
    [15.4, fx('flap', null, 0.6)],
    [16.2, fx('thunder', null, 0.7)],
    [T.door, () => {
      audio.play('doorShut', null, 0.9);
      audio.fade('rain', 0.2, 0.4, 700);
      audio.fade('city', 0.08, 0.4, 500);
      audio.fade('awning', 0, 0.3);
      audio.fade('tires', 0, 0.3);
      hooks.startPiano();
    }],
    [18.8, () => say('dono_vaga', OWNER, 'Veio pela vaga?', ownerHead, 5)],
    [22.6, fx('thunder', null, 0.3, 0.85)],
    [24.1, () => say('dono_otimo', OWNER, 'Ótimo. A gente já começa. Só assina aqui.', ownerHead)],
    [25.3, fx('paper', null, 0.9)],
    [30.8, () => {
      say('dono_assina1', OWNER, 'Assina aqui.', ownerHead);
      audio.loop('heart', 'heart', 0, null);
      audio.fade('heart', 0.5, 1.5);
    }],
    [33.0, () => {
      say('dono_assina2', OWNER, 'Assina logo.', ownerHead);
      audio.play('knock', ownerHead, 0.6);
      audio.fade('heart', 0.75, 1);
    }],
    [35.0, () => {
      say('dono_assina3', OWNER, 'Assina logo, assina logo.', ownerHead);
      audio.fade('heart', 1, 1);
    }],
    [37.4, () => say('dono_assina4', OWNER, 'Assina.', ownerHead)],
    [38.4, () => {
      audio.loop('pen', 'pen', 0, null);
      audio.fade('pen', 0.8, 0.2);
    }],
    [41.4, () => {
      audio.fade('pen', 0, 0.15);
      audio.fade('heart', 0, 0.08); // o coração para junto com a caneta
    }],
    [43.8, () => say('dono_bemvindo', OWNER, 'Bem-vindo ao seu primeiro dia.', ownerHead)],
    [46.9, fx('chime', null, 0.5)],
    [T.behind, () => {
      audio.fade('rain', 0.12, 0.4, 600);
      audio.fade('city', 0.05, 0.4, 450);
    }],
    [48.5, () => audio.play('knock', ownerHead, 0.9)],
    [49.0, () => say('dono_posto', OWNER, 'Seu posto é aqui. Se pedirem alguma coisa que você nunca fez, está tudo neste livro.', ownerHead)],
    [60.0, () => say('dono_exigentes', OWNER, 'Os clientes desta casa são... exigentes.', ownerHead)],
    [66.0, () => say('dono_espera', OWNER, 'E não deixe ninguém esperando.', ownerHead)],
    ...Array.from({ length: 10 }, (_, i) => [69.8 + i * 0.85, fx('chime', null, 0.42)] as [number, () => void]),
    [T.fill, () => {
      hooks.pausePiano(true); // o piano para quando ele some
      hooks.startRoom(); // e as mesas, agora cheias, conversam
    }],
    [73.4, () => {
      audio.play('dono_aproveite', ear, 1.1, { ref: 0.6 });
      subs.show('', 'Aproveite seu primeiro dia.', lineLen('dono_aproveite') + 0.5);
    }],
    [T.startTurn, () => {
      hooks.pausePiano(false);
      bar.door.auto = true; // o cliente entra antes de devolver os controles
      opts.onStartTurn();
    }],
  ];

  let t = 0;
  let playing = false;
  let done = false;
  function finish() {
    if (done) return;
    done = true;
    playing = false;
    lids.object.removeFromParent();
    lids.setSpread(1);
    if (snap) {
      for (const o of snap.items) o.visible = true;
      snap.door.removeFromParent();
      snap.contract.removeFromParent();
      snap = null;
    }
    for (const o of hidden) o.visible = true;
    subs.object.removeFromParent();
    subsHolder.removeFromParent();
    if (xr) {
      // o posto do jogo exatamente como o "Altura" deixaria (sem giro)
      readHead();
      root.quaternion.identity();
      root.position.copy(head).sub(PLACES.behind);
      root.updateMatrixWorld(true);
    }
    owner.removeFromParent();
    contract.group.removeFromParent();
    street.root.removeFromParent();
    root.visible = true;
    scene.fog = saved.fog;
    scene.background = saved.background;
    scene.environment = saved.environment;
    for (const p of hooks.tablePeople) p.visible = true;
    if (addedCamera) camera.removeFromParent();
    camera.fov = baseFov;
    camera.updateProjectionMatrix();
    hooks.setCutscene(false);
    opts.onDone();
  }

  /**
   * Compila de uma vez os materiais da rua e do bar com o Proprietário, o contrato e o salão
   * cheio (cada combinação de luzes vira um programa novo no Three.js). Sem isso, cada piscada
   * engasgaria compilando; no óculos, um engasgo é a imagem travada no rosto. Roda com os
   * olhos fechados, antes de a cena começar. O alvo de render igual ao do pós-processamento
   * faz os programas saírem idênticos aos que serão usados.
   */
  async function warm() {
    const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
    const prev = renderer.getRenderTarget();
    const seat = root.children.filter((c) => c.name === 'customer');
    const jobs: Promise<unknown>[] = [];
    try {
      // a rua (com o reflexo do chão molhado já assado)
      if (!street.root.parent) scene.add(street.root);
      street.root.visible = true;
      root.visible = false;
      scene.fog = streetFog;
      scene.background = streetBg;
      street.update(0, 0);
      if (!baked) {
        street.bakeEnv?.(renderer, scene);
        streetEnv = scene.environment;
        baked = true;
      }
      scene.environment = streetEnv;
      // quem ainda não entrou em cena (o que encara, o táxi, o vapor) também compila agora
      const off: THREE.Object3D[] = [];
      street.root.traverse((o) => {
        if (!o.visible) off.push(o);
      });
      for (const o of off) o.visible = true;
      renderer.setRenderTarget(rt);
      jobs.push(renderer.compileAsync(scene, camera));
      for (const o of off) o.visible = false;
      // o bar com o dono, o contrato, a caneta e o salão cheio
      street.root.visible = false;
      root.visible = true;
      scene.fog = saved.fog;
      scene.background = saved.background;
      scene.environment = saved.environment;
      owner.visible = contract.group.visible = pen.visible = true;
      for (const p of hooks.tablePeople) p.visible = true;
      for (const c of seat) c.visible = true;
      if (xr && !snap) snap = buildSnap();
      if (snap) snap.door.visible = snap.contract.visible = true;
      jobs.push(renderer.compileAsync(scene, camera));
      if (snap) snap.door.visible = snap.contract.visible = false;
      // o começo do turno: sem o dono (e a luz dele), com os clientes do jogo (o Executivo entra andando)
      owner.visible = false;
      const offC: THREE.Object3D[] = [];
      for (const c of seat)
        c.traverse((o) => {
          if (!o.visible) offC.push(o);
        });
      for (const o of offC) o.visible = true;
      jobs.push(renderer.compileAsync(scene, camera));
      for (const o of offC) o.visible = false;
    } finally {
      renderer.setRenderTarget(prev);
      inStreetNow = null; // pose() refaz tudo conforme o tempo
      pose(t, 0);
    }
    await Promise.all(jobs).catch((e) => console.warn('Pré-compilação da introdução', e));
    // Prepara os enquadramentos da entrada com os olhos fechados: o primeiro
    // desenho de cada objeto também envia geometria e texturas à GPU.
    if (t < T.door) {
      const before = renderer.getRenderTarget();
      const savedPosition = root.position.clone();
      const savedRotation = root.quaternion.clone();
      street.root.visible = false;
      root.visible = true;
      scene.fog = saved.fog;
      scene.environment = saved.environment;
      owner.visible = contract.group.visible = pen.visible = true;
      if (snap) snap.door.visible = snap.contract.visible = true;
      try {
        renderer.setRenderTarget(rt);
        if (xr) {
          for (const time of [T.door, 18.6]) {
            direct(time);
            renderer.render(scene, camera);
          }
        } else renderer.render(scene, camera);
      } finally {
        if (snap) snap.door.visible = snap.contract.visible = false;
        snapShown = null;
        shotNow = null;
        root.position.copy(savedPosition);
        root.quaternion.copy(savedRotation);
        root.updateMatrixWorld(true);
        renderer.setRenderTarget(before);
        inStreetNow = null;
        pose(t, 0);
      }
    }
    rt.dispose();
  }

  return {
    ready: audio.ready.then(() => undefined),
    get t() {
      return t;
    },
    get playing() {
      return playing;
    },
    get done() {
      return done;
    },
    /** diagnóstico (testes) */
    camera,
    root,
    renderer,
    ownerParts,
    get xr() {
      return xr;
    },
    /** diagnóstico: o que está no ponto (x, y) da tela (-1..1) */
    pick(x: number, y: number) {
      const r = new THREE.Raycaster();
      r.setFromCamera(new THREE.Vector2(x, y), camera);
      const shown = (o: THREE.Object3D | null): boolean => !o || (o.visible && shown(o.parent));
      return r.intersectObject(scene, true).filter((h) => shown(h.object)).slice(0, 4).map((h) => {
        const chain: string[] = [];
        for (let q: THREE.Object3D | null = h.object; q; q = q.parent) chain.push(q.name || q.type);
        return h.distance.toFixed(2) + ' ' + chain.slice(0, 6).join(' < ');
      });
    },
    /** começa (ou pula para `from` segundos); no VR, depois de compilar tudo de olhos fechados */
    async start(from = 0) {
      t = from;
      xr = renderer.xr.isPresenting;
      shotNow = null;
      camera.add(lids.object);
      if (xr) {
        // a pálpebra cobre o campo de visão inteiro do óculos; a legenda flutua no mundo
        lids.setSpread(2.8);
        subsHolder.add(subs.object);
        scene.add(subsHolder);
      } else camera.add(subs.object);
      if (!camera.parent) {
        scene.add(camera);
        addedCamera = true;
      }
      hooks.setCutscene(true);
      lids.set(0);
      lids.update(0);
      await warm();
      if (done) return; // pulada enquanto compilava
      playing = true;
      EVENTS.find((e) => e[0] === 0)![1]();
      if (from >= T.door) EVENTS.find((e) => e[0] === T.door)![1]();
      if (from >= T.behind) EVENTS.find((e) => e[0] === T.behind)![1]();
      if (from >= T.fill) hooks.startRoom();
      if (from >= T.startTurn) EVENTS.find((e) => e[0] === T.startTurn)![1]();
      pose(t, 0);
      direct(t);
      lids.set(lidOpen(t));
      lids.update(0);
    },
    /** chamado a cada quadro pelo jogo */
    update(dt: number) {
      // depois da introdução, a chuva abafada continua e entra mais forte quando a porta abre
      if (done) {
        const open = bar.door.openness;
        audio.fade('rain', 0.1 + open * 0.35, 0.2, 700 + open * 3000);
        audio.fade('city', 0.04 + open * 0.14, 0.2, 450 + open * 2000);
        return;
      }
      if (!playing) return;
      const step = Math.min(dt, 0.1);
      const before = t;
      t += step;
      for (const [at, fn] of EVENTS) if (at > before && at <= t) fn();
      pose(t, step);
      direct(t);
      lids.set(lidOpen(t));
      lids.update(step);
      if (xr) {
        const yaw = readHead();
        subsHolder.position.copy(head);
        let d = yaw - subsHolder.rotation.y;
        d = Math.atan2(Math.sin(d), Math.cos(d));
        subsHolder.rotation.y += d * Math.min(1, step * 2.2);
        subs.update(step, 44);
      } else subs.update(step, camera.fov);
      if (t >= T.release) finish();
    },
    /** pula a introdução (Esc): vai direto para o começo do turno */
    skip() {
      if (done) return;
      if (t < T.startTurn) {
        audio.fade('heart', 0, 0.1);
        audio.fade('pen', 0, 0.1);
        audio.fade('awning', 0, 0.3);
        audio.fade('tires', 0, 0.3);
        audio.fade('rain', 0.12, 0.3, 600);
        audio.fade('city', 0.05, 0.3, 450);
        hooks.startPiano();
        hooks.startRoom();
        hooks.pausePiano(false);
        opts.onStartTurn();
      }
      if (!xr) {
        const p = root.localToWorld(PLACES.behind.clone());
        camera.position.copy(p);
        camera.quaternion.setFromRotationMatrix(m.lookAt(p, root.localToWorld(V(0, 1.45, -3)), UP));
      }
      finish();
    },
  };
}
export type GameIntro = Awaited<ReturnType<typeof createGameIntro>>;
