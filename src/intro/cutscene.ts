// A introdução inteira, como cutscene: o jogador só assiste, parado, em primeira pessoa.
// Roteiro em docs/v2/introducao_v2.md. Quatro lugares ligados por piscadas:
//   1. a rua, sob a marquise do bar (0–30 s)
//   2. logo depois da porta, olhando o salão vazio (30–41 s)
//   3. do lado do cliente, no balcão: o contrato (41–67 s)
//   4. atrás do balcão: o posto, o livro, o primeiro cliente (67 s até o fim)
// Tudo o que se vê é função do tempo `t` (dá para pular para qualquer instante com ?t=);
// os sons são eventos disparados quando o tempo passa por eles.
import * as THREE from 'three';
import { MANUAL_AT, MANUAL_TURN } from '../scene/recipe-book';
import { createMurmurs } from '../audio/room';
import { createPianist } from '../audio/piano';
import { loadBarAssets, loadModels } from '../lab/assets';
import { buildBar } from '../lab/bar';
import { STYLES } from '../lab/styles';
import { createWalkers, type Point } from '../scene/walkers';
import { createContract, createPen } from './contract';
import { createIntroAudio, type IntroSound, type LineId } from './intro-audio';
import { createEyelids, createSubtitles } from './overlay';
import { buildStreet } from './street';

const V = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z);
const smooth = (a: number, b: number, t: number) => THREE.MathUtils.smoothstep(t, a, b);

/** Os quatro lugares (o jogador nunca anda: entre um e outro, ele pisca). */
export const CUTS = { door: 30, contract: 40.8, behind: 67 } as const;
const HEAD = 1.62;
const PLACES = {
  street: null as THREE.Vector3 | null, // vem do marcador `jogador` da rua
  door: V(-2.3, HEAD, -9.3),
  contract: V(0, HEAD, -1.6),
  behind: V(0, HEAD, 0),
};
/** Caminho da porta até o banco do meio (igual ao do jogo, src/scene/customer-flow.ts). */
const FROM_DOOR: Point[] = [
  [-2.3, -10.35],
  [-2.32, -9.2],
  [-3.0, -7.6],
  [-3.05, -4.9],
  [-2.5, -3.05],
  [-1.0, -2.1],
  [0, -1.62],
];
const OWNER_NAME = 'Proprietário';

type Look = THREE.Vector3 | (() => THREE.Vector3);
/** [instante, para onde olha, campo de visão]: entre duas chaves o olhar vai suave de uma à outra */
type Key = [number, Look, number];

/** Pálpebras: [começa a fechar, fechado, começa a abrir, aberto] */
const BLINKS: [number, number, number, number][] = [
  [-1, -1, 1.2, 4.2], // acorda na chuva
  [28.4, 29.3, CUTS.door + 0.3, CUTS.door + 1.6],
  [39.5, 40.3, CUTS.contract + 0.3, CUTS.contract + 1.4],
  [65.9, 66.6, CUTS.behind + 0.3, CUTS.behind + 1.4],
  [91.9, 92.15, 92.55, 93.1], // piscada: o salão enche
];
const FILL_AT = 92.35;
const OWNER_GONE = FILL_AT; // some na piscada, junto com o salão enchendo
const EXEC_START = 95.4;

