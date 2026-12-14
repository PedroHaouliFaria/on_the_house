// Entrada do jogador: mouse/teclado no desktop e controles/mãos no Quest.
// Porta direta do station-controls.js do protótipo: mesmos limiares e regras.
import * as THREE from 'three';
import { INGREDIENTS } from '../domain/game.js';
import { group, sphere } from '../scene/blockout';
import type { Action, Item, Result } from '../scene/types';
import { muddleStep, newMotion, pourStep, STIR_NEEDED, stirStep } from './motion.js';
import { throwPhysics } from './throw-physics';
import { GESTURE_SLACK, glassShape } from '../scene/glass-shapes.js';
import { restingSurfaceAt, settleHeight } from './bottle-placement.js';

type Motion = ReturnType<typeof newMotion>;
const isIngredient = (id: string): id is keyof typeof INGREDIENTS => Object.hasOwn(INGREDIENTS, id);
const kindOf = (id: string) => (isIngredient(id) ? INGREDIENTS[id].kind : undefined);
const isSpecial = (id: string) => isIngredient(id) && Boolean((INGREDIENTS[id] as { special?: boolean }).special);

interface Holder {
  el: THREE.Object3D;
  held: Item | null;
  motion: Motion;
  previous: THREE.Vector3;
  isMouse?: boolean;
  side?: XRHandedness;
  trackedSpecial?: boolean;
  triggerItem?: Item | null;
  sampled?: boolean;
  velocity?: THREE.Vector3;
  spin?: THREE.Vector3;
}
interface Hand extends Holder {
  side: XRHandedness;
  aim: THREE.Object3D;
  source: XRInputSource | null;
  velocity: THREE.Vector3;
  spin: THREE.Vector3;
  lastPos: THREE.Vector3;
  lastRot: THREE.Quaternion;
  cursor: THREE.Object3D;
  /** linha do controle: só aparece apontando para um botão (pointable) */
  line?: THREE.Line;
  gripPressed?: boolean;
  selectPressed?: boolean;
  rawGrip?: boolean;
  rawSelect?: boolean;
  /** objeto mirado que está longe demais para pegar */
  far?: Item | null;
  /** o controle tem pose neste quadro (vale também para a mão perdida: o coto segue o braço) */
  posed?: boolean;
}

export interface ControlsOptions {
  scene: THREE.Scene;
  gl: THREE.WebGLRenderer;
  camera: () => THREE.Camera;
  root: THREE.Object3D;
  items: Map<string, Item>;
  flow: THREE.Object3D;
  cursors: THREE.Object3D[];
  act: (action: Action) => Result;
  activate: (id: string) => boolean;
  feedback: (message: string) => void;
  session: { state: any; dispatch: (action: Action) => Result };
  collectSource: (id: string) => void;
  tickEnvironment: (dt: number) => void;
  updateVesselPanels: (holders: Holder[]) => void;
  /** Gesto em andamento: progresso 0..1 e `step` a cada batida/volta/pilada (som e anel). */
  /** O jogador tentou trocar/descartar o copo sujo: a pia chama atenção. */
  onDirtyGlass?: () => void;
  /** Som de manuseio pelo material do objeto: pegar, pousar ou bater (força 0..1). */
  onSound?: (kind: 'pick' | 'place' | 'impact', item: Item, strength?: number) => void;
  /** Chacoalhou com força (troca de direção): a coqueteleira ou o copo soam pelo conteúdo. */
  onRattle?: (item: Item, strength: number) => void;
  /** Líquido caindo (chamado a cada quadro enquanto despeja; null = parou). */
  onPour?: (where: THREE.Object3D | null) => void;
  onGesture?: (kind: 'shake' | 'stir' | 'muddle', progress: number, step: boolean, where: THREE.Object3D) => void;
  onInteraction: () => void;
}

/**
 * Em VR só se pega o que está ao alcance da mão (Felipe, 27/11/2026: "nao deixe ele pegar as
 * coisas de muito longe, apenas de aproximidade"). A mira ainda escolhe entre os objetos
 * próximos e aciona placas, páginas e medalhões à distância.
 */
const REACH = 0.32;

/** Ponto de cada utensílio (no próprio objeto) que fica na mão em VR: o fim do cabo. */
const GRIPS: Record<string, [number, number, number]> = {
  spoon: [0, -0.17, 0],
  pestle: [0, 0.07, 0],
};

