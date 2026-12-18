import { QUEST } from '../app/device';
// Monta a estação do bartender (greybox) e liga as regras do jogo à cena.
// Porta do station.js do protótipo A-Frame, com as mesmas posições em metros.
import * as THREE from 'three';
import { BOOK_RECIPES, GLASSES, INGREDIENTS, ORDERS } from '../domain/game.js';
import { bottleShelves, bottleX } from '../interaction/bottle-placement.js';
import { ART_Y, mountArtBar } from './art-bar';
import { customerCast, dressBottle, dressGlass, dressUtensils, loadUtensils } from './dress';
import { BASE, GLASS_SHAPES } from './glass-shapes.js';
import { bindControls } from '../interaction/controls';
import { box, cone, customer, cylinder, group, rotate, room, sphere, torus, type Vec3 } from './blockout';
import { bookPage, choicePlate, demoEndCard, floatingWord, fontsReady, medallion, namePlaque, paperLabel, plaque, subtitle, ticket, type Panel } from '../ui/world-ui';
import { DEMO } from '../domain/demo.js';
import { talkScene, type TalkView } from './talk-scene';
import { buildEvents, specimen } from './environment';
import { createPianist } from '../audio/piano';
import { createMurmurs } from '../audio/room';
import { createCustomerVoices, type VoiceLine } from '../audio/voices';
import { spiderSwarm } from './spider-swarm';
import { createFoley, type FoleyName } from '../audio/foley';
import { tipJar } from './tip-jar';
import { loadModels } from '../lab/assets';
import { MANUAL_AT, MANUAL_TURN, tetheredBook } from './recipe-book';
import { toolDrawer } from './tool-drawer';
import type { Action, Item, Result } from './types';
import { vesselFeedback } from './vessel-feedback';
import { customerFlow } from './customer-flow';
import { faceMoods } from './face-mood';
import { glassContents } from './glass-contents';
import { bodyPiece, playerBody, TOOL_REACH, type Side } from './body';
import { bodyEffects } from './body-effects';
import { isBodyPart, TOOL_NAME, toolFor } from '../domain/body.js';

const colors: Record<string, string> = {
  rum: '#b66e35', cola: '#74483e', lime: '#9caf57', ice: '#b2e3e4', cachaca: '#afc28d', sugar: '#f0dfc1',
  whisky: '#bd8244', lemon_juice: '#e6c979', sugar_syrup: '#c48d7b', tequila: '#c39b5c', orange_liqueur: '#cd8645',
  gin: '#749e8c', tonic_water: '#dfe9d6', campari: '#a04e50', sweet_vermouth: '#8d5355', mint: '#38784f', soda_water: '#97b9c2',
  dry_vermouth: '#b3b87d', vodka: '#98b5c4', ginger_beer: '#a6894d', angostura: '#5a1f12', licor_cafe: '#2b160b',
};
/** Pires na bancada onde cai a parte do corpo tirada (drinks corporais). */
const BODY_SPOT: Vec3 = [0.2, 1.085, -0.545];
const portions: Record<string, Vec3> = { lime: [0.39, 1.19, -0.7], mint: [0.64, 1.19, -0.7], ice: [-0.97, 1.17, 0.01] };

export interface StationCallbacks {
  onAction?: (action: Action) => Result;
  onFeedback?: (message: string) => void;
  onEventCue?: (id: string) => void;
  onPage?: (index: number) => void;
  /** As respostas da conversa apareceram ou sumiram (o caderno HTML acompanha). */
  onTalkReady?: (ready: boolean) => void;
}

export interface StationContext {
  scene: THREE.Scene;
  gl: THREE.WebGLRenderer;
  camera: () => THREE.Camera;
  stage: HTMLElement;
}

export type Station = ReturnType<typeof mountStation>;