export async function createCutscene(opts: {
  scene: THREE.Scene;
  camera: THREE.PerspectiveCamera;
  renderer: THREE.WebGLRenderer;
  listener: THREE.AudioListener;
  onEnd?: () => void;
}) {
  const { scene, camera, renderer, listener } = opts;
  const style = STYLES.ambar;
  const audio = createIntroAudio(listener);

  // ---------- cenários ----------
  const street = await buildStreet(renderer);
  PLACES.street = street.player.clone();
  const bar = buildBar(style, { game: true, autoDoor: false });
  const [assets, models] = await Promise.all([
    loadBarAssets(),
    loadModels([
      'mascara_proprietario',
      'mascara_executivo',
      'mascara_pianista',
      'mascara_turista',
      'mascara_aposentado',
      'mascara_universitario',
      'props/utensilios_v2',
    ]),
  ]);
  const [owner, exec, pianist, ...rest] = models;
  const utensils = rest.pop()!;
  const tablePeople = rest;
  bar.applyAssets(assets);
  bar.root.add(new THREE.AmbientLight(style.light.ambient[0], style.light.ambient[1]));
  bar.root.add(new THREE.HemisphereLight(style.light.hemi[0], style.light.hemi[1], style.light.hemi[2]));
  // pianista de porcelana no lugar do provisório
  pianist.position.copy(bar.pianistFigure.position);
  pianist.rotation.copy(bar.pianistFigure.rotation);
  bar.pianistFigure.visible = false;
  bar.pianistFigure.parent!.add(pianist);
  // mesas: vazias até a piscada; depois, ocupadas
  bar.tableFigures.forEach((f, i) => {
    f.visible = false;
    const p = tablePeople[i];
    if (!p) return;
    p.position.copy(f.position);
    p.rotation.copy(f.rotation);
    p.visible = false;
    f.parent!.add(p);
  });
  scene.add(street.root, bar.root);

  // o livro de receitas, no mesmo lugar do jogo (src/scene/station.ts)
  const manual = new THREE.Group();
  manual.position.set(...MANUAL_AT);
  manual.rotation.y = THREE.MathUtils.degToRad(Number(MANUAL_TURN.split(' ')[1]));
  const stand = utensils.getObjectByName('atril');
  if (stand) manual.add(stand);
  const book = new THREE.Group();
  book.position.set(0, 0.25, 0);
  book.rotation.x = THREE.MathUtils.degToRad(-48);
  const cover = utensils.getObjectByName('livro');
  if (cover) book.add(cover);
  for (const [x, draw] of [
    [-0.163, bookTitlePage],
    [0.163, bookRecipePage],
  ] as const) {
    const page = new THREE.Mesh(new THREE.PlaneGeometry(0.312, 0.33), new THREE.MeshStandardMaterial({ map: draw(), roughness: 0.95 }));
    page.position.set(x, 0, 0.049);
    book.add(page);
  }
  manual.add(book);
  bar.root.add(manual);

  // o Proprietário (alto, máscara preta) e a cabeça dele (de onde sai a voz)
  owner.name = 'proprietario';
  bar.root.add(owner);
  const ownerHead = new THREE.Object3D();
  ownerHead.position.set(0, 1.78, 0);
  owner.add(ownerHead);
  // uma luz quente na frente do rosto dele (é o único iluminado no salão vazio)
  const ownerKey = new THREE.PointLight('#ffb070', 4, 3.2, 2);
  ownerKey.position.set(0.15, 2.15, -0.7);
  owner.add(ownerKey);
  // o Executivo: entra pela porta no fim. Os modelos Máscara olham para -z e o andador
  // (src/scene/walkers.ts) espera +z: um grupo girado meia volta resolve.
  const execBody = new THREE.Group();
  exec.rotation.y = Math.PI;
  execBody.add(exec);
  execBody.visible = false;
  const execHead = new THREE.Object3D();
  execHead.position.set(0, 1.6, 0);
  exec.add(execHead);
  const walkers = createWalkers(bar.root);

  // contrato e caneta: em cima do balcão (altura medida no próprio modelo)
  const contract = createContract();
  contract.group.rotation.y = Math.PI; // o topo da folha aponta para o dono, a assinatura para o jogador
  bar.root.add(contract.group);
  bar.root.updateMatrixWorld(true);
  const ray = new THREE.Raycaster(V(0, 2.2, -1.0), V(0, -1, 0));
  const hit = ray.intersectObject(bar.root, true).find((h) => h.point.y > 0.8 && h.point.y < 1.3);
  const counterTop = hit ? hit.point.y : 1.09;
  const CONTRACT_Y = counterTop + 0.004 + 0.002; // metade da prancheta + 2 mm
  const pen = createPen();
  pen.visible = false;
  contract.group.add(pen);

  // âncoras de som
  const streetDoor = new THREE.Object3D();
  streetDoor.position.copy(street.markers['porta_dobradica'] ?? V(2.1, 1.3, -1.7));
  streetDoor.position.y = 1.4;
  street.root.add(streetDoor);
  const taxi = street.root.getObjectByName('taxi') ?? null;
  const pianoAnchor = new THREE.Object3D();
  scene.add(pianoAnchor);
  const ear = new THREE.Object3D(); // atrás da orelha direita (o sussurro)
  ear.position.set(-0.22, 0.02, 0.18);
  camera.add(ear);

  // camadas presas à visão
  const lids = createEyelids();
  const subs = createSubtitles();
  camera.add(lids.object, subs.object);
  if (!camera.parent) scene.add(camera);

  const pianistAudio = createPianist(listener, pianoAnchor, bar.strike);
  const murmurs = createMurmurs(listener, bar.murmurAnchors);

  // ---------- olhar (a câmera é dirigida; no VR seria só a posição) ----------
  const execFace = () => exec.getWorldPosition(new THREE.Vector3()).add(V(0, 1.55, 0));
  const P = PLACES.street!;
  const SIGN = V(-0.05, CONTRACT_Y, -1.010);
  const SHOTS: { from: number; to: number; at: THREE.Vector3; keys: Key[] }[] = [
    {
      from: -Infinity,
      to: CUTS.door,
      at: P,
      keys: [
        [0, V(0, 1.45, -14), 72],
        [2.4, V(0, 1.45, -14), 72],
        [4.4, V(-0.82, 1.5, -1.5), 66],
        [6.0, V(-0.82, 1.5, -1.5), 66],
        [9.0, V(-0.82, 1.52, -1.5), 34],
        [11.0, V(-0.82, 1.52, -1.5), 34],
        [12.2, V(-0.6, 1.5, -3.0), 72],
        [13.4, V(-0.3, 1.55, 0.4), 72],
        [14.8, V(-0.3, 1.55, 1.4), 70],
        [16.0, V(-0.82, 1.55, -1.5), 60],
        [17.6, V(-0.82, 1.55, -1.5), 60],
        [19.4, V(2.0, 1.3, -1.7), 66],
        [25.6, V(2.0, 1.32, -1.75), 62],
        [27.4, V(-1.8, 1.15, -7), 70],
        [29.4, V(-1.9, 1.1, -8), 70],
      ],
    },
    {
      from: CUTS.door,
      to: CUTS.contract,
      at: PLACES.door,
      keys: [
        [CUTS.door, V(-1.6, 1.45, -6.5), 64],
        [33.0, V(0.18, 1.55, -0.2), 22],
        [37.0, V(0.18, 1.6, -0.2), 20],
        [39.5, V(1.4, 2.4, -2.0), 56],
      ],
    },
    {
      from: CUTS.contract,
      to: CUTS.behind,
      at: PLACES.contract,
      keys: [
        [CUTS.contract, V(0, 1.75, -0.3), 60],
        [43.0, V(0, 1.75, -0.3), 60],
        [44.2, V(0, CONTRACT_Y, -0.980), 52],
        [45.4, V(0, CONTRACT_Y, -0.890), 20],
        [46.6, V(0.03, CONTRACT_Y, -0.940), 13],
        [48.2, V(0.05, CONTRACT_Y, -0.970), 12],
        [49.4, V(0, CONTRACT_Y, -1.042), 17],
        [50.4, V(0, CONTRACT_Y, -1.042), 16],
        [51.0, V(0, 1.9, -0.45), 56],
        [52.2, V(0, 1.92, -0.45), 56],
        [53.2, SIGN, 22],
        [58.6, SIGN, 19],
        [61.6, SIGN, 13],
        [62.6, V(0, 1.75, -0.35), 56],
        [65.9, V(0, 1.78, -0.3), 54],
      ],
    },
    {
      from: CUTS.behind,
      to: Infinity,
      at: PLACES.behind,
      keys: [
        [CUTS.behind, V(0, 1.62, -1.75), 64],
        [71.2, V(0, 1.62, -1.75), 64],
        [72.6, V(0.99, 1.28, -0.12), 50],
        [75.4, V(0.99, 1.28, -0.12), 50],
        [76.6, V(0, 1.62, -1.75), 62],
        [81.4, V(0, 1.62, -1.75), 62],
        [82.8, V(-2.6, 1.0, -5.0), 66],
        [84.4, V(-2.6, 1.0, -5.0), 66],
        [85.6, V(0, 1.64, -1.75), 60],
        [91.8, V(0, 1.64, -1.75), 60],
        [94.0, V(0, 1.6, -1.75), 58], // onde ele estava: ninguém
        [95.0, V(-1.2, 1.2, -5.2), 70],
        [96.0, V(-2.3, 1.45, -10), 58],
        [97.6, V(-2.3, 1.45, -10), 58],
        [99.0, execFace, 62],
        [130, execFace, 62],
      ],
    },
  ];

  const look = new THREE.Vector3();
  const qa = new THREE.Quaternion();
  const qb = new THREE.Quaternion();
  const m = new THREE.Matrix4();
  const UP = V(0, 1, 0);
  const resolve = (l: Look) => (typeof l === 'function' ? l() : l);
  function aim(pos: THREE.Vector3, target: THREE.Vector3, out: THREE.Quaternion) {
    m.lookAt(pos, target, UP);
    return out.setFromRotationMatrix(m);
  }
  function direct(t: number) {
    const shot = SHOTS.find((s) => t >= s.from && t < s.to)!;
    const keys = shot.keys;
    let i = keys.findIndex((k) => k[0] > t);
    if (i === -1) i = keys.length;
    const a = keys[Math.max(0, i - 1)];
    const b = keys[Math.min(keys.length - 1, i)];
    const w = a === b ? 1 : smooth(0, 1, (t - a[0]) / (b[0] - a[0]));
    // respiração e um leve balanço da cabeça
    camera.position.copy(shot.at);
    camera.position.y += Math.sin(t * 1.35) * 0.006;
    camera.position.x += Math.sin(t * 0.43) * 0.004;
    aim(camera.position, look.copy(resolve(a[1])), qa);
    aim(camera.position, look.copy(resolve(b[1])), qb);
    camera.quaternion.slerpQuaternions(qa, qb, w);
    camera.rotateX(Math.sin(t * 0.61) * 0.006 + nod(t));
    camera.rotateY(Math.sin(t * 0.37) * 0.008);
    const fov = THREE.MathUtils.lerp(a[2], b[2], w);
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
    return shot;
  }
  /** o aceno de "sim" (o jogador não responde: o corpo responde por ele) */
  function nod(t: number) {
    const k = (t - 35.4) / 1.3;
    if (k < 0 || k > 1) return 0;
    return -0.13 * Math.sin(k * Math.PI * 2) ** 2 * (1 - k * 0.4);
  }
  function lidOpen(t: number) {
    let open = 1;
    for (const [a, b, c, d] of BLINKS) {
      const closed = t < a || t > d ? 0 : t < b ? smooth(a, b, t) : t < c ? 1 : 1 - smooth(c, d, t);
      open = Math.min(open, 1 - closed);
    }
    if (endAt !== null) open = Math.min(open, 1 - smooth(endAt, endAt + 2.6, t));
    return open;
  }

  // ---------- o que se vê, em função do tempo ----------
  const streetFog = new THREE.FogExp2('#121a29', 0.068);
  const streetBg = new THREE.Color('#121a29');
  const barFog = new THREE.FogExp2(style.fog.color, style.fog.density);
  const barBg = new THREE.Color(style.background);
  let streetEnv: THREE.Texture | null = null;
  let baked = false;
  function pose(t: number, dt: number) {
    const inStreet = t < CUTS.door;
    street.root.visible = inStreet;
    bar.root.visible = !inStreet;
    scene.fog = inStreet ? streetFog : barFog;
    scene.background = inStreet ? streetBg : barBg;
    if (inStreet && !baked) {
      street.update(t, 0);
      street.bakeEnv?.(renderer, scene);
      streetEnv = scene.environment;
      baked = true;
    }
    scene.environment = inStreet ? streetEnv : null;
    if (inStreet) {
      street.door.openness = 0.4 + 0.45 * smooth(17.3, 20.5, t);
      street.update(t, dt);
      pianoAnchor.position.set(4.2, 1.2, -1.7); // o piano lá dentro, abafado pela porta
    } else {
      bar.update(t, dt);
      bar.root.updateMatrixWorld();
      bar.pianoAnchor.getWorldPosition(pianoAnchor.position);
    }

    // o Proprietário
    owner.visible = t >= CUTS.door && t < OWNER_GONE;
    if (t < CUTS.contract) {
      owner.position.set(0.2, 0, -0.15);
      const toPlayer = Math.atan2(-(PLACES.door.x - 0.2), -(PLACES.door.z + 0.15));
      // olha o relógio na parede antes de piscar
      owner.rotation.set(0, toPlayer + smooth(38.2, 39.2, t) * 0.9, 0);
    } else if (t < CUTS.behind) {
      // pressa: se debruça sobre o balcão a cada "assina"
      const lean = Math.max(smooth(47.6, 48.6, t) * 0.5, smooth(50.0, 50.8, t), smooth(52.2, 52.8, t) * 1.0) * (1 - smooth(58.4, 60.0, t));
      owner.position.set(0, 0, -0.3 - lean * 0.1);
      owner.rotation.set(-lean * 0.13, 0, 0);
    } else {
      owner.position.set(0, 0, -1.75);
      // ao dizer "exigentes" vira o rosto para o salão vazio
      const turn = smooth(81.2, 82.4, t) * (1 - smooth(84.6, 85.6, t));
      owner.rotation.set(0, Math.PI - turn * 0.9, 0);
    }

    // o contrato: desliza do lado dele até o jogador; a assinatura vai aparecendo e seca vermelha
    contract.group.visible = t >= 42.6 && t < CUTS.behind;
    contract.group.position.set(0, CONTRACT_Y, THREE.MathUtils.lerp(-0.55, -1.0, smooth(43.0, 44.0, t)));
    contract.setProgress(smooth(54.6, 58.2, t) ** 0.9);
    contract.setDry(smooth(58.6, 61.6, t));
    const penIn = smooth(53.8, 54.6, t) * (1 - smooth(58.3, 59.0, t));
    pen.visible = contract.group.visible && penIn > 0.01;
    if (pen.visible) {
      const nib = contract.nib(new THREE.Vector3());
      const writing = t > 54.6 && t < 58.2;
      pen.position.copy(nib);
      pen.position.y += writing ? Math.abs(Math.sin(t * 23)) * 0.002 : 0.004;
      // chega de baixo, pela direita do jogador, e vai embora do mesmo jeito
      pen.position.x += (1 - penIn) * 0.12;
      pen.position.z += (1 - penIn) * 0.1;
      pen.rotation.set(0.55, 0, -0.4);
    }

    // o salão: vazio até a piscada, cheio depois
    const full = t >= FILL_AT;
    for (const p of tablePeople) p.visible = full;
  }

  // ---------- sons ----------
  const lineLen = (id: LineId) => audio.duration(id) || 2.5;
  function say(id: LineId, who: string, text: string, at: THREE.Object3D | null, ref = 1.6, gain = 1) {
    audio.play(id, at, gain, { ref });
    subs.show(who, text, lineLen(id) + 0.6);
  }
  const fx = (name: IntroSound, at: THREE.Object3D | null = null, gain = 1, rate?: number) => () => void audio.play(name, at, gain, { rate });
  const EVENTS: [number, () => void][] = [
    // rua
    [0.0, () => {
      audio.loop('rain', 'rain', 0, null, 16000);
      audio.loop('awning', 'awning', 0, null);
      audio.loop('city', 'city', 0, null, 16000);
      audio.fade('rain', 0.55, 3);
      audio.fade('awning', 0.32, 3);
      audio.fade('city', 0.28, 4);
      pianistAudio.start();
    }],
    [2.0, fx('flap', null, 0.7)],
    [2.75, fx('flap', null, 0.5)],
    [4.5, fx('siren', null, 0.22)],
    [12.0, fx('step', null, 0.35)],
    [12.6, fx('heart', null, 0.5)],
    [13.4, fx('step', null, 0.3)],
    [15.0, fx('flap', null, 0.8)],
    [15.75, fx('flap', null, 0.55)],
    [17.3, () => {
      audio.play('creak', streetDoor, 0.9, { ref: 2 });
      audio.play('bell', streetDoor, 0.55, { ref: 2 });
    }],
    [24.5, () => {
      if (taxi) audio.loop('tires', 'tires', 0, taxi);
      audio.fade('tires', 1.1, 1.5);
    }],
    [27.6, fx('thunder', null, 0.7)],
    // porta
    [CUTS.door, () => {
      audio.play('doorShut', null, 0.9);
      audio.fade('rain', 0.2, 0.5, 700);
      audio.fade('city', 0.08, 0.5, 500);
      audio.fade('awning', 0, 0.4);
      audio.fade('tires', 0, 0.3);
    }],
    [33.0, () => say('dono_vaga', OWNER_NAME, 'Veio pela vaga?', ownerHead, 5)],
    [38.4, fx('thunder', null, 0.35, 0.85)],
    // contrato
    [41.6, () => say('dono_otimo', OWNER_NAME, 'Ótimo. A gente já começa. Só assina aqui.', ownerHead)],
    [43.0, fx('paper', null, 0.9)],
    [47.8, () => {
      say('dono_assina1', OWNER_NAME, 'Assina aqui.', ownerHead);
      audio.loop('heart', 'heart', 0, null);
      audio.fade('heart', 0.5, 2);
    }],
    [50.2, () => {
      say('dono_assina2', OWNER_NAME, 'Assina logo.', ownerHead);
      audio.play('knock', ownerHead, 0.6);
      audio.fade('heart', 0.75, 1);
    }],
    [52.2, () => {
      say('dono_assina3', OWNER_NAME, 'Assina logo, assina logo.', ownerHead);
      audio.fade('heart', 1, 1);
    }],
    [54.6, () => {
      audio.loop('pen', 'pen', 0, null);
      audio.fade('pen', 0.8, 0.2);
    }],
    [55.6, () => say('dono_assina4', OWNER_NAME, 'Assina.', ownerHead)],
    [58.2, () => {
      audio.fade('pen', 0, 0.15);
      audio.fade('heart', 0, 0.08); // o coração para junto com a caneta
    }],
    [62.4, () => say('dono_bemvindo', OWNER_NAME, 'Bem-vindo ao seu primeiro dia.', ownerHead)],
    [65.6, fx('chime', null, 0.5)],
    // atrás do balcão
    [CUTS.behind, () => {
      audio.fade('rain', 0.12, 0.5, 600);
      audio.fade('city', 0.05, 0.5, 450);
    }],
    [67.9, () => audio.play('knock', ownerHead, 0.9)],
    [69.0, () => say('dono_posto', OWNER_NAME, 'Seu posto é aqui. Se pedirem alguma coisa que você nunca fez, está tudo neste livro.', ownerHead)],
    [80.2, () => say('dono_exigentes', OWNER_NAME, 'Os clientes desta casa são... exigentes.', ownerHead)],
    [86.4, () => say('dono_espera', OWNER_NAME, 'E não deixe ninguém esperando.', ownerHead)],
    ...Array.from({ length: 10 }, (_, i) => [90.6 + i * 1.25, fx('chime', null, 0.42)] as [number, () => void]),
    [FILL_AT + 0.2, () => {
      murmurs.start();
      murmurs.setLevel(1);
    }],
    [94.0, () => {
      bar.door.hold = 9;
      audio.play('bell', bar.doorAnchor, 0.7, { ref: 3 });
      audio.play('creak', bar.doorAnchor, 0.6, { ref: 3 });
      audio.fade('rain', 0.3, 0.6, 2400); // a chuva entra junto com a porta aberta
      audio.fade('city', 0.12, 0.6, 1800);
    }],
    [OWNER_GONE, () => pianistAudio.setPaused(true)],
    [96.2, () => {
      audio.play('dono_aproveite', ear, 1.1, { ref: 0.6 });
      subs.show('', 'Aproveite seu primeiro dia.', lineLen('dono_aproveite') + 0.6);
    }],
    [100.5, () => {
      audio.fade('rain', 0.12, 1.5, 600);
      audio.fade('city', 0.05, 1.5, 450);
    }],
  ];

  let started = false;
  let execWalking = false;
  let arrived: number | null = null;
  let endAt: number | null = null;
  let ended = false;
  let t = 0;
  function startExec(now: number) {
    execWalking = true;
    execBody.visible = true;
    walkers.walk(execBody, FROM_DOOR, {
      speed: 1.0,
      endYaw: 0,
      onStep: (where) => audio.play('step', where, 0.55, { ref: 1.4 }),
      onDone: () => {
        arrived = Math.max(now, t);
      },
    });
  }

  const ready = audio.ready.then(() => undefined);

  return {
    ready,
    /** começa (ou pula para `from` segundos), com som */
    start(from = 0) {
      t = from;
      started = true;
      // ao pular, liga os laços como estariam
      for (const [at, fn] of EVENTS) if (at === 0) fn();
      if (from >= CUTS.door) EVENTS.find((e) => e[0] === CUTS.door)![1]();
      if (from >= CUTS.behind) EVENTS.find((e) => e[0] === CUTS.behind)![1]();
      if (from >= FILL_AT) murmurs.start();
      if (from > EXEC_START) {
        startExec(EXEC_START);
        // adianta o andar até o instante pedido
        for (let s = EXEC_START; s < from; s += 1 / 30) {
          t = s;
          walkers.update(1 / 30);
        }
        t = from;
      }
    },
    update(dt: number) {
      const step = started ? Math.min(dt, 0.1) : 0;
      const before = t;
      t += step;
      for (const [at, fn] of EVENTS) if (at > before && at <= t) fn();
      if (started && !execWalking && t >= EXEC_START) startExec(t);
      walkers.update(step);
      if (arrived !== null) {
        const a = arrived;
        if (before < a + 0.9 && t >= a + 0.9) {
          say('executivo_pedido', 'Cliente', 'Boa noite. Uma Cuba Libre, por favor.', execHead, 2);
          pianistAudio.setPaused(false);
        }
        if (endAt === null) endAt = a + 0.9 + lineLen('executivo_pedido') + 1.6;
      }
      pose(t, step);
      direct(t);
      lids.set(started ? lidOpen(t) : 0);
      lids.update(step);
      subs.update(step, camera.fov);
      if (endAt !== null && !ended && t > endAt + 2.8) {
        ended = true;
        audio.stopAll();
        pianistAudio.finale();
        opts.onEnd?.();
      }
    },
    get t() {
      return t;
    },
    /** para as imagens de conferência: congela um instante sem som */
    freezeAt(at: number) {
      started = true;
      t = at;
      if (at > EXEC_START && !execWalking) {
        startExec(EXEC_START);
        for (let s = EXEC_START; s < at; s += 1 / 30) {
          t = s;
          walkers.update(1 / 30);
        }
        t = at;
      }
      pose(t, 0);
      direct(t);
      lids.set(lidOpen(t));
      lids.update(0);
      started = false;
    },
    showSubtitle(who: string, text: string) {
      subs.show(who, text, 9999);
      subs.update(1, camera.fov);
    },
  };
}
export type Cutscene = Awaited<ReturnType<typeof createCutscene>>;