export function bindControls(o: ControlsOptions) {
  const { scene, gl, root, items, flow, cursors, act, activate, feedback, session } = o;
  const ray = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const vec = () => new THREE.Vector3();
  const here = vec(),
    point = vec(),
    dest = vec(),
    delta = vec(),
    axis = vec();
  const quaternion = new THREE.Quaternion();
  const roots = [...items.values()].map((item) => item.obj);
  const lookup = new Map([...items.values()].map((item) => [item.obj, item]));
  const hands: Hand[] = [];
  const events = new AbortController();
  const listeners = { signal: events.signal };
  const canvas = gl.domElement;
  const portions = new Set(['lime', 'ice', 'mint']);
  const portionAtRest = new Map([...portions].map((id) => [id, items.get(id)!.obj.visible]));
  const bottles = [...items.values()].filter((item) => kindOf(item.id) === 'liquid');
  const physics = throwPhysics(
    root,
    bottles,
    (item) => holders().some((hand) => hand.held === item),
    items.get('drawer')?.obj,
  );
  physics.onImpact = (item, dv) => o.onSound?.('impact', item, Math.min(1, dv / 4));
  const change = new THREE.Quaternion();
  const sugarDose = items.get('spoon')!.obj.getObjectByName('sugar-dose');
  let spoonLoaded = false;
  function loadSpoon(loaded: boolean) {
    spoonLoaded = loaded;
    if (sugarDose) sugarDose.visible = loaded;
  }
  loadSpoon(false);
  const desktop: Holder = { el: o.camera(), held: null, motion: newMotion(), previous: vec(), isMouse: true };
  let activeCanvas = false,
    down: { x: number; y: number; dragged: boolean } | null = null,
    lastHover = 0,
    wasImmersed = false;
  const live = () => session.state.phase === 'playing' && !session.state.paused;
  const immersed = () => gl.xr.isPresenting;

  function fromRay(hand?: Holder) {
    const hits = ray.intersectObjects(roots, true);
    for (const hit of hits) {
      let obj: THREE.Object3D | null = hit.object;
      while (obj && obj.visible && !lookup.has(obj)) obj = obj.parent;
      const item = obj ? lookup.get(obj) : undefined;
      if (item && item.obj.visible && canTarget(hand, item)) return item;
    }
    return null;
  }
  function underMouse() {
    if (!activeCanvas || immersed()) return null;
    ray.near = 0.02;
    ray.far = 6;
    ray.setFromCamera(pointer, o.camera());
    return fromRay(desktop);
  }
  function canTarget(hand: Holder | undefined, item: Item) {
    // Com algo na mão, as outras garrafas não são alvo (não se usa garrafa em garrafa):
    // a mira atravessa a fileira da frente até a plaqueta de trás.
    if (hand?.held && hand.held !== item && kindOf(item.id) === 'liquid') return false;
    const owner = holders().find((h) => h.held === item);
    return !owner || (owner !== hand && Boolean(hand?.held) && ['glass', 'shaker'].includes(item.id));
  }
  function front(hand: Hand) {
    if (hand.held?.id === 'spoon') {
      const nearby = closeTarget(hand, ['sugar', 'glass', 'shaker'], 0.079, 0.09);
      if (nearby) return nearby;
    }
    hand.el.getWorldPosition(here);
    let result: Item | null = null,
      distance = 0.135;
    for (const item of items.values()) {
      if (!item.obj.visible || item.id.startsWith('slot-') || !canTarget(hand, item)) continue;
      item.obj.getWorldPosition(point);
      // a colher é fina: conta a distância até o cabo inteiro, não só até o centro dela
      // (Felipe, 11/12/2026: "as vezes ta dificil de pegar a colher")
      const d = here.distanceTo(point) - (item.id === 'spoon' ? 0.05 : 0);
      if (d < distance) {
        result = item;
        distance = d;
      }
    }
    // A frente da gaveta (o puxador) vence os utensílios lá dentro: com a mão vazia no puxador,
    // apertar fecha a gaveta em vez de pegar a ferramenta mais perto.
    const drawer = items.get('drawer');
    if (drawer?.obj.visible && !hand.held && result && result !== drawer) {
      drawer.obj.getWorldPosition(point);
      if (here.distanceTo(point) < 0.1) return drawer;
    }
    if (result) return result;
    hand.aim.getWorldPosition(here);
    axis.set(0, 0, -1).applyQuaternion(hand.aim.getWorldQuaternion(quaternion));
    ray.near = 0.01;
    ray.far = 6;
    ray.set(here, axis);
    const hit = fromRay(hand);
    hand.far = null;
    if (hit && !hand.held && grabbable(hit)) {
      hand.el.getWorldPosition(here);
      hit.obj.getWorldPosition(point);
      if (here.distanceTo(point) > REACH) {
        hand.far = hit;
        return null;
      }
    }
    return hit;
  }
  function grabbable(item: Item) {
    return Boolean(item.held) || Boolean(item.grabAs) || item.id.startsWith('bin-') || item.id.startsWith('choose-') || item.id.startsWith('event-');
  }
  /** Tentou pegar algo longe: aviso claro e um toque no controle. */
  function tooFar(hand: Hand) {
    const item = hand.far;
    if (!item) return false;
    item.obj.getWorldPosition(point);
    root.worldToLocal(point);
    const low = point.y < 1.0;
    feedback(
      'Longe demais para pegar ' + (item.name ? item.name.toLowerCase() : 'isso') + '. ' +
        (low ? 'Abaixe-se e estique a mão até ele.' : 'Estique a mão até encostar nele.'),
    );
    const pad = hand.source?.gamepad as (Gamepad & { hapticActuators?: { pulse(v: number, ms: number): unknown }[] }) | undefined;
    try {
      pad?.hapticActuators?.[0]?.pulse(0.5, 70);
    } catch {
      /* sem vibração */
    }
    return true;
  }
  const allHolders: Holder[] = [desktop];
  const holders = () => allHolders;
  function resetItem(holder: Holder) {
    const item = holder.held;
    if (!item) return;
    if (item.tether) {
      // Livro de receitas: o cordão o recolhe até o atril (animado pela cena).
      holder.held = null;
      holder.triggerItem = null;
      holder.motion = newMotion();
      item.tether();
      return;
    }
    // Utensílios da gaveta não voltam sozinhos: caem de onde estão.
    if (item.stow) return throwItem(holder, delta.set(0, 0, 0), axis.set(0, 0, 0));
    item.obj.position.copy(item.home);
    if (item.homeQuaternion) item.obj.quaternion.copy(item.homeQuaternion);
    else item.obj.quaternion.identity();
    if (portions.has(item.id)) item.obj.visible = portionAtRest.get(item.id)!;
    if (item.id === 'spoon') loadSpoon(false);
    if (item.id === 'glass') items.get('receiving-hand')!.obj.visible = false;
    if (isSpecial(item.id)) item.obj.visible = false;
    holder.trackedSpecial = false;
    holder.triggerItem = null;
    holder.held = null;
    holder.motion = newMotion();
    flow.visible = false;
  }
  function releaseAll() {
    for (const holder of holders()) resetItem(holder);
    for (const cursor of cursors) cursor.visible = false;
  }
  function restoreThrown() {
    for (const item of [...physics.bodies.keys()]) {
      physics.remove(item);
      item.obj.position.copy(item.home);
      item.obj.quaternion.copy(item.homeQuaternion ?? quaternion.identity());
      if (portions.has(item.id)) item.obj.visible = portionAtRest.get(item.id)!;
      if (isSpecial(item.id)) item.obj.visible = false;
      item.stow?.();
    }
  }
  /** Copos largados (cópias paradas do copo antigo), até 8; somem com o próximo cliente. */
  const leftovers: THREE.Object3D[] = [];
  function leaveGlass(glass: Item) {
    const holder = holders().find((h) => h.held === glass);
    glass.obj.updateMatrixWorld(true);
    const copy = glass.obj.clone(true);
    glass.obj.getWorldPosition(point);
    root.worldToLocal(point);
    const yaw = new THREE.Euler().setFromQuaternion(glass.obj.getWorldQuaternion(quaternion), 'YXZ').y;
    if (holder) {
      // estava na mão: pousa em pé na bancada logo abaixo (ou some, se não há bancada embaixo)
      const base = 0.082;
      const surface = restingSurfaceAt({ x: point.x, y: point.y - base, z: point.z });
      if (surface === null || surface < 0.5) return releaseGlassHolder(holder);
      point.y = surface + base + 0.002;
      releaseGlassHolder(holder);
    }
    copy.position.copy(point);
    copy.quaternion.setFromEuler(new THREE.Euler(0, yaw, 0, 'YXZ'));
    copy.scale.copy(glass.obj.scale);
    copy.traverse((child) => {
      if (child.userData.glowShell) child.visible = false;
      child.raycast = () => {};
      child.userData = { leftover: true };
    });
    root.add(copy);
    leftovers.push(copy);
    while (leftovers.length > 8) leftovers.shift()!.removeFromParent();
  }
  function releaseGlassHolder(holder: Holder) {
    holder.held = null;
    holder.triggerItem = null;
    holder.motion = newMotion();
    items.get('receiving-hand')!.obj.visible = false;
  }
  function pick(holder: Holder, target: Item | null) {
    let item = target;
    // Os modelos na estante são a fonte do copo: pegar um deles põe esse copo vazio na mão.
    if (item?.id.startsWith('choose-')) {
      if (session.state.phase === 'menu') act({ type: 'start' });
      const glass = items.get('glass')!;
      // Felipe (11/12/2026): "poder pegar infinitos copos, nao so recuperar aquele". Cada pega na
      // estante é um copo novo e vazio; o anterior, se estava em uso, fica largado onde estava
      // (uma cópia parada, que some com o próximo cliente). O preparo continua no copo novo.
      if (!live()) return;
      const current = session.state.glass;
      const used = Boolean(current.type) && (Object.keys(current.ingredients).length > 0 || holders().some((h) => h.held === glass));
      if (!act({ type: 'selectGlass', glass: item.id.slice(7), fresh: true }).ok) return;
      if (used) leaveGlass(glass);
      physics.remove(glass);
      if (holder.isMouse) {
        // No desktop o copo escolhido vai direto para o lugar dele na bancada.
        glass.obj.position.copy(glass.home);
        glass.obj.quaternion.identity();
        return;
      }
      item = glass;
    }
    const source = item?.id.startsWith('event-') ? item : null;
    if (source) item = items.get(source.id.slice(6)) ?? null;
    if (item?.id.startsWith('bin-')) item = items.get(item.id.slice(4)) ?? null;
    if (item?.grabAs) item = items.get(item.grabAs) ?? null;
    if (item?.tether) {
      // O livro se lê a qualquer hora, sem começar o turno.
      if (holders().some((h) => h.held === item)) return;
      o.onInteraction();
      holder.held = item;
      holder.motion = newMotion();
      follow(holder);
      feedback(item.name + ' em mãos. Solte para ele voltar ao atril.');
      o.onSound?.('pick', item);
      return;
    }
    if (item?.id === 'sugar') {
      feedback('Pegue a colher para retirar o açúcar.');
      return;
    }
    if (!item?.held || holders().some((h) => h.held === item)) return;
    if (session.state.phase === 'menu') act({ type: 'start' });
    if (!live()) {
      feedback(
        session.state.paused
          ? 'Turno pausado. Selecione Retomar para usar o balcão.'
          : 'Reinicie o turno para usar o balcão.',
      );
      return;
    }
    if (item.id === 'lid' && session.state.shaker.closed) act({ type: 'toggleLid' });
    if (source) {
      if (!source.obj.visible) return;
      const event = session.state.event;
      if (event?.ingredient === item.id && event.status === 'available') {
        act({ type: 'collect', ingredient: item.id });
      } else {
        o.collectSource(item.id);
      }
      holder.trackedSpecial = event?.ingredient === item.id && event.status === 'collected';
      item.obj.visible = true;
    }
    if (!source && physics.bodies.has(item)) holder.trackedSpecial = Boolean(item.thrownSpecial);
    physics.remove(item);
    holder.sampled = false;
    holder.velocity?.set(0, 0, 0);
    holder.spin?.set(0, 0, 0);
    o.onInteraction();
    holder.held = item;
    if (item.stow) item.stowed = false;
    if (portions.has(item.id)) item.obj.visible = true;
    holder.motion = newMotion();
    follow(holder);
    item.obj.getWorldPosition(holder.previous);
    feedback(item.id === 'glass' ? 'Copo em mãos. Entregue ao cliente ou leve à pia.' : item.name + ' em mãos.');
    o.onSound?.('pick', item);
  }
  function follow(holder: Holder) {
    const anchor = holder.el;
    const obj = holder.held!.obj;
    const hold = holder.held!.hold;
    point.set(...((holder.isMouse ? (hold ? [0, -0.06, -0.5] : [0.18, -0.2, -0.43]) : [0, 0, -0.045]) as [number, number, number]));
    anchor.localToWorld(point);
    root.worldToLocal(point);
    obj.position.copy(point);
    anchor.getWorldQuaternion(quaternion);
    obj.quaternion.copy(quaternion);
    if (!holder.isMouse && holder.held!.id === 'spoon') obj.rotateX(Math.PI);
    // Utensílios longos: a mão segura a ponta do cabo, não o meio (Felipe, 27/11/2026:
    // "estamos pegando a colher pela cabeca, e nao pelo cabo"). A concha e a cabeça do
    // macerador ficam bem abaixo da mão e alcançam o fundo do copo pousado na bancada.
    const grip = !holder.isMouse && GRIPS[holder.held!.id];
    if (grip) obj.position.sub(dest.set(...grip).applyQuaternion(obj.quaternion));
    if (hold && !holder.isMouse) {
      obj.quaternion.multiply(hold.turn);
      obj.position.sub(dest.copy(hold.grip).applyQuaternion(obj.quaternion));
    }
    obj.updateMatrixWorld(true);
  }
  // Felipe (11/12/2026): "deve ficar mais claro quando chega perto do item e vai pegar ele, mostra
  // um glow ou alguma coisa indicando que da pra segurar aquilo". O que está ao alcance da mão vazia
  // ganha um contorno quente que pulsa (uma casca por trás do próprio modelo, sem mexer no material
  // dele); placas e páginas continuam com o anel.
  const glowMat = new THREE.MeshBasicMaterial({
    color: '#ffcf7a',
    transparent: true,
    opacity: 0.4,
    side: THREE.BackSide,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const glowShells = new Map<Item, THREE.Object3D[]>();
  const glowing = new Map<Holder, Item>();
  function shellsOf(item: Item) {
    let shells = glowShells.get(item);
    if (shells) return shells;
    shells = [];
    const meshes: THREE.Mesh[] = [];
    item.obj.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh && m.visible && !m.userData.glowShell) meshes.push(m);
    });
    for (const m of meshes.slice(0, 24)) {
      const shell = new THREE.Mesh(m.geometry, glowMat);
      shell.userData.glowShell = true;
      shell.scale.setScalar(1.09);
      shell.raycast = () => {};
      shell.renderOrder = 5;
      shell.visible = false;
      m.add(shell);
      shells.push(shell);
    }
    glowShells.set(item, shells);
    return shells;
  }
  function glow(holder: Holder, item: Item | null) {
    const before = glowing.get(holder);
    if (before === item) return;
    if (before && ![...glowing.entries()].some(([h, it]) => h !== holder && it === before))
      for (const sh of shellsOf(before)) sh.visible = false;
    if (item) {
      glowing.set(holder, item);
      for (const sh of shellsOf(item)) sh.visible = true;
    } else glowing.delete(holder);
  }
  /**
   * Felipe (14/12/2026): "aquela linha que sai do controle que a gente tirou [...] apareca pra
   * clicar no altura e no pausar e no chat". A linha volta só para os botões de longe: Altura,
   * Pausar e as respostas da conversa. Para pegar objetos continua sem linha (só a mão).
   */
  const pointable = (id: string) => id === 'pause' || id === 'height' || id.startsWith('reply-');
  function showLine(holder: Holder | undefined, item: Item | null) {
    const hand = holder as Hand | undefined;
    if (!hand?.line) return;
    const on = Boolean(item && !hand.held && pointable(item.id));
    hand.line.visible = on;
    if (!on) return;
    hand.aim.getWorldPosition(here);
    item!.obj.getWorldPosition(point);
    hand.line.scale.z = Math.max(0.05, here.distanceTo(point) / 1.2);
  }
  function mark(item: Item | null, cursorRing: THREE.Object3D, holder?: Holder) {
    showLine(holder, item);
    const canGrab = Boolean(item && holder && !holder.held && !holder.isMouse && grabbable(item));
    if (holder && !holder.isMouse) glow(holder, canGrab ? item : null);
    cursorRing.visible = Boolean(item) && !canGrab;
    if (!item || canGrab) return;
    item.obj.getWorldPosition(cursorRing.position);
    root.worldToLocal(cursorRing.position);
    if (item.held) cursorRing.position.y -= 0.035;
    else cursorRing.position.z += 0.015;
    cursorRing.rotation.x = item.held || ['sink', 'tray'].includes(item.id) ? -Math.PI / 2 : 0;
  }
  function operate(holder: Holder, target: Item | null, release = false) {
    o.onInteraction();
    const item = holder.held;
    // Placas e pausa também funcionam antes do primeiro pedido e durante a pausa.
    if (!item) {
      if (target?.id.startsWith('event-')) return pick(holder, target);
      if (target && activate(target.id)) return;
      if (holder.isMouse && !release && target) pick(holder, target);
      return;
    }
    if (item.tether) {
      if (release) resetItem(holder);
      else if (target) activate(target.id);
      return;
    }
    if (!live()) return;
    // Mouse: soltar na gaveta aberta (qualquer objeto) ou um utensílio sobre uma superfície o pousa ali.
    const drawer = items.get('drawer');
    const overDrawer = Boolean(drawer) && target === drawer && drawer!.obj.position.x < drawer!.home.x;
    if (holder.isMouse && release && (overDrawer || item.stow)) {
      const surfaces = overDrawer ? [drawer!.obj] : root.children.filter((child) => child.userData.box);
      const hit = ray.intersectObjects(surfaces, true)[0];
      if (hit?.face && hit.face.normal.y > 0.5) {
        root.worldToLocal(point.copy(hit.point));
        point.y += item.stow ? 0.025 : 0.12;
        item.obj.position.copy(point);
        if (item.stow) item.obj.rotation.set(0, holder.el.rotation.y, 0);
      }
      throwItem(holder, delta.set(0, 0, 0), axis.set(0, 0, 0));
      return;
    }
    const id = item.id;
    const container = target?.id === 'glass' || target?.id === 'shaker' ? target.id : null;
    if (id === 'lid') {
      if (!release) return;
      resetItem(holder);
      if (container === 'shaker' && !session.state.shaker.closed) act({ type: 'toggleLid' });
      return;
    }
    if (kindOf(id) === 'liquid') {
      if (holder.isMouse && target?.id === 'slot-' + id) {
        resetItem(holder);
        feedback(item.name + ' no seu lugar.');
        o.onSound?.('place', item);
      } else if (holder.isMouse && container) {
        act({ type: 'add', ingredient: id, target: container });
      } else if (target?.id === 'pause' || target?.id === 'height') {
        activate(target.id);
      } else {
        feedback(
          holder.isMouse
            ? 'Clique no recipiente para dosar ou na base desta garrafa para guardá-la.'
            : 'Incline a garrafa perto da boca do recipiente para despejar.',
        );
      }
      return;
    }
    if (!holder.isMouse && !release && (id === 'spoon' || id === 'pestle') && (container || target?.id === 'sugar')) return;
    if (id === 'spoon' && target?.id === 'sugar') {
      loadSpoon(true);
      feedback('Colher com uma porção de açúcar. Leve-a até o recipiente.');
      return;
    }
    if (id === 'spoon' && container && spoonLoaded) {
      const result = act({ type: 'add', ingredient: 'sugar', target: container });
      if (result.ok) {
        loadSpoon(false);
        if (holder.isMouse) resetItem(holder);
      }
      return;
    }
    if (isIngredient(id) && container) {
      if (!release && !holder.isMouse) feedback('Solte o ingrediente sobre o recipiente.');
      else act({ type: 'add', ingredient: id, target: container });
    } else if (release && holder.trackedSpecial) {
      act({ type: 'discardSpecial' });
    } else if (id === 'spoon' && container === 'glass') act({ type: 'stir' });
    else if (id === 'pestle' && container === 'glass') act({ type: 'muddle' });
    else if (id === 'shaker' && container === 'glass') act({ type: 'transfer' });
    else if (id === 'glass' && ['customer', 'receiving-hand', 'tray'].includes(target?.id ?? '')) {
      if (act({ type: 'deliver' }).ok) resetItem(holder);
    } else if ((id === 'glass' || id === 'shaker') && target?.id === 'sink') act({ type: 'rinse', target: id });
    else if (id === 'shaker' && !release && Object.keys(session.state.shaker.ingredients).length > 0) {
      if (!session.state.shaker.closed) act({ type: 'toggleLid' }); // a tampa encaixa sozinha
      act({ type: 'shake' });
    }
    else if (!release && target && activate(target.id)) return;
    else if (!release) feedback('Aponte para o recipiente, a pia ou a bandeja.');
    if (release || (holder.isMouse && isIngredient(id))) resetItem(holder);
  }
  function sampleRelease(hand: Hand, dt: number) {
    const obj = hand.held!.obj;
    if (hand.sampled && dt > 0 && dt <= 100) {
      const blend = 1 - Math.exp(-dt / 30);
      delta.subVectors(obj.position, hand.lastPos).multiplyScalar(1000 / dt);
      hand.velocity.lerp(delta.clampLength(0, 8), blend);
      change.copy(hand.lastRot).invert().premultiply(obj.quaternion);
      const length = Math.hypot(change.x, change.y, change.z);
      const angle = 2 * Math.atan2(length, Math.abs(change.w));
      delta
        .set(change.x, change.y, change.z)
        .multiplyScalar(length ? (Math.sign(change.w || 1) * angle * 1000) / (length * dt) : 0);
      hand.spin.lerp(delta.clampLength(0, 25), blend);
    } else {
      hand.velocity.set(0, 0, 0);
      hand.spin.set(0, 0, 0);
    }
    hand.lastPos.copy(obj.position);
    hand.lastRot.copy(obj.quaternion);
    hand.sampled = true;
  }
  function throwItem(holder: Holder, velocity: THREE.Vector3, spin: THREE.Vector3) {
    const item = holder.held!;
    physics.launch(item, session.state, velocity, spin);
    if (item.id === 'glass') items.get('receiving-hand')!.obj.visible = false;
    item.thrownSpecial = holder.trackedSpecial;
    holder.trackedSpecial = false;
    holder.triggerItem = null;
    holder.held = null;
    holder.sampled = false;
    flow.visible = false;
  }
  function closeTarget(holder: Holder, ids: string[], offset = 0, radius = 0.145) {
    point.set(0, offset, 0);
    holder.held!.obj.localToWorld(point);
    let result: Item | null = null,
      closest = radius;
    for (const id of ids) {
      const item = items.get(id);
      if (!item?.obj.visible) continue;
      dest.set(0, id === 'glass' ? glassShape(session.state.glass.type).rim : id === 'shaker' ? 0.112 : 0, 0);
      item.obj.localToWorld(dest);
      const d = dest.distanceTo(point);
      if (d < closest) {
        result = item;
        closest = d;
      }
    }
    return result;
  }
  function drop(hand: Hand) {
    if (!hand.held) return;
    if (hand.held.tether) return resetItem(hand);
    follow(hand);
    const id = hand.held.id;
    let target: Item | null = null;
    if (id === 'lid') target = closeTarget(hand, ['shaker'], -0.03, 0.085);
    else if (kindOf(id) === 'solid') target = closeTarget(hand, ['glass', 'shaker']);
    else if (id === 'glass') target = closeTarget(hand, ['receiving-hand', 'tray', 'sink'], 0, 0.19);
    else if (id === 'shaker') target = closeTarget(hand, ['sink'], 0, 0.19);
    if (target) operate(hand, target, true);
    else if (id === 'blood') restSyringe(hand);
    else if (!setDown(hand)) throwItem(hand, hand.velocity, hand.spin);
  }
  /**
   * Seringa cheia solta fora do copo: deita na bancada onde foi solta (ou, longe de uma bancada,
   * no lugar das partes tiradas), nunca no chão. Felipe (11/12/2026): "a seringa e a unica que
   * nao deve teletransportar pro chao, apenas os outros".
   */
  function restSyringe(hand: Hand) {
    const item = hand.held!;
    item.obj.getWorldPosition(point);
    root.worldToLocal(point);
    const surface = restingSurfaceAt({ x: point.x, y: point.y - 0.016, z: point.z });
    if (surface !== null && surface > 0.5 && point.y - surface < 0.3) item.obj.position.set(point.x, surface + 0.016 + 0.002, point.z);
    else item.obj.position.copy(item.home);
    const yaw = new THREE.Euler().setFromQuaternion(item.obj.quaternion, 'YXZ').y;
    item.obj.quaternion.setFromEuler(new THREE.Euler(0, yaw, 0, 'YXZ'));
    physics.remove(item);
    item.obj.visible = true;
    hand.held = null;
    hand.trackedSpecial = false;
    hand.triggerItem = null;
    hand.motion = newMotion();
    hand.sampled = false;
    feedback('Seringa com sangue na bancada.');
    o.onSound?.('place', item);
  }
  /**
   * Assistência de pouso (boa prática de VR): soltar devagar um recipiente ou garrafa
   * logo acima de uma bancada ou prateleira o assenta em pé ali, sem tombar nem quicar.
   * Soltar em movimento continua sendo arremesso.
   */
  function setDown(hand: Hand) {
    const item = hand.held!;
    const base = settleHeight(item.id, kindOf(item.id), session.state);
    if (base === null || hand.velocity.length() > 0.9) return false;
    item.obj.getWorldPosition(point);
    root.worldToLocal(point);
    const surface = restingSurfaceAt({ x: point.x, y: point.y - base, z: point.z });
    if (surface === null || surface < 0.5 || point.y - base - surface > 0.3) return false;
    item.obj.position.set(point.x, surface + base + 0.002, point.z);
    // Não deixa dois objetos ocupando o mesmo lugar: afasta do vizinho na mesma superfície.
    const radius = (it: Item) => (it.id === 'glass' ? glassShape(session.state.glass.type).radius + 0.01 : it.id === 'shaker' ? 0.072 : (it.bottle?.radius ?? 0.05) + 0.004);
    for (let pass = 0; pass < 3; pass++) {
      for (const other of items.values()) {
        if (other === item || !other.obj.visible || !(other.id === 'glass' || other.id === 'shaker' || kindOf(other.id) === 'liquid')) continue;
        if (holders().some((h) => h.held === other)) continue;
        other.obj.getWorldPosition(dest);
        root.worldToLocal(dest);
        if (Math.abs(dest.y - item.obj.position.y) > 0.15) continue;
        const dx = item.obj.position.x - dest.x,
          dz = item.obj.position.z - dest.z;
        const gap = Math.hypot(dx, dz);
        const need = radius(item) + radius(other);
        if (gap >= need) continue;
        const ux = gap > 1e-4 ? dx / gap : 1,
          uz = gap > 1e-4 ? dz / gap : 0;
        item.obj.position.x = dest.x + ux * need;
        item.obj.position.z = dest.z + uz * need;
      }
    }
    // Fica em pé, mantendo só o giro em torno do eixo vertical.
    const yaw = new THREE.Euler().setFromQuaternion(item.obj.quaternion, 'YXZ').y;
    item.obj.quaternion.setFromEuler(new THREE.Euler(0, yaw, 0, 'YXZ'));
    physics.remove(item);
    if (item.id === 'glass') items.get('receiving-hand')!.obj.visible = false;
    hand.held = null;
    hand.trackedSpecial = false;
    hand.triggerItem = null;
    hand.motion = newMotion();
    hand.sampled = false;
    flow.visible = false;
    feedback(item.name + ' na bancada.');
    o.onSound?.('place', item);
    return true;
  }
  function tipIn(id: string) {
    return items.get(id)!.obj.worldToLocal(dest.copy(point));
  }
  function updateUtensil(hand: Hand) {
    const spoon = hand.held!.id === 'spoon';
    const { glass, shaker } = session.state;
    point.set(0, spoon ? 0.079 : -0.1, 0);
    hand.held!.obj.localToWorld(point);
    if (spoon && !spoonLoaded) {
      const jar = tipIn('sugar');
      if (Math.hypot(jar.x, jar.z) < 0.084 && jar.y >= 0 && jar.y <= 0.097) {
        loadSpoon(true);
        feedback('Colher com uma porção de açúcar.');
      }
    }
    const { rim, bottom, radius: inner } = glassShape(glass.type);
    const radius = inner + GESTURE_SLACK;
    const tip = tipIn('glass');
    const aligned = Math.hypot(tip.x, tip.z) < radius;
    const inside = aligned && tip.y >= bottom && tip.y <= rim;
    if (!spoon) {
      const ready = glass.ingredients.lime && glass.ingredients.sugar;
      // A ponta pode atravessar ligeiramente o fundo virtual no fim da batida.
      const overGlass = aligned && tip.y >= bottom - 0.025 && tip.y < rim + 0.16;
      if (!muddleStep(hand.motion, tip.y, rim, ready && overGlass)) return;
      if (!glass.muddled && !act({ type: 'muddle' }).ok) return;
      o.onGesture?.('muddle', 1, true, items.get('glass')!.obj);
      return;
    }
    if (spoonLoaded) {
      stirStep(hand.motion, tip, false);
      const shakerTip = tipIn('shaker');
      const inShaker =
        !shaker.closed && Math.hypot(shakerTip.x, shakerTip.z) < 0.067 && shakerTip.y >= -0.11 && shakerTip.y <= 0.112;
      if (inside || inShaker) {
        const result = act({ type: 'add', ingredient: 'sugar', target: inside ? 'glass' : 'shaker' });
        if (result.ok) loadSpoon(false);
      }
      return;
    }
    const travel = Math.abs(hand.motion.stirTravel);
    const stirred = stirStep(hand.motion, tip, inside && !glass.stirred && Object.keys(glass.ingredients).length > 0);
    const now = Math.abs(hand.motion.stirTravel);
    // um "tim" da colher no vidro a cada quarto de volta
    if (stirred || Math.floor(now / (Math.PI / 2)) > Math.floor(travel / (Math.PI / 2)))
      o.onGesture?.('stir', stirred ? 1 : now / STIR_NEEDED, true, items.get('glass')!.obj);
    else if (now > 0) o.onGesture?.('stir', now / STIR_NEEDED, false, items.get('glass')!.obj);
    if (stirred) act({ type: 'stir' });
  }
  // Chacoalhar: cada troca brusca de direção da mão é uma batida do conteúdo
  const rattleVel = new Map<Hand, THREE.Vector3>();
  const rattlePos = new Map<Hand, THREE.Vector3>();
  const rattleAt = new Map<Hand, number>();
  /** Vibração no controle da mão (o Quest ignora se não houver motor). */
  function buzz(hand: Hand, intensity: number, ms: number) {
    const actuator = hand.source?.gamepad?.hapticActuators?.[0] as unknown as { pulse?: (v: number, ms: number) => void } | undefined;
    try {
      actuator?.pulse?.(intensity, ms);
    } catch {
      /* sem vibração */
    }
  }
  function rattle(hand: Hand, item: Item, dt: number) {
    if (!(dt > 0) || dt > 120) return;
    const p = item.obj.getWorldPosition(new THREE.Vector3());
    const last = rattlePos.get(hand);
    rattlePos.set(hand, p);
    if (!last) return;
    const v = p.clone().sub(last).multiplyScalar(1000 / dt);
    const prev = rattleVel.get(hand);
    rattleVel.set(hand, v);
    if (!prev) return;
    const now = performance.now();
    if (prev.dot(v) < 0 && prev.length() > 0.45 && now - (rattleAt.get(hand) ?? 0) > 70) {
      const since = now - (rattleAt.get(hand) ?? 0);
      rattleAt.set(hand, now);
      o.onRattle?.(item, Math.min(1, prev.length() / 2.2));
      if (item.id === 'shaker') shakeBeat(hand, item, since);
    }
  }
  // Felipe (11/12/2026): "Só faça com que, pegando e jogando, mexendo pra cima, pra baixo, ou mexendo
  // em qualquer direção, ou seja, quando faz o barulho de mexer, essas três vezes já contam como
  // batida e mostra isso claramente". Cada barulho do gelo é uma batida, em qualquer direção e
  // posição; na terceira está batido. Parar mais de 3 s recomeça a contagem.
  const SHAKES_NEEDED = 3;
  const shakeCount = new Map<Hand, number>();
  function shakeBeat(hand: Hand, item: Item, since: number) {
    const sh = session.state.shaker;
    if (!Object.keys(sh.ingredients).length || sh.shaken) return shakeCount.delete(hand);
    const n = (since > 3000 ? 0 : shakeCount.get(hand) ?? 0) + 1;
    shakeCount.set(hand, n);
    // a tampa encaixa sozinha na primeira batida
    if (!session.state.shaker.closed) act({ type: 'toggleLid' });
    if (n < SHAKES_NEEDED) {
      buzz(hand, 0.5, 40);
      o.onGesture?.('shake', n / SHAKES_NEEDED, true, item.obj);
      return;
    }
    shakeCount.delete(hand);
    buzz(hand, 1, 220);
    o.onGesture?.('shake', 1, true, item.obj);
    act({ type: 'shake' });
  }
  function updateHand(hand: Hand, dt: number) {
    const item = hand.held;
    if (!item) return;
    if (item.id === 'shaker' || item.id === 'glass') rattle(hand, item, dt);
    if (item.id === 'spoon' || item.id === 'pestle') return updateUtensil(hand);
    const kind = kindOf(item.id);
    const isShaker = item.id === 'shaker';
    // copo com bebida: inclinado sobre a coqueteleira, despeja tudo nela (copo → coqueteleira)
    const isGlass = item.id === 'glass' && Object.keys(session.state.glass.ingredients).length > 0;
    if (kind === 'liquid' || isShaker || isGlass) {
      const { glass, shaker } = session.state;
      const mouth = isShaker ? 0.112 : isGlass ? glassShape(glass.type).rim : item.mouth ?? 0.135;
      // A coqueteleira despeja mesmo fechada: a tampa sai sozinha na hora de despejar (Felipe,
      // 11/12/2026: "no livro, diz para fechar a coqueteira, mas eu não descobri como fecha").
      const ready = !isShaker || (Object.keys(shaker.ingredients).length > 0 && Object.keys(glass.ingredients).length === 0);
      const target = ready ? closeTarget(hand, isShaker ? ['glass'] : isGlass ? ['shaker'] : ['glass', 'shaker'], mouth, 0.135) : null;
      axis.set(0, 1, 0).applyQuaternion(item.obj.quaternion);
      if (pourStep(hand.motion, target?.id || null, axis.y, dt)) {
        if (isShaker && session.state.shaker.closed) act({ type: 'toggleLid' });
        act(isShaker ? { type: 'transfer' } : isGlass ? { type: 'pourIntoShaker' } : { type: 'add', ingredient: item.id, target: target!.id });
      }
      if (target && axis.y <= 0.1 && !hand.motion.poured) {
        point.set(0, mouth, 0);
        item.obj.localToWorld(point);
        root.worldToLocal(point);
        dest.set(0, target.id === 'glass' ? glassShape(glass.type).rim : 0.112, 0);
        target.obj.localToWorld(dest);
        root.worldToLocal(dest);
        delta.subVectors(dest, point);
        flow.position.copy(point).addScaledVector(delta, 0.5);
        flow.scale.y = delta.length();
        if (flow.scale.y > 0.001) {
          flow.quaternion.setFromUnitVectors(axis.set(0, 1, 0), delta.normalize());
          flow.visible = true;
        }
        o.onPour?.(target.obj);
      }
    }
  }

  // ---- Mouse e teclado ----
  function capture(event: PointerEvent) {
    const r = canvas.getBoundingClientRect();
    if (!r.width || !r.height) return;
    pointer.set(((event.clientX - r.left) / r.width) * 2 - 1, (-(event.clientY - r.top) / r.height) * 2 + 1);
    activeCanvas = true;
  }
  canvas.addEventListener(
    'pointermove',
    (e) => {
      capture(e);
      if (down && Math.hypot(down.x - e.clientX, down.y - e.clientY) > 6) down.dragged = true;
    },
    listeners,
  );
  canvas.addEventListener('pointerleave', () => (activeCanvas = false), listeners);
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button !== 0) return;
      capture(e);
      down = { x: e.clientX, y: e.clientY, dragged: false };
    },
    listeners,
  );
  canvas.addEventListener(
    'pointerup',
    (e) => {
      if (e.button !== 0 || !down || immersed()) return;
      const dragged = down.dragged || Math.hypot(down.x - e.clientX, down.y - e.clientY) > 6;
      down = null;
      capture(e);
      if (dragged) return;
      const target = underMouse();
      if (desktop.held) operate(desktop, target, true);
      else operate(desktop, target);
    },
    listeners,
  );
  canvas.addEventListener('pointercancel', () => (down = null), listeners);
  window.addEventListener(
    'keydown',
    (e) => {
      const tag = (e.target as HTMLElement)?.tagName ?? '';
      if (immersed() || !['KeyE', 'KeyQ'].includes(e.code) || e.repeat || !activeCanvas || /INPUT|TEXTAREA|SELECT/.test(tag))
        return;
      e.preventDefault();
      if (e.code === 'KeyQ') {
        if (desktop.held && live()) {
          desktop.el.getWorldQuaternion(quaternion);
          axis.set(0, 0.16, -1).applyQuaternion(quaternion).multiplyScalar(3.6);
          throwItem(desktop, axis, delta.set(-3, 0, 0).applyQuaternion(quaternion));
        }
      } else operate(desktop, underMouse());
    },
    listeners,
  );

  // ---- Mãos no Quest ----
  for (const side of ['left', 'right'] as const) {
    const el = group(scene);
    el.name = 'hand-' + side;
    const palm = sphere(el, [0, 0, 0], 0.04, '#bf9970');
    palm.scale.set(0.88, 0.58, 1.2);
    const thumb = sphere(el, [side === 'left' ? 0.031 : -0.031, 0, -0.015], 0.017, '#bf9970');
    thumb.scale.z = 1.4;
    const aim = group(scene);
    const line = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(0, 0, -0.025), new THREE.Vector3(0, 0, -1.2)]),
      new THREE.LineBasicMaterial({ color: '#efce92', transparent: true, opacity: 0.65 }),
    );
    aim.add(line);
    // Felipe (11/12/2026): "remover a linha das maos, parece que ta pra pegar de longe mas so da pra
    // pegar com a mao". O raio continua (placas e páginas longe), mas a linha só aparece apontando
    // para Altura, Pausar e as respostas da conversa (showLine, 14/12/2026).
    line.visible = false;
    el.visible = aim.visible = false;
    const hand: Hand = {
      side, el, aim, source: null, held: null, motion: newMotion(), previous: vec(),
      velocity: vec(), spin: vec(), lastPos: vec(), lastRot: new THREE.Quaternion(), cursor: cursors[hands.length], line,
    };
    hands.push(hand);
    allHolders.push(hand);
  }
  let xrSession: XRSession | null = null;
  let xrEvents: AbortController | undefined;
  /** Mão perdida no Black Russian do Colecionador: some e não age mais (drinks corporais). */
  let lostHand: XRHandedness | null = null;
  // A introdução bloqueia os botões; as mãos continuam seguindo os controles.
  let watching = false;
  function input(event: XRInputSourceEvent) {
    if (watching) return;
    const hand = hands.find((h) => h.side === event.inputSource.handedness);
    if (!hand?.el.visible) return;
    const grip = event.type.startsWith('squeeze');
    setButton(hand, grip ? 'grip' : 'select', event.type.endsWith('start'));
  }
  function setButton(hand: Hand, button: 'grip' | 'select', pressed: boolean) {
    if (watching || hand.side === lostHand) return;
    const key = button === 'grip' ? 'gripPressed' : 'selectPressed';
    if (Boolean(hand[key]) === pressed) return;
    hand[key] = pressed;
    // Rastreamento de mãos (sem controle): a pinça continua com as regras próprias dela.
    if (hand.source?.hand) {
      if (button === 'grip') useHand(hand, pressed ? 'squeezestart' : 'squeezeend');
      else if (pressed) useHand(hand, 'selectstart');
      return;
    }
    // Felipe (11/12/2026): "entenda que e para ambos os triggers ele e o grip funcionem exatamente
    // igual, enquanto segura segura sem nenhum toggle". Gatilho e grip são o mesmo botão: apertar
    // qualquer um pega (ou usa o que não se pega: página, placa, gaveta); o objeto fica na mão
    // enquanto algum dos dois estiver apertado e cai quando os dois forem soltos. Apertar o outro
    // com algo na mão não faz nada.
    if (pressed) {
      if (!hand.held) grabOrUse(hand);
    } else if (!hand.gripPressed && !hand.selectPressed && hand.held) drop(hand);
  }
  function grabOrUse(hand: Hand) {
    const target = front(hand);
    if (!target) return;
    if (target.id === 'drawer' || PAGES.has(target.id)) return void activate(target.id);
    const holdable =
      target.held ||
      (target.grabAs && !heldAnywhere(target.grabAs)) ||
      target.id.startsWith('bin-') ||
      target.id.startsWith('choose-') ||
      target.id.startsWith('event-');
    if (holdable) pick(hand, target);
    else operate(hand, target);
    // pegou e já soltou os dois botões antes de a pega terminar (ex.: o copo escolhido na estante)
    if (hand.held && !hand.gripPressed && !hand.selectPressed) drop(hand);
  }
  /** Algum holder (mão do VR ou mouse) segura o item `id`? */
  const PAGES = new Set(['previous-page', 'next-page']);
  function heldAnywhere(id: string) {
    return holders().some((h) => h.held?.id === id);
  }
  function useHand(hand: Hand, type: string) {
    if (type === 'squeezeend') return drop(hand);
    const target = front(hand);
    if (!target && !hand.held && tooFar(hand)) return;
    if (type === 'squeezestart') {
      if (!hand.held && target?.id === 'drawer') activate(target.id);
      else if (!hand.held) pick(hand, target);
    } else if (hand.source?.hand) {
      // Pinça para pegar; depois pinça num alvo para usar ou no vazio para soltar.
      if (!hand.held && (target?.held || target?.id.startsWith('bin-') || target?.id.startsWith('choose-'))) pick(hand, target);
      else if (hand.held && (!target || hand.held.id === 'lid' || hand.held.stow || kindOf(hand.held.id) === 'solid')) drop(hand);
      else operate(hand, target);
    } else if (!hand.held && (target?.held || (target?.grabAs && !PAGES.has(target.id) && !heldAnywhere(target.grabAs)) || target?.id.startsWith('bin-') || target?.id.startsWith('choose-'))) {
      // Felipe (11/12/2026): "para pegar o livro, eu quero que seja no mesmo trigger [...] As pessoas
      // só vão usar o trigger de cima." E depois: "ao tocar pra mudar de pagina muda de pagina, so
      // segura se tocar embaixo ali no lugar de segurar". O gatilho na alça pega o livro; nas páginas,
      // vira a página (com o livro no atril ou na outra mão).
      pick(hand, target);
      hand.triggerItem = hand.held;
    } else operate(hand, target);
  }
  function setSession(next: XRSession | null) {
    if (next === xrSession) return;
    xrEvents?.abort();
    xrSession = next;
    for (const hand of hands) {
      resetItem(hand);
      hand.source = null;
      hand.el.visible = hand.aim.visible = false;
    }
    if (!next) return;
    xrEvents = new AbortController();
    for (const type of ['squeezestart', 'squeezeend', 'selectstart', 'selectend'] as const)
      next.addEventListener(type, input as EventListener, { signal: xrEvents.signal });
  }
  function poseObject(obj: THREE.Object3D, pose: XRPose) {
    const { position, orientation } = pose.transform;
    obj.position.set(position.x, position.y, position.z);
    obj.quaternion.set(orientation.x, orientation.y, orientation.z, orientation.w);
    obj.updateMatrixWorld(true);
  }
  function trackHands(dt: number, frame: XRFrame | undefined) {
    setSession(gl.xr.getSession());
    if (!xrSession) return;
    const reference = gl.xr.getReferenceSpace();
    if (!frame || !reference) return;
    const primary = Array.from(xrSession.inputSources);
    const tracked = (xrSession as XRSession & { trackedSources?: XRInputSourceArray }).trackedSources;
    const sources = new Set<XRInputSource>([...primary, ...(tracked ? Array.from(tracked) : [])]);
    for (const hand of hands) {
      let source: XRInputSource | null = null,
        pose: XRPose | undefined,
        rayPose: XRPose | undefined;
      let best = -1;
      for (const candidate of sources) {
        if (candidate.handedness !== hand.side) continue;
        const wrist = candidate.hand?.get('wrist');
        const rayP = candidate.targetRaySpace && frame.getPose(candidate.targetRaySpace, reference);
        const grip = candidate.gripSpace && frame.getPose(candidate.gripSpace, reference);
        const joint = wrist && frame.getJointPose?.(wrist, reference);
        const trackedPose = grip || joint || rayP;
        if (!trackedPose) continue;
        const pressed = candidate.gamepad?.buttons?.some((b) => b.pressed || b.value > 0.65);
        const score =
          (candidate === hand.source && hand.held ? 8 : 0) +
          (pressed ? 4 : 0) +
          (primary.includes(candidate) ? 2 : 0) +
          (candidate === hand.source ? 1 : 0);
        if (score <= best) continue;
        best = score;
        source = candidate;
        pose = trackedPose;
        rayPose = rayP || trackedPose;
      }
      if (!source && hand.source && sources.has(hand.source)) source = hand.source;
      if (source !== hand.source) {
        if (!(hand.source && sources.has(hand.source)) && !source) resetItem(hand);
        hand.source = source;
        hand.sampled = false;
        hand.rawGrip = hand.rawSelect = undefined;
        if (!hand.held) hand.gripPressed = hand.selectPressed = false;
      }
      hand.el.visible = hand.aim.visible = Boolean(pose) && hand.side !== lostHand;
      hand.posed = Boolean(pose);
      if (hand.side === lostHand) {
        if (hand.held) resetItem(hand);
        // a mão some, mas o braço continua: a pose segue para o coto (src/scene/body.ts)
        if (pose) poseObject(hand.el, pose);
        continue;
      }
      if (!pose) {
        hand.sampled = false;
        hand.velocity.set(0, 0, 0);
        hand.spin.set(0, 0, 0);
        if (hand.held) hand.motion = newMotion();
        continue;
      }
      poseObject(hand.el, pose);
      poseObject(hand.aim, rayPose!);
      if (hand.held) {
        follow(hand);
        sampleRelease(hand, dt);
      }
    }
    // Compara as bordas dos botões independentemente dos eventos nativos: uma amostra
    // parada nunca solta um grip vindo de evento, e um início duplicado dispara uma vez.
    for (const hand of hands) {
      if (!hand.el.visible || !hand.source) continue;
      const source = hand.source;
      const buttons = source.gamepad?.buttons;
      const read = (button: GamepadButton | undefined, isDown?: boolean) =>
        button ? button.pressed || button.value > (isDown ? 0.35 : 0.65) : undefined;
      const grip = read(buttons?.[1], hand.gripPressed);
      let select = read(buttons?.[0], hand.selectPressed);
      if (source.hand) {
        const tip = (name: XRHandJoint) => {
          const joint = source.hand!.get(name);
          return joint && frame.getJointPose?.(joint, reference)?.transform.position;
        };
        const index = tip('index-finger-tip'),
          thumb = tip('thumb-tip');
        if (index && thumb)
          select =
            Boolean(select) ||
            Math.hypot(index.x - thumb.x, index.y - thumb.y, index.z - thumb.z) < (hand.selectPressed ? 0.032 : 0.022);
      }
      if (grip !== undefined && grip !== Boolean(hand.rawGrip)) setButton(hand, 'grip', grip);
      if (select !== undefined && select !== Boolean(hand.rawSelect)) setButton(hand, 'select', select);
      hand.rawGrip = grip;
      hand.rawSelect = select;
    }
  }
  function resetInput() {
    releaseAll();
    activeCanvas = false;
    down = null;
  }
  window.addEventListener('blur', resetInput, listeners);

  // Item do jogo que sai do alcance (arremessado por cima do balcão, caído no chão, longe
  // nas laterais) volta para o lugar dele: o turno nunca fica impossível (Felipe, 27/11/2026).
  // Os bichos dos eventos (thrownSpecial) ficam de fora: jogá-los longe é descartá-los.
  const REACHABLE = { xMin: -1.45, xMax: 1.45, zMin: -1.2, zMax: 1.1, yMin: 0.35 };
  function returnStrays() {
    for (const item of [...physics.bodies.keys()]) {
      if (item.thrownSpecial || isSpecial(item.id) || !item.home) continue;
      const p = item.obj.position;
      const out = p.y < REACHABLE.yMin || p.x < REACHABLE.xMin || p.x > REACHABLE.xMax || p.z < REACHABLE.zMin || p.z > REACHABLE.zMax;
      if (!out) continue;
      physics.remove(item);
      item.obj.position.copy(item.home);
      if (item.homeQuaternion) item.obj.quaternion.copy(item.homeQuaternion);
      else item.obj.quaternion.identity();
      if (portions.has(item.id)) item.obj.visible = portionAtRest.get(item.id)!;
      item.stow?.();
      if (item.id === 'glass') {
        feedback('O copo não se joga fora: ele voltou para a bancada. Para trocar, lave-o na pia.');
        o.onDirtyGlass?.();
      } else feedback((item.name || 'O objeto') + ' voltou para o lugar.');
      o.onSound?.('place', item);
    }
  }
  function frame(time: number, dt: number, xrFrame?: XRFrame) {
    const immersive = immersed();
    if (immersive !== wasImmersed) {
      wasImmersed = immersive;
      resetInput();
    }
    desktop.el = o.camera();
    flow.visible = false;
    if (watching) {
      // Felipe (11/12/2026): "a mao nao ta aparecendo e os bracos nao estao respondendo as
      // movimentacoes do controle". Na introdução as mãos seguem o controle (e o braço junto), mas
      // sem laser, sem cursor e sem pegar nada do bar: os botões continuam bloqueados (setButton).
      if (immersive) {
        trackHands(dt, xrFrame);
        for (const hand of hands) hand.aim.visible = hand.cursor.visible = false;
      }
      return;
    }
    if (!session.state.paused) o.tickEnvironment(dt);
    if (live()) {
      physics.step(dt);
      returnStrays();
    }
    if (immersive) {
      trackHands(dt, xrFrame);
      const refresh = time - lastHover > 70;
      for (const hand of hands) {
        if (refresh) mark(hand.el.visible ? front(hand) : null, hand.cursor, hand);
        if (hand.el.visible && live()) updateHand(hand, dt);
      }
      if (refresh) lastHover = time;
    } else {
      setSession(null);
      if (desktop.held) follow(desktop);
      if (time - lastHover > 80) {
        mark(underMouse(), cursors[1]);
        lastHover = time;
      }
    }
    o.updateVesselPanels(allHolders);
    glowMat.opacity = 0.3 + 0.14 * Math.sin(time * 0.006);
    // Felipe (11/12/2026): "quando o jogador pega o copo vazio, o cliente ja bota a mao para pegar.
    // faca ele colocar a mao somente quando o copo ja estiver alguma coisa dentro". O cliente estende
    // a mão só com o copo na mão do jogador e alguma coisa dentro.
    const glassHeld = holders().some((h) => h.held?.id === 'glass');
    items.get('receiving-hand')!.obj.visible = glassHeld && Object.keys(session.state.glass.ingredients).length > 0;
  }

  return {
    frame,
    /** Introdução: esconde as mãos até devolver os controles. */
    setWatching(on: boolean) {
      if (on === watching) return;
      watching = on;
      for (const hand of hands) {
        resetItem(hand);
        hand.el.visible = hand.aim.visible = hand.cursor.visible = false;
      }
      for (const cursor of cursors) cursor.visible = false;
      for (const hand of hands) glow(hand, null);
    },
    /** O que está brilhando ao alcance de cada mão (ensaios). */
    debugGlow: () => [...glowing.entries()].map(([h, it]) => ({ side: (h as Hand).side, id: it.id })),
    /** Estado das mãos para diagnóstico nos ensaios. */
    debugHands: () =>
      hands.map((h) => ({ side: h.side, visible: h.el.visible, held: h.held?.id ?? null, speed: h.velocity.length(), motion: { ...h.motion }, pos: h.el.position.toArray(), line: Boolean(h.line?.visible) })),
    releaseAll,
    restoreThrown,
    /** Tira os copos largados (próximo cliente ou turno novo). */
    clearLeftovers() {
      for (const copy of leftovers.splice(0)) copy.removeFromParent();
    },
    /** Mão do VR que existe e está rastreada agora (para o corpo e os gestos corporais). */
    handObject(side: 'left' | 'right') {
      const hand = hands.find((h) => h.side === side);
      return hand && hand.el.visible && side !== lostHand ? hand.el : undefined;
    },
    /** Pose do controle de cada lado, mesmo da mão perdida (para os braços e o coto). */
    trackedHand(side: 'left' | 'right') {
      const hand = hands.find((h) => h.side === side);
      return hand?.posed && xrSession ? hand.el : undefined;
    },
    /** O que cada mão do VR segura (id do item). */
    heldBy(side: 'left' | 'right') {
      return hands.find((h) => h.side === side)?.held?.id ?? null;
    },
    /** A mão perdida some e para de agir; null devolve as duas (reinício). */
    setLostHand(side: 'left' | 'right' | null) {
      if (side === lostHand) return;
      lostHand = side;
      const hand = hands.find((h) => h.side === side);
      if (hand) {
        resetItem(hand);
        hand.el.visible = hand.aim.visible = hand.cursor.visible = false;
        hand.gripPressed = hand.selectPressed = false;
      }
    },
    /**
     * Troca o que a mão segura por outro item (a seringa vazia volta à gaveta e a mão fica com
     * a seringa de sangue). `special` marca o item como ingrediente especial coletado.
     */
    /** Pega `id` (ex.: 'event-eye') na mão `side` como se o jogador o tivesse pegado. Mão ocupada: nada. */
    pickInto(side: 'left' | 'right', id: string) {
      const hand = hands.find((h) => h.side === side);
      const item = items.get(id);
      if (!hand || !item || hand.held || side === lostHand) return false;
      pick(hand, item);
      return Boolean(hand.held);
    },
    holdInHand(side: 'left' | 'right', id: string, special = false) {
      const hand = hands.find((h) => h.side === side);
      const item = items.get(id);
      if (!hand || !item) return;
      const previous = hand.held;
      if (previous) {
        physics.remove(previous);
        previous.obj.position.copy(previous.home);
        previous.obj.quaternion.copy(previous.homeQuaternion ?? quaternion.identity());
        previous.stow?.();
        hand.held = null;
      }
      physics.remove(item);
      item.obj.visible = true;
      hand.held = item;
      hand.trackedSpecial = special;
      hand.triggerItem = null;
      hand.motion = newMotion();
      hand.sampled = false;
      follow(hand);
      o.onSound?.('pick', item);
    },
    /** Troca as mãos de bloco pela mão de porcelana (estilo Máscara): dedos para a frente,
     *  palma voltada para dentro, punho da manga para trás. A esquerda é o espelho da direita. */
    dressHands(model: THREE.Object3D | null) {
      if (!model) return;
      for (const hand of hands) {
        for (const child of [...hand.el.children]) hand.el.remove(child);
        const copy = model.clone();
        const left = hand.side === 'left';
        copy.scale.set(left ? -1 : 1, 1, 1);
        // O modelo é uma mão direita (palma para cima, dedos em +Z, polegar em -X); a esquerda é
        // o espelho. No controle: dedos para a frente, palma virada para dentro e polegar para
        // cima, como quem segura o controle. (Antes o giro era ao contrário: palma para fora e
        // polegar para baixo, o que fazia cada mão parecer a do outro lado.)
        copy.rotation.set(0, Math.PI, left ? Math.PI / 2 : -Math.PI / 2, 'YXZ');
        copy.traverse((o) => (o.raycast = () => {}));
        hand.el.add(copy);
      }
    },
    /** Novo cliente: o copo volta à bancada (fica invisível até ser pego na estante). */
    moveDrawer: physics.moveDrawer,
    clearGlass() {
      const glass = items.get('glass')!;
      physics.remove(glass);
      glass.obj.position.copy(glass.home);
      glass.obj.quaternion.identity();
    },
    releaseLid() {
      physics.remove(items.get('lid')!);
      const holder = holders().find((hand) => hand.held?.id === 'lid');
      if (holder) resetItem(holder);
    },
    releaseUnavailable(collected: string | null) {
      for (const item of [...physics.bodies.keys()]) {
        if (item.thrownSpecial && item.id !== collected) {
          physics.remove(item);
          item.obj.visible = false;
        }
      }
      for (const holder of holders()) {
        if (holder.trackedSpecial && holder.held?.id !== collected) resetItem(holder);
      }
    },
    destroy() {
      resetInput();
      events.abort();
      setSession(null);
      for (const hand of hands) {
        hand.el.removeFromParent();
        hand.aim.removeFromParent();
      }
    },
  };
}