export function mountStation(ctx: StationContext, session: any, callbacks: StationCallbacks = {}) {
  const { scene, gl } = ctx;
  const root = group(scene);
  root.name = 'station-world';
  const items = new Map<string, Item>();
  // Toda a interface no mundo vem de src/ui/world-ui.ts (desenhada do zero, diegética).
  const panels: Panel[] = [];
  const keepPanel = <T extends Panel>(p: T) => (panels.push(p), p);
  const engraved = (parent: THREE.Object3D, at: Vec3, w: number, h: number, rotation: Vec3, text: string) =>
    keepPanel(plaque(parent, at, w, h, rotation, text));
  function target(id: string, name: string, at: Vec3, held = false, parent: THREE.Object3D = root) {
    const obj = group(parent, at);
    obj.name = id;
    items.set(id, { id, name, obj, held, home: new THREE.Vector3(...at) });
    return obj;
  }
  room(root, { visible: false });
  // Colisores invisíveis do armário de trás e das prateleiras (estante aproximada).
  const collider = (at: Vec3, size: Vec3) => (box(root, at, size, '#000').visible = false);
  collider([0, 0.526, 0.64], [5.3, 1.052, 0.56]);
  collider([0, 1.472, 0.83], [4.8, 0.04, 0.3]);
  collider([0, 1.912, 0.83], [4.8, 0.04, 0.3]);
  collider([0, 1.85, 1.0], [5, 1.6, 0.03]);
  const art = mountArtBar(root, scene, (x, z, y) =>
    Math.abs(x) < 0.55 && bottleShelves.some((row) => Math.abs(row.top - y) < 0.1 && Math.abs(row.z - z) < 0.2),
  );
  // Som do salão: o pianista e o murmúrio das mesas, posicionais (o ouvido é a câmera/cabeça).
  const listener = new THREE.AudioListener();
  ctx.camera().add(listener);
  const pianist = createPianist(listener, art.bar.pianoAnchor, (hand) => art.bar.strike(hand));
  const murmurs = createMurmurs(listener, art.bar.murmurAnchors);
  // Sons do balcão (coqueteleira, colher, pilão, líquido, passos, sino da porta).
  const foley = createFoley(listener, root);
  // Voz dos clientes (gibberish): sai de onde fica a cabeça de quem está no balcão.
  const voiceAnchor = new THREE.Object3D();
  voiceAnchor.position.set(0, 1.55, -1.45);
  root.add(voiceAnchor);
  const voices = createCustomerVoices(listener, voiceAnchor);
  let lastVoiceKey = '';
  /** O cliente no balcão fala a fala que a legenda mostra (pedido, pergunta ou reclamação). */
  function updateVoice() {
    const st = session.state;
    const order = session.order;
    const here = Boolean(order && customers?.isHere(st.orderIndex));
    if (!order || !here || cutscene || st.paused || st.phase !== 'playing') {
      if (lastVoiceKey) voices.stop();
      lastVoiceKey = '';
      if (order && !here) voices.prefetch(order.id);
      return;
    }
    // Conversa (conversation.js): cada fala tem a sua voz; a do próprio bartender fica muda.
    const talk = session.talk as TalkView | null;
    const said = utterance();
    const line: VoiceLine | null = st.complaint
      ? (('reclama' + Math.min(3, Math.max(1, st.orderMistakes))) as VoiceLine)
      : talk
        ? said?.speaker === 'barman'
          ? null
          : ((said?.voice as VoiceLine | null) ?? 'pergunta')
        : 'pedido';
    const key = st.orderIndex + ':' + (talk?.id ?? '') + ':' + (said === (talk as { then?: unknown } | null)?.then ? 'then' : '') + line + ':' + st.complaint;
    if (key === lastVoiceKey) return;
    lastVoiceKey = key;
    if (!line) voices.stop();
    else if (soundOn) voices.say(order.id, line);
  }
  // ---- O piano reage ao que acontece (Felipe, 11/12/2026: "Ele não está reagindo ao que realmente
  // acontece"). Pedido estranho no balcão: a música fica estranha enquanto ele está ali. Reclamação:
  // acorde azedo. Drink aceito: a frase resolve. Arrancar uma parte do corpo ou o Detetive virando
  // de costas: um "bram" e o pianista para.
  const STRANGE_ORDER = (o: (typeof ORDERS)[number]) =>
    Boolean(o.event) || Object.keys(o.ingredients).some((id) => (INGREDIENTS as Record<string, { body?: boolean; special?: boolean }>)[id]?.special);
  const swarm = spiderSwarm(root, () => utensil?.('aranha') ?? null);
  const swarmHands = [new THREE.Vector3(), new THREE.Vector3()];
  const swarmSpot = new THREE.Vector3();
  let swarmWasTaken = false;
  /** Qualquer aranha de fio do bando pode ser pega: a do pedido vai para a que a mão alcançou. */
  function updateSwarmGrab() {
    const ev = session.state.event;
    const spiderOrder = ev?.ingredient === 'spider';
    if (spiderOrder && ev.status === 'collected' && swarmWasTaken) {
      swarm.keepTaken();
      swarmWasTaken = false;
    }
    const hands: THREE.Vector3[] = [];
    if (spiderOrder && ev.status === 'available' && !cutscene) {
      for (const [i, side] of (['left', 'right'] as const).entries()) {
        const h = controls.handObject(side);
        if (h) hands.push(root.worldToLocal(h.getWorldPosition(swarmHands[i])));
      }
    }
    const at = swarm.nearest(hands, 0.3, swarmSpot);
    events.spiderAt = at;
    swarmWasTaken = Boolean(at);
  }
  let musicHere = -1;
  let musicComplaint = '';
  let musicDone = 0;
  function updateMusic() {
    const st = session.state;
    const order = session.order;
    const here = order && st.phase === 'playing' && !cutscene && customers?.isHere(st.orderIndex) ? st.orderIndex : -1;
    pianist.setStrange(Boolean(order && here >= 0 && STRANGE_ORDER(order)));
    swarm.set(Boolean(order && here >= 0 && order.event === 'spider'));
    if (here !== musicHere) {
      if (here >= 0 && order && STRANGE_ORDER(order)) pianist.sting(order.customer === 'Proprietário' ? 'bram' : 'creep');
      musicHere = here;
    }
    if (st.complaint && st.complaint !== musicComplaint) pianist.sting('sour');
    musicComplaint = st.complaint;
    if (st.completed > musicDone) pianist.sting('resolve');
    musicDone = st.completed;
  }
  let soundOn = true;
  const illuminate = (act: number) => {
    art.setAct(act);
    pianist.setAct(act);
    // O salão vai se calando enquanto a noite piora.
    murmurs.setLevel(soundOn ? ({ 1: 1, 2: 0.65, 3: 0.3, 4: 0.12 } as Record<number, number>)[act] ?? 0.12 : 0);
  };
  // ?leve: perfil do Quest também no computador (testes automáticos e máquinas fracas).
  const lightMode = typeof location !== 'undefined' && new URLSearchParams(location.search).has('leve');
  let lastMode: string | null = null;
  /** introdução (src/intro/game-intro.ts) rodando: some a interface do mundo */
  let cutscene = false;
  const showTips = tipJar(root, (parent, at, w, h) => keepPanel(paperLabel(parent, at, w, h, [0, 0, 0], { title: 'Gorjetas' })), ORDERS.length * 10);
  const person = target('customer', 'Cliente', [0, 0, -1.53]);
  const faces = faceMoods();
  let moodLevel = 0,
    moodOrder = -1;
  // Terceiro erro: algo estranho. O cliente se inclina devagar na direção do bartender, as
  // luzes falham por alguns segundos e o salão se cala; depois tudo volta, menos o rosto.
  function somethingWrong(model: THREE.Object3D | null) {
    if (!model) return;
    const act = session.order?.act ?? 1;
    const start = performance.now();
    const lean = () => {
      const k = Math.min(1, (performance.now() - start) / 2500);
      model.rotation.x = -0.14 * Math.sin(k * Math.PI);
      if (k < 1) requestAnimationFrame(lean);
      else model.rotation.x = 0;
    };
    requestAnimationFrame(lean);
    let flips = 0;
    const flicker = () => {
      illuminate(flips % 2 ? act : 4);
      art.setPower(flips % 2 ? 1 : 0.12); // as luminárias também falham (setPower, art-bar.ts)
      murmurs.setLevel(0);
      if (++flips < 9) setTimeout(flicker, 90 + Math.random() * 260);
      else {
        illuminate(act);
        art.setPower(1);
      }
    };
    flicker();
  }
  // A mão estendida fica sobre o balcão, mais perto do bartender (alcance em VR).
  const hand = target('receiving-hand', 'Entregar na mão', [0.21, 1.25, 0.72], false, person);
  const drawBlocks = customer(person, hand);
  const blockParts = person.children.filter((child) => child !== hand);
  const cast = customerCast(person, art.stool);
  function prefetchCustomer(index: number) {
    if (!cast.models[index - 1]) return;
    void cast.load(index).catch(() => {}); // a chegada tenta de novo se a rede falhar
  }
  // O cliente de blocos do protótipo nunca aparece: só o modelo Máscara (customer-flow.ts).
  for (const part of blockParts) part.visible = false;
  let servedType: string | null = null; // copo do último drink, para o cliente levar
  let customers: ReturnType<typeof customerFlow> | null = null;
  function drawCustomer(index: number, visible: boolean, served = false) {
    drawBlocks(index, visible);
    person.visible = true;
    for (const part of blockParts) part.visible = false;
    customers?.show(index, visible, served);
    if (QUEST && visible && !cutscene) prefetchCustomer(index + 1);
  }
  // Comanda: papel espetado num suporte de latão no balcão, inclinado para o bartender.
  const spike = group(root, [0.1, 1.084, -0.985]);
  const brassMat = new THREE.MeshStandardMaterial({ color: '#b8893f', metalness: 1, roughness: 0.32 });
  const spikeBase = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.034, 0.012, 24), brassMat);
  spikeBase.position.y = 0.008;
  const spikeRod = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.2, 8), brassMat);
  spikeRod.position.set(0, 0.11, -0.014);
  spikeRod.rotation.x = -0.21;
  spike.add(spikeBase, spikeRod);
  const slip = keepPanel(ticket(spike, [0, 0.14, -0.006], 0.17, 0.24, [-12, 0, 0]));
  // Fala do cliente: legenda de cinema ao lado do rosto, sobre o salão escuro (não cobre a máscara).
  const speech = keepPanel(subtitle(root, [0.64, 1.7, -1.42], 0.66, 0.36, [0, -20, 0]));
  // Livro de receitas (Felipe, 11/12/2026: "fazer com que o manual de receitas fique mais próximo
  // do jogador"): atril na borda do balcão, à direita do tapete de preparo, virado para o jogador.
  // O livro se pega pela alça de latão e um cordão retrátil o recolhe ao atril quando é solto.
  const manual = group(root, MANUAL_AT);
  rotate(manual, MANUAL_TURN);
  box(manual, [0, 0.12, 0], [0.3, 0.24, 0.12], '#694c35').userData.greybox = true;
  const reel = cylinder(manual, [0, 0.12, 0.075], 0.035, 0.03, '#b8893f');
  reel.rotation.x = Math.PI / 2;
  reel.userData.greybox = true;
  const toggleDrawer = toolDrawer(target, items);
  const book = target('book', 'Livro de receitas', [0, 0, 0], true);
  box(book, [0, 0, 0], [0.69, 0.36, 0.027], '#583626');
  for (const x of [-0.163, 0.163]) box(book, [x, 0, 0.025], [0.318, 0.336, 0.032], '#d8caa4');
  // alça de latão sob a lombada: é por ela que a mão segura (e onde o cordão se prende)
  for (const x of [-0.045, 0.045]) box(book, [x, -0.205, 0], [0.012, 0.06, 0.012], '#b8893f');
  box(book, [0, -0.235, 0], [0.102, 0.012, 0.012], '#b8893f');
  // As páginas ficam 3 mm acima do papel do livro modelado.
  const left = target('previous-page', 'Receita anterior', [-0.163, 0, 0.049], false, book);
  const right = target('next-page', 'Próxima receita', [0.163, 0, 0.049], false, book);
  // ponto de pegada na alça (a mão encosta ali e aperta o grip)
  target('book-grip', 'Alça do livro', [0, -0.222, 0], false, book);
  const recipeBook = tetheredBook(root, manual, items.get('book')!, (name, gain) => foley.play(name, book, gain));
  for (const id of ['previous-page', 'next-page', 'book-grip']) items.get(id)!.grabAs = 'book';
  const titlePage = keepPanel(bookPage(left, [0, 0, 0], 0.312, 0.33, [0, 0, 0]));
  const page = keepPanel(bookPage(right, [0, 0, 0], 0.312, 0.33, [0, 0, 0]));
  const tray = target('tray', 'Entrega', [0.34, 1.098, -1.045]);
  box(tray, [0, 0, 0], [0.3, 0.018, 0.14], '#ad955e');
  engraved(tray, [0, 0.016, 0], 0.16, 0.04, [-90, 0, 0], 'Entrega');
  function basin(id: string, name: string, z: number) {
    const b = target(id, name, [-0.97, 1.095, z]);
    box(b, [0, 0, 0], [0.43, 0.025, 0.29], '#566b68');
    for (const side of [-1, 1]) {
      box(b, [side * 0.209, 0.024, 0], [0.018, 0.054, 0.3], '#adbfbb');
      box(b, [0, 0.024, side * 0.143], [0.41, 0.054, 0.018], '#adbfbb');
    }
    engraved(b, [0.219, 0.022, 0], 0.13, 0.034, [0, 90, 0], name);
    return b;
  }
  const sink = basin('sink', 'Pia', -0.34);
  cylinder(sink, [0, 0.016, 0], 0.025, 0.005, '#9aa69d');
  cylinder(sink, [-0.18, 0.11, 0], 0.015, 0.17, '#abbcb8');
  box(sink, [-0.13, 0.19, 0], [0.12, 0.023, 0.025], '#abbcb8');
  // Pia em destaque quando o copo precisa ser lavado (devolvido pelo cliente, ou o jogador
  // tentou pegar outro copo / jogar este fora): moldura dourada pulsando e "Lave o copo aqui".
  const sinkGlow = new THREE.LineSegments(
    new THREE.EdgesGeometry(new THREE.BoxGeometry(0.47, 0.07, 0.33)),
    new THREE.LineBasicMaterial({ color: new THREE.Color('#ffc766').multiplyScalar(2), transparent: true, toneMapped: false }),
  );
  sinkGlow.position.set(-0.97, 1.135, -0.34);
  sinkGlow.visible = false;
  root.add(sinkGlow);
  const sinkWord = floatingWord(root, 0.36, 0.06);
  sinkWord.mesh.position.set(-0.97, 1.33, -0.34);
  sinkWord.mesh.visible = false;
  let sinkCallUntil = 0;
  const callSink = () => (sinkCallUntil = performance.now() + 7000);
  function sinkHint(t: number, glassDirty: boolean) {
    const on = glassDirty && (session.state.glass.returned || performance.now() < sinkCallUntil);
    sinkGlow.visible = sinkWord.mesh.visible = on;
    if (!on) return;
    const k = 0.55 + 0.45 * Math.sin(t * 0.005);
    (sinkGlow.material as THREE.LineBasicMaterial).opacity = k;
    (sinkWord.mesh.material as THREE.MeshBasicMaterial).opacity = 0.6 + 0.4 * k;
    const cam = gl.xr.isPresenting ? gl.xr.getCamera() : ctx.camera();
    sinkWord.mesh.lookAt(cam.getWorldPosition(new THREE.Vector3()));
  }
  fontsReady.then(() => sinkWord.draw({ text: 'Lave o copo aqui' }));
  const iceBin = basin('bin-ice', 'Gelo', 0.01);
  for (let i = 0; i < 15; i++) {
    const cube = box(iceBin, [((i % 5) - 2) * 0.073, 0.035, (Math.floor(i / 5) - 1) * 0.08], [0.064, 0.05, 0.064], colors.ice);
    cube.rotation.y = i * 0.64;
  }
  const glass = target('glass', 'Copo', [-0.02, 1.18, -0.65], true);
  function glassModel(parent: THREE.Object3D, type: string) {
    const model = group(parent);
    const { radius, height: tall } = GLASS_SHAPES[type];
    const height = tall;
    if (type === 'mug') torus(model, [0.068, 0, 0], 0.041, 0.009, '#a46f4d', 5, 10);
    if (type === 'coupe') {
      cylinder(model, [0, -0.077, 0], 0.054, 0.012, '#aecac3');
      cylinder(model, [0, -0.027, 0], 0.012, 0.09, '#aecac3');
      cone(model, [0, 0.05, 0], radius, 0.018, 0.068, '#aecac3');
    } else {
      cylinder(model, [0, (height - 0.164) / 2, 0], radius, height, type === 'mug' ? '#bf8d61' : '#aecac3');
    }
    cylinder(model, [0, height - 0.082, 0], radius, 0.006, '#4c6964');
    return model;
  }
  const glassModels = new Map<string, THREE.Object3D>();
  const sampleModels = new Map<string, THREE.Object3D>();
  const rack = [
    // Suporte dos copos 18 cm mais perto do bartender (Felipe, 04/12/2026: "os copos estão
    // muito longes (o player nao consegue pegar)"); antes ficava em z -1,08, do lado do cliente.
    box(root, [-0.46, 1.29, -0.9], [0.89, 0.1, 0.21], '#67533e'),
    ...[-0.86, -0.06].map((x) => box(root, [x, 1.16, -0.93], [0.05, 0.17, 0.13], '#67533e')),
  ];
  for (const [index, type] of Object.keys(GLASSES).entries()) {
    glassModels.set(type, glassModel(glass, type));
    const sample = target('choose-' + type, GLASSES[type as keyof typeof GLASSES], [-0.77 + index * 0.21, 1.423, -0.9]);
    sampleModels.set(type, glassModel(sample, type));
    keepPanel(namePlaque(sample, [0, -0.105, 0.108], 0.17, 0.04, [0, 0, 0], GLASSES[type as keyof typeof GLASSES]));
  }
  // Superfície antiga do drinque (um disco marrom): fica escondida; quem desenha o drink agora
  // é glassContents (cor da mistura, gelo, frutas, açúcar, espuma, bichos).
  const fill = cylinder(glass, [0, 0, 0], 1, 0.004, '#c6894d');
  fill.visible = false;
  let utensil: ((name: string) => THREE.Object3D | null) | null = null;
  const BUG_MODEL: Record<string, string> = { cockroach: 'barata', spider: 'aranha', slug_slime: 'gosma' };
  const drinkView = glassContents(glass, (id) => (isBodyPart(id) ? bodyPiece(id) : utensil?.(BUG_MODEL[id]) ?? null));
  customers = customerFlow({
    stage: root,
    person,
    cast,
    tablePeople: art.tablePeople,
    seats: art.bar.seats,
    // Felipe: "quando o detetive vira e tem a cara no verso dele, deve ter [...] um bram no piano"
    onTurnAway: (index) => {
      if (ORDERS[index]?.customer === 'Detetive') pianist.sting('bram');
    },
    foley,
    door: art.bar.door,
    doorAnchor: art.bar.doorAnchor,
    drink: () => {
      const model = servedType ? glassModels.get(servedType) : null;
      if (!model) return null;
      const copy = new THREE.Group();
      const g = model.clone();
      g.visible = true;
      copy.add(g, drinkView.copy());
      return copy;
    },
  });
  fill.material = new THREE.MeshStandardMaterial({
    color: '#b8742f',
    roughness: 0.15,
    transparent: true,
    opacity: 0.85,
    emissive: '#4a2408',
  });
  /**
   * Fileira do meio (atrás das garrafas da frente): a plaqueta deitada no tampo fica escondida
   * atrás das garrafas da frente. O nome vai também numa plaqueta presa ao ombro da própria
   * garrafa, virada para o bartender, na altura que aparece por cima da fileira da frente.
   */
  function neckTags() {
    const middle = bottleShelves.find((row) => row.top < 1.3 && row.z >= 0.6);
    const v = new THREE.Vector3();
    for (const id of middle?.stock ?? []) {
      const item = items.get(id);
      if (!item?.bottle || !item.mouth) continue;
      const base = item.mouth - item.bottle.height - 0.004;
      const y = base + item.bottle.height * 0.62;
      // raio da garrafa nessa altura (malha do Blender), para a plaqueta encostar sem atravessar
      let radius = 0;
      item.obj.updateMatrixWorld(true);
      const toLocal = item.obj.matrixWorld.clone().invert();
      item.obj.traverse((o) => {
        const mesh = o as THREE.Mesh;
        const pos = mesh.isMesh ? (mesh.geometry.getAttribute('position') as THREE.BufferAttribute) : null;
        if (!pos) return;
        const m = toLocal.clone().multiply(mesh.matrixWorld);
        for (let i = 0; i < pos.count; i++) {
          v.fromBufferAttribute(pos, i).applyMatrix4(m);
          if (Math.abs(v.y - y) < 0.02) radius = Math.max(radius, Math.hypot(v.x, v.z));
        }
      });
      if (!radius) radius = item.bottle.radius;
      const name = INGREDIENTS[id as keyof typeof INGREDIENTS].name;
      const tag = keepPanel(namePlaque(item.obj, [0, y, -(radius + 0.004)], 0.11, 0.03, [0, 180, 0], name));
      tag.mesh.name = 'neck-tag';
    }
  }
  art.ready.then((assets) => {
    for (const [type, model] of glassModels) dressGlass(model, type, assets);
    for (const type of Object.keys(GLASSES)) dressGlass(sampleModels.get(type)!, type, assets);
    for (const item of items.values()) if (INGREDIENTS[item.id as keyof typeof INGREDIENTS]?.kind === 'liquid') dressBottle(item, assets);
    neckTags();
    render(session.state);
  });
  const shaker = target('shaker', 'Coqueteleira', [-0.28, 1.215, -0.72], true);
  cylinder(shaker, [0, 0, 0], 0.067, 0.22, '#9da9a3');
  cylinder(shaker, [0, 0.112, 0], 0.067, 0.006, '#485854');
  const lid = target('lid', 'Tampa da coqueteleira', [-0.47, 1.135, -0.72], true);
  cone(lid, [0, 0, 0], 0.033, 0.067, 0.06, '#899b96', 12);
  const shakerSurface = cylinder(shaker, [0, 0.116, 0], 0.059, 0.004, '#c6894d');
  const gauge = box(shaker, [0, -0.003, 0.071], [0.025, 0.16, 0.003], '#34433c');
  const level = box(gauge, [0, 0, 0.003], [0.017, 0.15, 0.003], '#e5ab62');
  const contents = vesselFeedback({ root, stage: ctx.stage, vessels: { glass, shaker } });
  const pestle = target('pestle', 'Macerador', [-0.43, 1.19, -0.53], true);
  cylinder(pestle, [0, 0, 0], 0.023, 0.19, '#b78759');
  sphere(pestle, [0, -0.077, 0], 0.04, '#73533b');

  const spoon = target('spoon', 'Colher', [-0.148, 1.111, -0.62], true);
  spoon.rotation.set(-Math.PI / 2, 0, 0.34, 'YXZ');
  items.get('spoon')!.homeQuaternion = spoon.quaternion.clone();
  cylinder(spoon, [0, -0.005, 0], 0.01, 0.17, '#bbc2af', 7);
  sphere(spoon, [0, 0.079, 0], 0.033, '#b4b9a6').scale.set(0.72, 1.12, 0.43);
  const spoonSugar = sphere(spoon, [0, 0.083, 0.012], 0.021, colors.sugar);
  spoonSugar.name = 'sugar-dose';
  spoonSugar.visible = false;

  for (const [id, data] of Object.entries(INGREDIENTS) as [string, { name: string; kind: string; special?: boolean; body?: boolean; outOfStock?: boolean }][]) {
    // Suco de tomate: só existe no livro (acabou). Partes do corpo: montadas mais abaixo.
    if (data.outOfStock || data.body) continue;
    const shelf = bottleShelves.find((row) => row.stock.includes(id));
    let home: Vec3 = [0, 0, 0];
    if (shelf) {
      const { top, z } = shelf;
      const x = bottleX(shelf, id);
      home = [x, top + 0.0965, z];
      // Base para guardar a garrafa (desktop): aro de latão em volta do lugar e plaqueta com o nome.
      const slot = target('slot-' + id, 'Guardar ' + data.name, [x, top + 0.004, z]);
      const ring = torus(slot, [0, 0, 0], 0.062, 0.0035, '#b08a4a', 6, 28);
      ring.rotation.x = Math.PI / 2;
      // Área de clique invisível dentro do aro (o mouse acerta o lugar da garrafa).
      const hit = new THREE.Mesh(new THREE.CircleGeometry(0.07, 20), new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false }));
      hit.rotation.x = -Math.PI / 2;
      hit.position.y = 0.002;
      slot.add(hit);
      const front = shelf.z < 0.6;
      const onShelf = shelf.top > 1.3;
      const tag: [Vec3, Vec3] = front
        ? [[0, -0.025, -0.142], [0, 180, 0]] // na face do tampo de trás
        : onShelf
          ? [[0, -0.024, -0.153], [0, 180, 0]] // na borda da prateleira
          : [[0, 0.022, -0.1], [-62, 180, 0]]; // no tampo, à frente da garrafa, inclinada para o bartender
      keepPanel(namePlaque(slot, tag[0], 0.17, 0.042, tag[1], data.name));
    } else if (!data.special) {
      home = portions[id] ?? [0.89, 1.09, -0.7];
    }
    if (id === 'sugar' || id === 'lime' || id === 'mint') {
      const jar = target(id === 'sugar' ? id : 'bin-' + id, data.name, [home[0], 1.09, home[2]]);
      cylinder(jar, [0, 0.046, 0], 0.093, 0.092, '#956e50');
      cylinder(jar, [0, 0.093, 0], 0.084, 0.006, id === 'sugar' ? colors.sugar : '#534836');
      const face = Math.atan2(-home[0], -home[2]);
      keepPanel(
        paperLabel(jar, [Math.sin(face) * 0.1, 0.05, Math.cos(face) * 0.1], 0.1, 0.05, [-4, (face * 180) / Math.PI, 0], {
          title: data.name,
        }),
      );
      if (id === 'sugar') continue;
      for (const offset of [-0.044, 0.046]) {
        const piece = sphere(jar, [offset, 0.101, -0.02], 0.033, colors[id]);
        if (id === 'mint') piece.scale.set(0.7, 0.4, 1.2);
      }
    }
    const el = target(id, data.name, home, true);
    if (data.special) {
      specimen(el, id);
      el.visible = false;
      continue;
    }
    if (data.kind === 'liquid') {
      cylinder(el, [0, -0.012, 0], 0.049, 0.165, colors[id]);
      cylinder(el, [0, 0.091, 0], 0.025, 0.058, colors[id]);
      cylinder(el, [0, 0.126, 0], 0.027, 0.022, '#6b5945');
    } else if (id === 'mint') {
      const stem = cylinder(el, [0, 0.016, 0], 0.003, 0.057, '#668746', 6);
      stem.rotation.z = -0.23;
      for (const side of [-1, 1]) {
        const leaf = sphere(el, [side * 0.016, side * 0.007 + 0.02, 0], 0.032, side === 1 ? '#508757' : colors.mint);
        leaf.scale.set(0.87, 0.31, 0.47);
        leaf.rotation.z = side * 0.55;
      }
    } else if (id === 'lime') {
      sphere(el, [0, 0.013, 0], 0.047, colors[id]).scale.set(1.1, 0.91, 0.93);
      cylinder(el, [0.011, 0.054, 0], 0.004, 0.011, '#587241', 6);
    } else box(el, [0, 0.003, 0], [0.072, 0.065, 0.063], colors[id]);
  }

  // ---- Drinks corporais (protótipo do João Guilherme, src/corporais/, 10/12/2026) ----
  // Cada parte é um ingrediente especial como a barata: o item que vai na mão e no copo, e
  // uma "fonte" no pires da bancada (event-<parte>) que aparece depois de tirada do corpo.
  const saucer = group(root, BODY_SPOT);
  cylinder(saucer, [0, 0.004, 0], 0.075, 0.008, '#d8caa4', 24);
  cylinder(saucer, [0, 0.0095, 0], 0.05, 0.003, '#c4b38c', 24);
  // Felipe (11/12/2026): "tire aquilo da mesa redondo estranho que eu nao sei o que e". O pires
  // ficava sempre no balcão sem explicação; a parte tirada do corpo pousa direto na madeira.
  saucer.visible = false;
  const bodySources = new Map<string, THREE.Object3D>();
  for (const [id, data] of Object.entries(INGREDIENTS) as [string, { name: string; body?: boolean }][]) {
    if (!data.body) continue;
    const piece = target(id, data.name, [BODY_SPOT[0], BODY_SPOT[1] + 0.04, BODY_SPOT[2]], true);
    piece.add(bodyPiece(id));
    piece.visible = false;
    const source = target('event-' + id, data.name + ' na bancada', [BODY_SPOT[0], BODY_SPOT[1] + 0.04, BODY_SPOT[2]]);
    source.add(bodyPiece(id));
    source.visible = false;
    bodySources.set(id, source);
  }
  const bodyRest = new THREE.Vector3(BODY_SPOT[0], BODY_SPOT[1] + 0.04, BODY_SPOT[2]);
  /** Parte recém-tirada caindo do corpo até o pires (posição na estação). */
  let landing: { id: string; at: THREE.Vector3; vel: THREE.Vector3; landed: boolean } | null = null;
  // Felipe (11/12/2026): "ao arrancar a orelha, o olho e os dentes, eles nao devem aparecer na mesa
  // e sim cair no chao com sangue caindo uma vez e deve dar pra gente pegar, entao se nao alcancar
  // fazer vir ate a mao". A parte cai da ponta do utensílio até o chão atrás do balcão, com uma gota
  // de sangue junto e uma poça; quando a mão desce na direção dela, ela sobe até a mão livre.
  const FLOOR_Y = 0.03;
  const blood = new THREE.MeshStandardMaterial({ color: '#5a0207', roughness: 0.25 });
  const drops = [0, 1, 2].map(() => {
    const d = new THREE.Mesh(new THREE.SphereGeometry(0.007, 8, 6), blood);
    d.scale.set(1, 1.7, 1);
    d.visible = false;
    d.raycast = () => {};
    root.add(d);
    return d;
  });
  const puddle = new THREE.Mesh(new THREE.CircleGeometry(0.06, 20), blood);
  puddle.rotation.x = -Math.PI / 2;
  puddle.visible = false;
  puddle.raycast = () => {};
  root.add(puddle);
  const magnetHand = new THREE.Vector3();
  // Respostas do bartender nas conversas (Dama Pálida, Cego): até duas plaquetas de latão, uma em
  // cima da outra, sob a legenda (gatilho ou clique). O texto vem de conversation.js.
  const replies = [0, 1].map((i) => {
    const obj = target('reply-' + i, 'Responder', [0.64, 1.47 - i * 0.135, -1.38]);
    rotate(obj, '0 -20 0');
    const plate = keepPanel(choicePlate(obj, [0, 0, 0], 0.74, 0.12, [0, 0, 0]));
    obj.visible = false;
    return { obj, plate };
  });
  let talkReady = false;

  // Medalhões de latão num pequeno atril de nogueira à esquerda da bancada.
  const controlsStand = group(root, [-1.0, 1.084, -0.8]);
  controlsStand.rotation.y = 0.6;
  const standWood = new THREE.MeshStandardMaterial({ color: '#3a2214', roughness: 0.55 });
  const standBase = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.02, 0.09), standWood);
  standBase.position.y = 0.012;
  const standBack = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.11, 0.018), standWood);
  standBack.position.set(0, 0.07, -0.02);
  standBack.rotation.x = -0.35;
  controlsStand.add(standBase, standBack);
  function medal(id: string, name: string, x: number) {
    const el = target(id, name, [0, 0, 0], false, controlsStand);
    el.position.set(x, 0.072, -0.008);
    el.rotation.x = -0.35;
    return keepPanel(medallion(el, [0, 0, 0], 0.082, [0, 0, 0]));
  }
  const toggle = medal('pause', 'Turno / pausa', -0.048);
  medal('height', 'Ajustar altura', 0.048).draw({ word: 'Altura', icon: 'height' });

  const flow = cylinder(root, [0, 0, 0], 0.012, 1, '#dfba76', 7);
  flow.visible = false;
  // Mira: halo de latão discreto (uma cor por mão).
  const cursors = ['#f1d59a', '#e8b66a'].map((color) => {
    const ring = torus(
      root,
      [0, 0, 0],
      0.055,
      0.0022,
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false }),
      6,
      32,
    );
    ring.visible = false;
    return ring;
  });

  let lastState: any,
    pageIndex = 0,
    previousPhase = '',
    previousOrder = -1,
    previousPause = false;
  let slipHere = false;
  function drawSlip() {
    const state = session.state;
    const order = session.order;
    // Felipe (11/12/2026): "Deve mostrar só quando ele chegar o que ele quer, isso para todos os
    // clientes." Enquanto o cliente vem pela porta, a comanda fica em branco.
    slipHere = Boolean(order && customers?.isHere(state.orderIndex));
    if (order && !slipHere && state.phase === 'playing') {
      slip.draw({ number: 0, time: '', customer: '', drink: '', glass: '', idle: { title: 'Alguém chegando', line: 'O pedido aparece quando o cliente chegar ao balcão.' } });
      return;
    }
    // Comanda: o pedido atual; fora do turno, a comanda diz o que fazer.
    if (order) {
      slip.draw({
        number: state.orderIndex + 1,
        time: session.time,
        customer: order.customer,
        // Antes da resposta, a Dama Pálida pediu só um Bloody Mary.
        drink: !state.replied && order.recipeName ? order.recipeName : order.name,
        glass: GLASSES[order.glass as keyof typeof GLASSES],
        stamp: state.complaint ? 'Devolvido' : undefined,
        notes: state.complaint ? state.notes : undefined,
      });
    } else {
      slip.draw({
        number: 0,
        time: '',
        customer: '',
        drink: '',
        glass: '',
        idle:
          state.phase === 'finished' && state.dead
            ? { title: 'Você morreu', line: 'O Proprietário bebeu a Última Batida. Toque no medalhão para reabrir.' }
            : state.phase === 'finished' && DEMO
            ? { title: 'Fim da demo', line: 'Toque no medalhão para jogar de novo.' }
            : state.phase === 'finished'
            ? { title: 'Casa fechada', line: 'Toque no medalhão para servir de novo.' }
            : { title: 'O bar vai abrir', line: 'Toque no medalhão de latão para começar o turno.' },
      });
    }
  }
  function writePage() {
    const recipe = BOOK_RECIPES[pageIndex];
    titlePage.draw({
      kind: 'ingredients',
      title: recipe.name,
      subtitle: 'servido em ' + GLASSES[recipe.glass as keyof typeof GLASSES],
      lines: Object.entries(recipe.ingredients).map(([id, n]) => n + ' × ' + INGREDIENTS[id as keyof typeof INGREDIENTS].name),
      folio: '— ' + (pageIndex + 1) + ' —',
      hint: '‹ toque para voltar',
    });
    page.draw({
      kind: 'method',
      title: recipe.name,
      lines: [recipe.instructions],
      folio: '— ' + (pageIndex + 1) + ' / ' + BOOK_RECIPES.length + ' —',
      hint: 'toque para avançar ›',
    });
  }
  function selectPage(index: number) {
    pageIndex = index;
    writePage();
    callbacks.onPage?.(index);
  }
  // No VR o HTML some: os avisos ("Copo em mãos", "Longe demais...") aparecem num cartão
  // logo abaixo da linha de visão, que acompanha a cabeça devagar e some sozinho.
  const toast = subtitle(root, [0, 0, 0], 0.62, 0.15, [0, 0, 0]);
  toast.mesh.visible = false;
  toast.mesh.renderOrder = 30;
  let toastUntil = 0;
  const toastAt = new THREE.Vector3();
  const toastLook = new THREE.Vector3();
  /** Som de contato de cada objeto, pelo material dele. */
  function materialSound(id: string): FoleyName {
    if (['shaker', 'lid', 'spoon', 'pliers', 'tweezers', 'knife', 'tray', 'ginger_beer'].includes(id)) return 'metal';
    if (id === 'pestle' || id === 'drawer') return 'wood';
    if (id === 'book') return 'paper';
    if (id.startsWith('bin-') || id === 'sugar' || id === 'tip-jar') return 'ceramic';
    if (['lime', 'mint', 'cockroach', 'spider', 'slug_slime', 'soda_water'].includes(id) || isBodyPart(id)) return 'soft';
    return 'clink'; // vidro: copo e garrafas
  }
  // Felipe (11/12/2026): "aqueles textos que aparecem na tela, tipo "drink aceito", estão muito
  // ruins [...] Deixa o diálogo como texto que aparece na tela. Não quero essas coisinhas."
  // No VR fica só a fala do cliente; os avisos do sistema saem (o retorno é som, vibração e o objeto).
  const VR_TOASTS = false;
  const feedback = (message: string) => {
    callbacks.onFeedback?.(message);
    if (VR_TOASTS && gl.xr.isPresenting && message) {
      toast.draw({ line: message, tone: 'system' });
      toastUntil = performance.now() + 3200;
    }
  };
  function placeToast(dt: number) {
    const live = gl.xr.isPresenting && performance.now() < toastUntil;
    toast.mesh.visible = live;
    if (!live) return;
    const head = gl.xr.getCamera();
    head.getWorldPosition(toastLook);
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(head.getWorldQuaternion(new THREE.Quaternion()));
    fwd.y = 0;
    fwd.normalize();
    const want = toastLook.clone().addScaledVector(fwd, 0.7);
    want.y -= 0.3;
    root.worldToLocal(want);
    if (toast.mesh.userData.placed !== true) {
      toastAt.copy(want);
      toast.mesh.userData.placed = true;
    } else toastAt.lerp(want, Math.min(1, dt * 4));
    toast.mesh.position.copy(toastAt);
    toast.mesh.updateMatrixWorld();
    toast.mesh.lookAt(toastLook); // de frente para a cabeça
  }
  // O bartender fica atrás do balcão (Felipe, 27/11/2026: "nao deixe a pessoa ficar andando
  // pelo jogo"), mas tem o espaço de trabalho inteiro atrás dele para andar, se abaixar e se
  // aproximar do que quer (04/12/2026: "a área do player está muito limitada, qualquer
  // movimento o ambiente se move com ele"). Só quando a cabeça sai dessa área o bar acompanha.
  const AREA = { xMin: -1.05, xMax: 1.05, zMin: -0.5, zMax: 0.35 };
  let leanWarned = 0;
  function holdPlace() {
    if (!gl.xr.isPresenting) return;
    const head = new THREE.Vector3();
    gl.xr.getCamera().getWorldPosition(head);
    const local = root.worldToLocal(head.clone());
    const x = Math.min(AREA.xMax, Math.max(AREA.xMin, local.x));
    const z = Math.min(AREA.zMax, Math.max(AREA.zMin, local.z));
    const dx = local.x - x;
    const dz = local.z - z;
    if (Math.abs(dx) < 1e-4 && Math.abs(dz) < 1e-4) return;
    root.position.x += dx;
    root.position.z += dz;
    root.updateMatrixWorld(true);
    if (performance.now() - leanWarned > 6000) {
      leanWarned = performance.now();
      feedback('Daqui você não passa: o seu lugar é atrás do balcão.');
    }
  }

  function act(action: Action): Result {
    events.activity();
    if (callbacks.onAction) return callbacks.onAction(action);
    const result = session.dispatch(action);
    render(session.state);
    return result;
  }
  function recenter() {
    const view = gl.xr.isPresenting ? gl.xr.getCamera() : ctx.camera();
    const position = new THREE.Vector3();
    view.getWorldPosition(position);
    // Move a estação, nunca o headset: a folga em relação aos olhos se mantém sentado.
    root.position.set(position.x, position.y - 1.6, position.z);
    root.updateMatrixWorld(true);
    feedback('Altura da bancada ajustada à posição atual.');
  }
  function activate(id: string) {
    if (id === 'drawer') foley.play('drawer', items.get('drawer')?.obj ?? null, 0.8);
    else if (id === 'previous-page' || id === 'next-page') foley.play('page', items.get(id)?.obj ?? null, 0.7);
    else if (id === 'pause' || id === 'height') foley.play('button', items.get(id)?.obj ?? null, 0.7);
    if (id === 'drawer') {
      toggleDrawer(controls.moveDrawer);
      return true;
    }
    if (id === 'height') {
      recenter();
      return true;
    }
    if (id.startsWith('reply-')) {
      if (!talkReady) return true;
      foley.play('button', items.get(id)?.obj ?? null, 0.6);
      act({ type: 'reply', choice: Number(id.slice(6)) });
      return true;
    }
    if (id === 'previous-page' || id === 'next-page') {
      selectPage((pageIndex + (id === 'next-page' ? 1 : -1) + BOOK_RECIPES.length) % BOOK_RECIPES.length);
      feedback('Livro de receitas · ' + BOOK_RECIPES[pageIndex].name);
      return true;
    }
    if (id === 'pause') {
      act({ type: lastState.phase === 'menu' ? 'start' : lastState.phase === 'finished' ? 'restart' : 'togglePause' });
      return true;
    }
    return false;
  }
  const events = buildEvents({ root, target, onHint: feedback, onCue: (id: string) => foley.play(id === 'slug_slime' ? 'squish' : 'skitter', null, 0.7) });
  let dressed = false;
  // O bar só aparece com todos os modelos certos carregados (nada do protótipo na tela).
  root.visible = false;
  const firstCustomers = QUEST ? cast.load(0) : Promise.all(ORDERS.map((_, index) => cast.load(index)));
  // Corpo do bartender (tronco, braços e coto): carrega junto, mas não segura o bar se faltar.
  let bodyModel: ((name: string) => THREE.Object3D | null) | null = null;
  const bodyLoaded = loadModels(['props/corpo_bartender_v2'])
    .then(([model]) => {
      bodyModel = (name) => {
        const copy = model.getObjectByName(name)?.clone() ?? null;
        copy?.position.set(0, 0, 0);
        return copy;
      };
    })
    .catch(() => undefined);
  const whenReady = Promise.all([loadUtensils(), art.ready, bodyLoaded, firstCustomers, art.seatedLoaded, art.pianistLoaded]).then(([get]) => {
    cast.mountSeat();
    utensil = get;
    dressed = true;
    dressUtensils(get, {
      items,
      manual,
      book,
      rack,
      root,
      slug: events.slugBody,
      actors: events.actors,
      keep: new Set([shakerSurface, gauge]),
    });
    // Mão do jogador (Felipe, 11/12/2026: "tire isso do preto tipo punho [...] o modelo da mao ta meio
    // quebrado"): porcelana fechada no controle, sem manga preta. A mão do cliente fica para os clientes.
    controls.dressHands(get('mao_jogador') ?? get('mao_cliente'));
    if (bodyModel) player.dress(bodyModel);
    render(session.state);
    root.visible = true;
    warmUp();
  });
  // Tudo para a GPU durante o "Preparando o bar…": texturas e shaders (inclusive dos clientes
  // que ainda vão entrar). Sem isso o Quest enviava dezenas de MB e compilava shaders na hora
  // em que a coisa aparecia na tela pela primeira vez: as travadas ao virar a cabeça.
  function warmUp() {
    const textures = new Set<THREE.Texture>();
    scene.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh || mesh.userData.replaced) return;
      for (const m of (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) as unknown as Record<string, unknown>[])
        for (const v of Object.values(m)) if ((v as THREE.Texture)?.isTexture) textures.add(v as THREE.Texture);
    });
    for (const t of textures) gl.initTexture(t);
    const people = [...cast.models, ...cast.standing].filter((m): m is THREE.Object3D => Boolean(m));
    const before = people.map((m) => m.visible);
    for (const m of people) m.visible = true;
    gl.compile(scene, ctx.camera());
    people.forEach((m, i) => (m.visible = before[i]));
  }
  // Testes no Quest (docs/v2/desempenho_v1.md): ?sempessoas esconde as pessoas paradas
  // (mesas e pianista); ?fps mostra quadros por segundo dentro do VR.
  const query = new URLSearchParams(location.search);
  if (query.has('sempessoas'))
    Promise.all([art.seatedLoaded, art.pianistLoaded]).then(() => {
      for (const p of art.tablePeople) p.traverse((o) => ((o as THREE.Mesh).isMesh && (o.visible = false)));
      art.bar.pianoAnchor.parent?.traverse((o) => {
        if ((o as THREE.Mesh).isMesh && o.parent?.userData.dynamic) o.visible = false;
      });
    });
  const fpsMeter = query.has('fps') ? floatingWord(root, 0.28, 0.05) : null;
  let fpsFrames = 0,
    fpsSince = performance.now(),
    fpsWorst = 0;
  function showFps(dt: number) {
    if (!fpsMeter) return;
    fpsFrames++;
    fpsWorst = Math.max(fpsWorst, dt);
    const now = performance.now();
    if (now - fpsSince >= 1000) {
      const fps = (fpsFrames * 1000) / (now - fpsSince);
      fpsMeter.draw({ text: Math.round(fps) + ' fps · pior ' + Math.round(fpsWorst) + ' ms' });
      fpsFrames = 0;
      fpsWorst = 0;
      fpsSince = now;
    }
    const cam = gl.xr.isPresenting ? gl.xr.getCamera() : ctx.camera();
    const head = cam.getWorldPosition(new THREE.Vector3());
    const q = cam.getWorldQuaternion(new THREE.Quaternion());
    const at = new THREE.Vector3(-0.22, 0.2, -0.75).applyQuaternion(q).add(head);
    fpsMeter.mesh.position.copy(root.worldToLocal(at));
    fpsMeter.mesh.quaternion.copy(q);
    fpsMeter.mesh.renderOrder = 40;
  }
  const controls = bindControls({
    scene,
    gl,
    camera: ctx.camera,
    root,
    items,
    flow,
    cursors,
    act,
    activate,
    feedback,
    session,
    collectSource: events.collect,
    tickEnvironment: events.tick,
    updateVesselPanels: (holders) => {
      const immersive = gl.xr.isPresenting;
      contents.frame(holders, immersive ? gl.xr.getCamera() : ctx.camera(), immersive, gl.domElement);
    },
    onInteraction: events.activity,
    onSound: (kind, item, strength = 1) => {
      const sound = materialSound(item.id);
      const gain = kind === 'pick' ? 0.35 : kind === 'place' ? 0.6 : 0.25 + 0.85 * strength;
      foley.play(sound, item.obj, gain);
    },
    onRattle: (item, strength) => {
      const inside = item.id === 'shaker' ? session.state.shaker.ingredients : session.state.glass.ingredients;
      const ice = Boolean(inside.ice);
      const wet = Object.keys(inside).some((id) => INGREDIENTS[id as keyof typeof INGREDIENTS]?.kind === 'liquid');
      if (item.id === 'glass') {
        // copo: só o gelo tilinta (e um pouco de líquido mexendo)
        if (ice) foley.play('ice', item.obj, 0.15 + 0.4 * strength);
        else if (wet) foley.play('slosh', item.obj, 0.1 + 0.25 * strength);
        return;
      }
      foley.play(ice ? 'shake' : wet ? 'slosh' : 'tin', item.obj, 0.3 + 0.8 * strength);
    },
    onDirtyGlass: callSink,
    onPour: (where) => foley.pour(where),
    onGesture: (kind, value, step, where) => {
      contents.progress(kind === 'shake' ? 'shaker' : 'glass', value);
      // a coqueteleira já soa pelo movimento (onRattle); aqui só mexer e macerar
      if (step && kind !== 'shake') foley.play(kind, where, 0.8);
      // batido: um tinido forte de metal marca o fim (junto da vibração e do aviso "Batido!")
      if (kind === 'shake' && value >= 1) foley.play('metal', where, 1);
    },
  });
  // Corpo do bartender no VR e as consequências que ficam nele (drinks corporais).
  const player = playerBody(scene);
  const bodyFx = bodyEffects(scene, gl, listener);
  // Conversas com escolhas: tempo e efeitos (luzes, Proprietário, salão que encara). talk-scene.ts
  const talkFx = talkScene({
    root,
    listener,
    pianist,
    murmurs,
    setPower: (k) => art.setPower(k),
    faces,
    blink: () => bodyFx.blink(),
    restoreRoom: () => illuminate(session.order?.act ?? 1),
    restoreMood: () => {
      const model = cast.models[session.state.orderIndex] ?? null;
      if (session.state.phase === 'playing') faces.set(model, moodLevel as 0 | 1 | 2 | 3);
    },
    head: (out) => (gl.xr.isPresenting ? gl.xr.getCamera() : ctx.camera()).getWorldPosition(out),
    current: () => cast.models[session.state.orderIndex] ?? null,
  });
  function talkHere() {
    const st = session.state;
    return !cutscene && st.phase === 'playing' && !st.paused && Boolean(customers?.isHere(st.orderIndex));
  }
  function drawReplies() {
    const talk = session.talk as TalkView | null;
    const show = Boolean(talk) && talkReady && talkHere();
    replies.forEach(({ obj, plate }, i) => {
      const text = show ? talk!.choices[i] ?? '' : '';
      obj.visible = Boolean(text);
      plate.draw({ text });
    });
  }
  function updateTalk(dt: number) {
    const st = session.state;
    const talk = talkHere() ? (session.talk as TalkView | null) : null;
    // o Proprietário é baixado quando o pedido com a cena dele começa
    if (session.order?.conversation && Object.values(session.order.conversation).some((n: any) => n.cue === 'owner'))
      void talkFx.prefetch();
    const key = talk ? st.orderIndex + ':' + talk.id : '';
    if (key !== talkKey) {
      talkKey = key;
      talkClock = 0;
    }
    talkClock += dt;
    const answered = !(talk as { then?: unknown } | null)?.then || talkClock >= BARMAN_BEAT + 0.4;
    // as respostas esperam o cliente terminar de falar (no máximo 7 s de voz)
    const quiet = !voices.speaking() || talkClock > 9;
    const ready = talkFx.update(dt, st.orderIndex, talk) && Boolean(talk) && answered && quiet && talkClock > 0.6;
    if (!st.complaint) drawSpeech();
    if (ready !== talkReady) {
      talkReady = ready;
      callbacks.onTalkReady?.(ready);
    }
    drawReplies();
  }
  const toolTip = new THREE.Vector3();
  const chestAt = new THREE.Vector3();
  // A gaveta brilha quando o pedido precisa de um utensílio dela e o jogador já pode tirar a parte
  // (a conversa acabou, o cliente está no balcão) e o utensílio ainda está guardado lá dentro.
  let drawerHintOrder = -1;
  function updateDrawerHint(time: number, dt: number) {
    const st = session.state;
    const ev = st.event;
    const tool = ev?.body && !ev.extracted ? toolFor(ev.ingredient) : null;
    const need = Boolean(
      tool &&
        !cutscene &&
        st.phase === 'playing' &&
        !st.paused &&
        st.replied &&
        items.get(tool)?.stowed &&
        !toggleDrawer.isOpen() &&
        customers?.isHere(st.orderIndex),
    );
    toggleDrawer.hint(need, time, dt);
    if (need && drawerHintOrder !== st.orderIndex) {
      drawerHintOrder = st.orderIndex;
      const article = tool === 'pliers' ? 'o ' : 'a ';
      feedback('Abra a gaveta: ' + article + TOOL_NAME[tool as keyof typeof TOOL_NAME].toLowerCase() + ' está lá dentro.');
    }
  }

  // Rota /demo: depois do último cliente, "Fim da demo" no ar à frente do bartender, e o bar
  // continua vivo atrás (o cliente sai e senta, o piano segue, o salão conversa).
  const demoEnd = demoEndCard(root, [0, 1.8, -1.7], 1.0, 0.4, [0, 0, 0]);
  demoEnd.mesh.visible = false;
  demoEnd.mesh.renderOrder = 3;
  (demoEnd.mesh.material as THREE.MeshBasicMaterial).opacity = 0;
  let demoEndClock = 0;
  function updateDemoEnd(dt: number) {
    const st = session.state;
    const on = DEMO && st.phase === 'finished' && !st.dead;
    demoEndClock = on ? demoEndClock + dt : 0;
    const material = demoEnd.mesh.material as THREE.MeshBasicMaterial;
    // espera o último cliente dar as costas antes de aparecer, e entra devagar
    const k = THREE.MathUtils.clamp((demoEndClock - 2.2) / 1.6, 0, 1);
    material.opacity = k * k * (3 - 2 * k);
    demoEnd.mesh.visible = !cutscene && material.opacity > 0;
  }
  demoEnd.draw({ title: 'Fim da demo', line: 'Obrigado por jogar On the House' });

  function updateBody(dt: number) {
    const st = session.state;
    const event = st.event;
    const live = st.phase === 'playing' && !st.paused && !cutscene;
    const xr = gl.xr.isPresenting;
    for (const [id, source] of bodySources) {
      source.visible = Boolean(live && event?.body && event.ingredient === id && event.extracted && event.status === 'available');
      if (!source.visible && landing?.id === id) landing = null;
    }
    // O coração fica no peito aberto (no VR); no computador, no pires.
    const heart = bodySources.get('heart')!;
    if (xr && heart.visible && !cutscene) heart.position.copy(root.worldToLocal(player.heartPosition(chestAt)));
    else heart.position.copy(bodyRest);
    if (landing) {
      const source = bodySources.get(landing.id)!;
      const L = landing;
      if (!L.landed) {
        L.vel.y -= 9.8 * dt;
        L.at.addScaledVector(L.vel, dt);
        // cai atrás do balcão, no corredor do bartender (nunca dentro dos armários)
        L.at.x = THREE.MathUtils.clamp(L.at.x, -0.6, 0.6);
        L.at.z = THREE.MathUtils.clamp(L.at.z, -0.38, 0.25);
        drops.forEach((d, i) => {
          d.visible = true;
          d.position.set(L.at.x + (i - 1) * 0.012, L.at.y + 0.05 + i * 0.06, L.at.z + 0.01 * i);
        });
        if (L.at.y <= FLOOR_Y) {
          L.at.y = FLOOR_Y;
          L.landed = true;
          for (const d of drops) d.visible = false;
          puddle.position.set(L.at.x, 0.002 + 0.002, L.at.z); // 2 mm acima do chão (sem z-fighting)
          puddle.visible = true;
          foley.play('squish', source, 0.8);
        }
      } else if (live && xr) {
        // mão descendo na direção da parte: ela sobe até a mão (livre) que chegou mais perto
        let best: Side | null = null,
          bestD = 0.7;
        for (const s of ['left', 'right'] as Side[]) {
          const h = controls.handObject(s);
          if (!h || controls.heldBy(s)) continue;
          root.worldToLocal(h.getWorldPosition(magnetHand));
          const across = Math.hypot(magnetHand.x - L.at.x, magnetHand.z - L.at.z);
          if (magnetHand.y < 1.05 && across < bestD) {
            best = s;
            bestD = across;
          }
        }
        if (best) {
          root.worldToLocal(controls.handObject(best)!.getWorldPosition(magnetHand));
          L.at.lerp(magnetHand, 1 - Math.exp(-dt * 5));
          if (L.at.distanceTo(magnetHand) < 0.07 && controls.pickInto(best, 'event-' + L.id)) landing = null;
        }
      }
      source.position.copy(L.at);
    }
    if (!landing) for (const d of drops) d.visible = false;
    const camera = xr ? gl.xr.getCamera() : ctx.camera();
    bodyFx.frame(dt, camera);
    recipeBook.frame(dt);
    // Felipe (11/12/2026): "faca com que o corpo exista desde o comeco, nao so quando comeca o jogo".
    // No VR o corpo aparece sempre: na introdução, no menu e no turno.
    if (!xr) {
      player.hide();
      return;
    }
    const hands = { left: controls.handObject('left'), right: controls.handObject('right') };
    const part: string = live && event?.body && st.replied && !event.extracted ? event.ingredient : '';
    const tool = part ? toolFor(part) : null;
    const toolHand = tool ? (['left', 'right'] as Side[]).find((s) => hands[s] && controls.heldBy(s) === tool) : undefined;
    const fx = st.body.effects;
    const tracked = { left: controls.trackedHand('left'), right: controls.trackedHand('right') };
    const side = player.frame({
      head: camera,
      hands,
      tracked,
      lost: fx.hand,
      part,
      toolHand,
      dt,
      stained: Boolean(fx.blood),
      chestOpen: Boolean(fx.heart),
    });
    if (!side || !toolHand || !part) return;
    const tip = root.worldToLocal(hands[toolHand]!.localToWorld(toolTip.copy(TOOL_REACH)));
    const result = act({ type: 'extract', part, side: side === 'center' ? 'left' : side, tool, hand: toolHand });
    if (!result.ok) return;
    if (part === 'blood') controls.holdInHand(toolHand, 'blood', true);
    else if (part !== 'heart') landing = { id: part, at: tip.clone(), vel: new THREE.Vector3(0, 0.4, 0), landed: false };
  }
  // Conversa: a fala do bartender fica uns segundos na legenda e então o cliente responde
  // (`then`, em gibberish); as respostas só aparecem quando ele termina de falar.
  let talkKey = '';
  let talkClock = 0;
  const BARMAN_BEAT = 2.2;
  type Said = { name: string; speaker: string; line: string; voice?: string | null };
  function utterance(): Said | null {
    const talk = session.talk as (TalkView & { then: Said | null; name: string; line: string; voice: string | null }) | null;
    if (talk?.then && talkClock >= BARMAN_BEAT) return talk.then;
    if (talk) return talk;
    return session.line as Said | null;
  }
  function drawSpeech() {
    const state = session.state;
    const said = utterance();
    speech.draw(
      state.paused
        ? { line: 'Turno em pausa', tone: 'system' }
        : session.order && said
          ? {
              speaker: said.name,
              line: state.complaint || said.line,
              tone: state.complaint ? 'complaint' : said.speaker === 'barman' ? 'self' : said.speaker === 'owner' ? 'owner' : 'normal',
            }
          : { line: '' },
    );
  }
  function render(state: any) {
    showTips(state.tips);
    bodyFx.sync({ effects: state.body.effects, dead: state.dead });
    controls.setLostHand(state.body.effects.hand ?? null);
    const changed = previousOrder !== state.orderIndex || previousPhase !== state.phase;
    const pausedChange = previousPause !== state.paused;
    const newSession = lastState && lastState !== state;
    if (changed || newSession) {
      puddle.visible = false; // a poça de sangue some com o próximo cliente
      controls.clearLeftovers(); // e os copos largados também
    }
    if (changed || pausedChange || newSession) {
      controls.releaseAll();
      if (newSession) controls.restoreThrown();
    }
    // Rosto do cliente: mais irritado a cada erro no mesmo pedido (face-mood.ts).
    const mood = (state.phase === 'playing' ? Math.min(3, state.orderMistakes) : 0) as 0 | 1 | 2 | 3;
    if (newSession || (changed && state.phase !== 'playing')) for (const m of cast.models) faces.clear(m);
    if (state.phase === 'playing' && (mood !== moodLevel || state.orderIndex !== moodOrder)) {
      const model = cast.models[state.orderIndex] ?? null;
      faces.set(model, mood);
      if (mood === 3 && moodLevel === 2 && state.orderIndex === moodOrder) somethingWrong(model);
    }
    moodLevel = mood;
    moodOrder = state.orderIndex;
    // na /demo o turno não acaba de verdade: o piano segue tocando atrás do “Fim da demo”
    if (changed && state.phase === 'finished' && !(DEMO && !state.dead)) pianist.finale();
    if (changed && state.phase === 'playing') pianist.resume();
    if (pausedChange) pianist.setPaused(state.paused);
    if (changed) {
      controls.clearGlass();
      // o anterior foi servido se o pedido avançou (ou o turno acabou bem)
      const served = state.orderIndex > previousOrder && previousOrder >= 0;
      drawCustomer(state.orderIndex, state.phase === 'playing' || (served && state.phase === 'finished'), served);
      illuminate(session.order?.act ?? (state.phase === 'finished' ? ORDERS.at(-1)!.act : 1));
    }
    const collected = state.event?.status === 'collected' ? state.event.ingredient : null;
    controls.releaseUnavailable(collected);
    events.sync(state.event);
    previousOrder = state.orderIndex;
    previousPhase = state.phase;
    previousPause = state.paused;
    lastState = state;
    writePage();
    drawSlip();
    drawSpeech();
    drawReplies();
    toggle.draw(
      state.phase === 'finished'
        ? { word: 'Reabrir', icon: 'restart' }
        : state.phase === 'menu'
          ? { word: 'Abrir', icon: 'play' }
          : state.paused
            ? { word: 'Voltar', icon: 'play' }
            : { word: 'Pausar', icon: 'pause' },
    );
    if (state.glass.type) servedType = state.glass.type;
    glass.visible = Boolean(state.glass.type);
    for (const [type, model] of glassModels) model.visible = type === state.glass.type;
    const cup = GLASS_SHAPES[state.glass.type ?? 'highball'];
    const surface = cup.bottom + (cup.rim - cup.bottom) * 0.7;
    fill.position.y = surface;
    // Raio na altura da superfície (a taça Coupe se abre para cima).
    const across = state.glass.type === 'coupe' ? 0.55 + 0.45 * 0.7 : 0.92;
    fill.scale.set(cup.radius * across, 1, cup.radius * across);
    fill.visible = false;
    // quantas doses de bebida o pedido atual leva (o copo enche por essa conta)
    const recipe = ORDERS[state.orderIndex]?.ingredients ?? {};
    const expected = Object.entries(recipe).reduce(
      (n, [id, c]) => n + (INGREDIENTS[id as keyof typeof INGREDIENTS]?.kind === 'liquid' || id === 'blood' ? (c as number) : 0),
      0,
    );
    drinkView.update(state.glass, expected || 2);
    const units = (Object.values(state.shaker.ingredients) as number[]).reduce((sum, count) => sum + count, 0);
    const height = units / (units + 2);
    level.visible = units > 0;
    level.scale.y = height;
    level.position.y = -0.075 * (1 - height);
    shakerSurface.visible = units > 0 && !state.shaker.closed;
    contents.render(state, changed || pausedChange || newSession);
    const parent = state.shaker.closed ? shaker : root;
    if (lid.parent !== parent) {
      if (state.shaker.closed) controls.releaseLid();
      parent.add(lid);
      if (state.shaker.closed) lid.position.set(0, 0.142, 0);
      else lid.position.copy(items.get('lid')!.home);
      lid.quaternion.identity();
      lid.updateMatrixWorld(true);
    }
  }
  render(session.state);
  // Começa com a bancada à vista, como no protótipo.
  return {
    render,
    recenter,
    /** Liga a música (precisa de um gesto do jogador antes, por regra dos navegadores). */
    startMusic() {
      if (listener.context.state === 'suspended') listener.context.resume().catch(() => {});
      pianist.start();
      murmurs.start();
      illuminate(session.order?.act ?? 1);
    },
    music: () => pianist.stats(),
    /** O que a introdução usa do bar do jogo (src/intro/game-intro.ts). */
    introHooks() {
      return {
        root,
        bar: art.bar,
        tablePeople: art.tablePeople,
        startPiano() {
          if (listener.context.state === 'suspended') listener.context.resume().catch(() => {});
          pianist.start();
          illuminate(session.order?.act ?? 1);
        },
        startRoom: () => murmurs.start(),
        pausePiano: (paused: boolean) => pianist.setPaused(paused),
        setCutscene(on: boolean) {
          cutscene = on;
          if (QUEST && !on && session.state.phase === 'playing') prefetchCustomer(session.state.orderIndex + 1);
          controls.setWatching(on);
          art.bar.door.auto = false; // a porta só abre quando alguém passa (customer-flow)
          toast.mesh.visible = false;
        },
      };
    },
    /** Diagnóstico: luzes do bar e se estão ligadas. */
    lightReport: () => {
      const out: string[] = [];
      art.bar.root.traverse((o) => {
        if ((o as THREE.Light).isLight) out.push(o.type + ':' + o.visible + ':' + (o as THREE.Light).castShadow);
      });
      return out;
    },
    setSound(on: boolean) {
      soundOn = on;
      voices.setLevel(on ? 1 : 0);
      pianist.setEnabled(on);
      foley.setEnabled(on);
      illuminate(session.order?.act ?? 1);
    },
    frame(time: number, dt: number, xrFrame?: XRFrame) {
      const mode = lightMode ? 'leve' : gl.xr.isPresenting ? 'vr' : 'alta';
      if (mode !== lastMode) {
        lastMode = mode;
        art.setQuality(mode, gl);
      }
      art.update(time / 1000, dt / 1000);
      art.stepShadows();
      customers?.update(dt / 1000);
      // na introdução a cena leva o jogador de um lugar a outro (fora do balcão): não segurar
      if (!cutscene) holdPlace();
      placeToast(dt / 1000);
      showFps(dt);
      const g = session.state.glass;
      sinkHint(time, Boolean(g.type) && (Object.keys(g.ingredients).length > 0 || g.returned));
      // a fala do pedido só aparece quando o cliente chega ao balcão
      const st = session.state;
      if (Boolean(session.order && customers?.isHere(st.orderIndex)) !== slipHere) drawSlip();
      updateVoice();
      updateMusic();
      swarm.update(dt);
      updateSwarmGrab();
      speech.mesh.visible = !cutscene && (st.paused || st.phase !== 'playing' || Boolean(customers?.isHere(st.orderIndex)));
      updateTalk(dt / 1000);
      controls.frame(time, dt, xrFrame);
      updateBody(dt / 1000);
      updateDrawerHint(time / 1000, dt / 1000);
      updateDemoEnd(dt / 1000);
    },
    confirmPreparation: contents.confirmPreparation,
    selectPage,
    /** Posição de um objeto na tela (px no canvas). Usado pelos testes de navegador. */
    locate(id: string) {
      const item = items.get(id);
      if (!item?.obj.visible) return null;
      const p = item.obj.getWorldPosition(new THREE.Vector3()).project(ctx.camera());
      if (p.z > 1) return null;
      const r = gl.domElement.getBoundingClientRect();
      return { x: r.left + ((p.x + 1) / 2) * r.width, y: r.top + ((1 - p.y) / 2) * r.height };
    },
    /** As respostas da conversa já podem ser escolhidas (a cena da vez já tocou). */
    talkReady: () => talkReady,
    talkDebug: () => talkFx.debug(),
    /** Resolve quando todos os modelos estão carregados e a estação está vestida. */
    whenReady,
    /** true quando os modelos do Blender já vestiram a estação. Usado pelos testes. */
    get ready() {
      return dressed;
    },
    /** Só para ensaios no simulador sem GPU: esconde a decoração a mais de `reach` metros (salão, mesas, piano). */
    declutter(reach = 2.4) {
      const p = new THREE.Vector3();
      art.bar.root.traverse((o) => {
        if (!(o as THREE.Mesh).isMesh) return;
        o.getWorldPosition(p);
        if (Math.hypot(p.x, p.z) > reach) o.visible = false;
      });
      for (const l of [...art.bar.pendantLights]) l.castShadow = false;
    },
    debugHands: () => controls.debugHands(),
    debugGlow: () => controls.debugGlow(),
    /** O objeto e todos os pais estão visíveis (ensaios). */
    isShown(id: string) {
      for (let o: THREE.Object3D | null = items.get(id)?.obj ?? null; o; o = o.parent) if (!o.visible) return false;
      return Boolean(items.get(id));
    },
    /** Drinks corporais (ensaios de VR): onde encostar para tirar a parte, em coordenadas da estação. */
    bodyTarget(part: string) {
      const p = new THREE.Vector3();
      const kind = player.target(part, p);
      root.worldToLocal(p);
      return { x: p.x, y: p.y, z: p.z, kind };
    },
    /** Ponta do utensílio na mão do VR, em coordenadas da estação. */
    toolTip(side: 'left' | 'right') {
      const hand = controls.handObject(side);
      if (!hand) return null;
      const p = root.worldToLocal(hand.localToWorld(new THREE.Vector3().copy(TOOL_REACH)));
      return { x: p.x, y: p.y, z: p.z };
    },
    gripOf(side: 'left' | 'right') {
      const hand = controls.handObject(side);
      if (!hand) return null;
      const p = root.worldToLocal(hand.getWorldPosition(new THREE.Vector3()));
      return { x: p.x, y: p.y, z: p.z };
    },
    /** Ponto (0, y, 0) do objeto em coordenadas da estação. Usado pelos testes de VR para mirar. */
    /** Livro de receitas (ensaios): em qual mão está e se já voltou ao atril pelo cordão. */
    heldIn: (side: 'left' | 'right') => controls.heldBy(side),
    /** Ensaios: a última fala de cliente tocada (pedido:fala:reclamação). */
    voiceDebug: () => lastVoiceKey,
    /** Ensaios: clientes servidos sentados no salão. */
    seatedDebug: () => customers?.seated() ?? [],
    /** Ensaios: o cliente do pedido atual já chegou ao balcão? */
    customerHere: () => Boolean(customers?.isHere(session.state.orderIndex)),
    /** Ensaios: quanto a porta está aberta (0 a 1). */
    doorDebug: () => Math.round(art.bar.door.openness * 100) / 100,
    bookAtRest: () => recipeBook.atRest(),
    /** Ensaios: a receita aberta no livro. */
    bookPage: () => pageIndex,
    /** Efeitos do corpo agora (ensaios): olho escuro, clarão e volume de cada ouvido. */
    bodyDebug: () => ({ ...bodyFx.debug(), arms: player.report() }),
    pointOf(id: string, y: number) {
      const p = root.worldToLocal(items.get(id)!.obj.localToWorld(new THREE.Vector3(0, y, 0)));
      return { x: p.x, y: p.y, z: p.z };
    },
    /** Diagnóstico: malhas visíveis por grupo de topo e luzes visíveis por tipo. */
    /** Mostra no VR o resultado de uma ação (o HTML some no óculos). */
    say(message: string) {
      if (VR_TOASTS && gl.xr.isPresenting && message) {
        toast.draw({ line: message, tone: 'system' });
        toastUntil = performance.now() + 3200;
      }
      if (/Lave o copo/.test(message)) callSink();
    },
    /** Som de cada ação do jogo (computador e VR). Bater/mexer/macerar no VR já soam pelo gesto. */
    actionSound(action: { type: string; target?: string; ingredient?: string }, ok: boolean) {
      if (action.type === 'togglePause' || action.type === 'start' || action.type === 'restart') return;
      const glassObj = items.get('glass')?.obj ?? null;
      const shakerObj = items.get('shaker')?.obj ?? null;
      const vessel = action.target === 'shaker' ? shakerObj : glassObj;
      if (!ok) return foley.play('error', vessel, 0.6);
      const vr = gl.xr.isPresenting;
      const series = (name: FoleyName, n: number, gap: number, at: THREE.Object3D | null) => {
        for (let i = 0; i < n; i++) foley.play(name, at, 0.9, i * gap);
      };
      switch (action.type) {
        case 'add': {
          const id = action.ingredient ?? '';
          if (id === 'ice') foley.play('ice', vessel);
          else if (['lime', 'mint', 'sugar', 'cockroach', 'spider', 'slug_slime'].includes(id) || isBodyPart(id)) foley.play('drop', vessel);
          else if (!vr) foley.play('pour', vessel, 0.7);
          break;
        }
        case 'shake': if (!vr) series('shake', 7, 0.11, shakerObj); break;
        case 'stir': if (!vr) series('stir', 4, 0.22, glassObj); break;
        case 'muddle': if (!vr) series('muddle', 3, 0.28, glassObj); break;
        case 'toggleLid': foley.play('lid', shakerObj); break;
        case 'transfer': foley.play('pour', glassObj, 0.8); break;
        case 'rinse': foley.play('water', vessel); break;
        case 'deliver': foley.play('deliver', glassObj); break;
        case 'extract': foley.play('squish', null, 0.9); pianist.sting('bram'); break;
        case 'selectGlass': foley.play('pick', glassObj, 0.8); break;
        default: break;
      }
    },
    eventSound(id: string) {
      foley.play(id === 'cockroach' ? 'skitter' : id === 'slug_slime' ? 'squish' : 'skitter', null, 0.7);
    },
    /** Exporta o bar para assar a luz (scripts/export-bake.js). */
    exportBake: () => art.exportBake(),
    bakedLight: () => art.baked(),
    meshReport(detail?: string) {
      const out: Record<string, number> = {};
      const materials: Record<string, number> = {};
      const lights: string[] = [];
      scene.traverseVisible((o) => {
        if ((o as THREE.Light).isLight) lights.push(o.type + (o.parent?.name ? '@' + o.parent.name : ''));
        if (!(o as THREE.Mesh).isMesh) return;
        let top: THREE.Object3D = o;
        while (top.parent && top.parent !== root && top.parent !== art.bar.root && top.parent !== scene) top = top.parent;
        const key = (top.parent === art.bar.root ? 'bar/' : top.parent === root ? 'estacao/' : '') + (top.name || top.type);
        out[key] = (out[key] ?? 0) + 1;
        if (key === detail) {
          const m = (o as THREE.Mesh).material as THREE.Material;
          materials[m.name || m.type] = (materials[m.name || m.type] ?? 0) + 1;
        }
      });
      return { meshes: Object.entries(out).sort((a, b) => b[1] - a[1]).slice(0, 25), lights, materials };
    },
    /** Custo do último quadro (chamadas de desenho, triângulos, luzes ativas). Diagnóstico de desempenho. */
    /** Diagnóstico: aproxima a câmera do computador (campo de visão em graus) para conferir detalhes. */
    zoom(fov = 80) {
      const cam = ctx.camera() as THREE.PerspectiveCamera;
      cam.fov = fov;
      cam.updateProjectionMatrix();
    },
    /**
     * Diagnóstico de desempenho: o que cada parte da cena custa (desenhos, triângulos,
     * transparência, materiais caros, texturas) e o custo de um quadro desenhado agora.
     */
    perfReport() {
      const shelf = new Set<THREE.Object3D>(art.bar.shelfBottles);
      const itemOf = new Map<THREE.Object3D, string>();
      for (const [id, it] of items) itemOf.set(it.obj, it.bottle ? 'garrafas do jogo' : 'objetos do balcão');
      const cats: Record<string, { malhas: number; triangulos: number; transparentes: number; fisicos: number; clearcoat: number }> = {};
      const textures = new Map<THREE.Texture, number>();
      const texInfo = new Map<THREE.Texture, string>();
      const programs = new Set<string>();
      function category(o: THREE.Object3D): string {
        for (let p: THREE.Object3D | null = o; p; p = p.parent) {
          if (itemOf.has(p)) return itemOf.get(p)!;
          if (shelf.has(p)) return 'garrafas da estante (decoração)';
          if (p.name === 'luz_assada') return 'bar (luz assada)';
          if (p.name === 'andando' || p === person) return 'clientes';
          if (art.tablePeople.includes(p)) return 'pessoas das mesas';
          if (p.name.startsWith('estatico:')) return 'bar (juntado, sem luz assada)';
          if (p === art.bar.root) return 'bar (outros)';
          if (p === root) return 'estação (outros)';
        }
        return 'cena';
      }
      scene.traverseVisible((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        const geo = mesh.geometry as THREE.BufferGeometry;
        const tris = (geo.index ? geo.index.count : geo.attributes.position.count) / 3;
        const key = category(mesh);
        const c = (cats[key] ??= { malhas: 0, triangulos: 0, transparentes: 0, fisicos: 0, clearcoat: 0 });
        c.malhas++;
        c.triangulos += Math.round(tris);
        for (const m of (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) as THREE.MeshPhysicalMaterial[]) {
          if (m.transparent) c.transparentes++;
          if (m.isMeshPhysicalMaterial) c.fisicos++;
          if (m.clearcoat) c.clearcoat++;
          programs.add(m.type + (m.clearcoat ? '+cc' : '') + (m.transmission ? '+tr' : ''));
          for (const v of Object.values(m)) {
            const t = v as THREE.Texture;
            if (t && t.isTexture && t.image) {
              const img = t.image as { width?: number; height?: number };
              textures.set(t, ((img.width ?? 0) * (img.height ?? 0) * 4 * 4) / 3);
              texInfo.set(t, (m.name || m.type) + ' ' + img.width + 'x' + img.height);
            }
          }
        }
      });
      // custo de um quadro: desenha a cena uma vez e lê o contador do renderizador
      const cam = gl.xr.isPresenting ? gl.xr.getCamera() : ctx.camera();
      gl.info.autoReset = false;
      gl.info.reset();
      const t0 = performance.now();
      if (!gl.xr.isPresenting) gl.render(scene, cam);
      const ms = performance.now() - t0;
      const frame = { desenhos: gl.info.render.calls, triangulos: gl.info.render.triangles, msCPU: Math.round(ms * 10) / 10 };
      gl.info.autoReset = true;
      let mb = 0;
      for (const v of textures.values()) mb += v;
      return {
        quadro: frame,
        porParte: Object.entries(cats).sort((a, b) => b[1].malhas - a[1].malhas),
        texturas: {
          quantidade: textures.size,
          mbNaGPU: Math.round(mb / 1e5) / 10,
          maiores: [...textures.entries()].sort((a, b) => b[1] - a[1]).slice(0, 30).map(([t, v]) => texInfo.get(t) + ' ' + Math.round(v / 1e5) / 10 + 'MB'),
        },
        memoria: gl.info.memory,
        tiposDeMaterial: [...programs],
        luzesTempoReal: (() => {
          let n = 0;
          scene.traverseVisible((o) => ((o as THREE.Light).isLight ? n++ : 0));
          return n;
        })(),
        luzAssada: art.baked()?.ok ?? false,
      };
    },
    stats() {
      let lights = 0,
        meshes = 0;
      scene.traverseVisible((o) => {
        if ((o as THREE.Light).isLight) lights++;
        if ((o as THREE.Mesh).isMesh) meshes++;
      });
      return { calls: gl.info.render.calls, triangles: gl.info.render.triangles, lights, meshes, programs: gl.info.programs?.length };
    },
    /** Altura da boca de uma garrafa acima da origem. Usado pelos testes de VR. */
    mouth(id: string) {
      return items.get(id)?.mouth ?? 0.135;
    },
    /** Posição de um objeto em coordenadas da estação. Usado pelos testes de navegador. */
    where(id: string) {
      const p = root.worldToLocal(items.get(id)!.obj.getWorldPosition(new THREE.Vector3()));
      return { x: p.x, y: p.y, z: p.z };
    },
    /** Gira a câmera desktop para olhar um objeto. Usado pelos testes de navegador. */
    lookAt(id: string | [number, number, number]) {
      const camera = ctx.camera();
      const target =
        typeof id === 'string'
          ? items.get(id)!.obj.getWorldPosition(new THREE.Vector3())
          : root.localToWorld(new THREE.Vector3(...id));
      camera.lookAt(target);
      camera.updateMatrixWorld(true);
    },
    destroy() {
      pianist.dispose();
      murmurs.dispose();
      foley.dispose();
      listener.removeFromParent();
      controls.destroy();
      contents.destroy();
      bodyFx.dispose();
      player.root.removeFromParent();
      for (const p of panels) p.dispose();
      root.removeFromParent();
    },
  };
}