// ---------- páginas do livro (só para a introdução) ----------
function pageCanvas(paint: (g: CanvasRenderingContext2D, w: number, h: number) => void) {
  const w = 512;
  const h = Math.round(512 * (0.33 / 0.312));
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  g.fillStyle = '#ddcfa8';
  g.fillRect(0, 0, w, h);
  g.strokeStyle = 'rgba(90,60,30,0.35)';
  g.lineWidth = 2;
  g.strokeRect(24, 24, w - 48, h - 48);
  g.fillStyle = '#2a1a0e';
  g.textAlign = 'center';
  paint(g, w, h);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
function bookTitlePage() {
  return pageCanvas((g, w, h) => {
    g.font = '700 46px "Cinzel", Georgia, serif';
    g.fillText('RECEITAS', w / 2, h * 0.36);
    g.fillText('DA CASA', w / 2, h * 0.46);
    g.font = 'italic 500 30px "Cormorant Garamond", Georgia, serif';
    g.fillText('On the House', w / 2, h * 0.58);
    g.font = 'italic 500 22px "Cormorant Garamond", Georgia, serif';
    g.fillText('nunca recuse um drink', w / 2, h * 0.86);
  });
}
function bookRecipePage() {
  return pageCanvas((g, w, h) => {
    g.font = '700 40px "Cinzel", Georgia, serif';
    g.fillText('CUBA LIBRE', w / 2, h * 0.16);
    g.font = '500 28px "Cormorant Garamond", Georgia, serif';
    g.textAlign = 'left';
    const lines = ['Copo alto', 'Gelo até a borda', 'Rum, uma dose', 'Cola até quase encher', 'Uma fatia de limão', '', 'Sirva sem demora.'];
    lines.forEach((l, i) => g.fillText(l, 70, h * 0.3 + i * 44));
  });
}
