// Chegada e saída dos clientes (pedido do Felipe, 27/11/2026: "nao tem animacao do cliente
// andando ate o balcao, ele se teleporta e desaparece, melhore MUITO essa interacao").
//
// - Quem espera à mesa (Turista, Aposentado, Universitário) levanta, anda até o balcão e
//   senta na banqueta; depois de servido volta para a mesa com o drink na mão e senta.
// - Os outros entram pela porta dos fundos: a porta abre, o sininho toca, a pessoa atravessa
//   o salão entre as mesas e para no balcão. Servida, sai pela mesma porta com o drink.
// - A fala do pedido só aparece quando o cliente chega ao balcão.
import * as THREE from 'three';
import type { Foley } from '../audio/foley';
import { CUSTOMER_MODELS } from './art-bar';
import type { CustomerCast } from './dress';
import { createWalkers, type Point } from './walkers';

/** Caminho da porta dos fundos até o balcão, pelo corredor à esquerda das mesas (espaço da estação). */
const FROM_DOOR: Point[] = [
  [-2.3, -10.35],
  [-2.32, -9.2],
  [-3.0, -7.6],
  [-3.05, -4.9],
  [-2.5, -3.05],
  [-1.0, -2.1],
];
/** Corredor entre as duas mesas da frente. */
const AISLE_X = -0.85;

interface FlowOptions {
  stage: THREE.Object3D;
  person: THREE.Object3D;
  cast: CustomerCast;
  tablePeople: THREE.Object3D[];
  foley: Foley;
  door: { hold: number };
  doorAnchor: THREE.Object3D;
  /** cópia do copo servido (com o drink) para o cliente levar */
  drink: () => THREE.Object3D | null;
  /** lugares do salão (bar.seats): quem entra pela porta, servido, senta e fica */
  seats?: { anchor: THREE.Object3D; out: THREE.Object3D; booth: boolean }[];
  /** o cliente deu as costas para ir embora ou para a mesa (o piano reage ao Detetive) */
  onTurnAway?: (index: number) => void;
}

export function customerFlow(o: FlowOptions) {
  const walkers = createWalkers(o.stage);
  const counter = (): Point => [o.person.position.x, o.person.position.z];
  const p = new THREE.Vector3();
  let present = -1; // quem está (ou está vindo) no balcão
  let requested = -1;
  let requestVersion = 0;
  let arrived = -1; // quem já chegou e está no balcão
  const away = new Set<THREE.Object3D>(); // quem está indo embora
  const settles: { body: THREE.Object3D; from: number; to: number; t: number; done?: () => void }[] = [];

  function stagePoint(obj: THREE.Object3D): Point {
    obj.getWorldPosition(p);
    o.stage.worldToLocal(p);
    return [p.x, p.z];
  }

  /** Do lugar à mesa até o balcão: sai da cadeira para fora da mesa e usa o corredor. */
  function tablePath(index: number): Point[] {
    const figure = o.tablePeople[CUSTOMER_MODELS[index].table!];
    const seat = stagePoint(figure);
    const center = figure.parent ? stagePoint(figure.parent) : seat;
    const dx = seat[0] - center[0];
    const dz = seat[1] - center[1];
    const len = Math.hypot(dx, dz) || 1;
    const out: Point = [seat[0] + (dx / len) * 0.4, seat[1] + (dz / len) * 0.4];
    const c = counter();
    return [seat, out, [AISLE_X, out[1]], [AISLE_X, -2.55], [-0.35, -1.95], c];
  }

  function doorPath(): Point[] {
    return [...FROM_DOOR, counter()];
  }

  function step(where: THREE.Object3D) {
    o.foley.play('step', where, 0.55);
  }

  // Felipe (11/12/2026): "pare de abrir a porta quando ninguem vai entrar/sair, ela so deve abrir
  // quando alguem efetivamente for passar por ela e somente quando ele estiver perto". Quem anda pela
  // porta fica nesta lista; a porta só abre (e o sino toca) com alguém a menos de DOOR_NEAR dela.
  const DOOR_NEAR = 1.8;
  const doorUsers = new Set<THREE.Object3D>();
  const doorAt = new THREE.Vector3();
  const userAt = new THREE.Vector3();
  let doorWasOpen = false;
  function updateDoor() {
    o.doorAnchor.getWorldPosition(doorAt);
    let near = false;
    for (const body of doorUsers) {
      body.getWorldPosition(userAt);
      if (body.visible !== false && Math.hypot(userAt.x - doorAt.x, userAt.z - doorAt.z) < DOOR_NEAR) near = true;
    }
    if (near) o.door.hold = Math.max(o.door.hold, 0.6);
    if (near && !doorWasOpen) bell();
    doorWasOpen = near;
  }

  function bell() {
    o.foley.play('bell', o.doorAnchor, 0.8);
  }

  // ---- Quem foi servido senta a uma mesa e fica (Felipe, 11/12/2026: "Ele deve sentar na mesa e,
  // de lá, ficar [...] depois todos que entrarem sentam nas mesas").
  const seatOf = new Map<number, number>(); // cliente → lugar
  const seatedHere: THREE.Object3D[] = []; // quem já está sentado (e o copo na mesa)
  /** Lugares livres, do mais perto do balcão para o mais longe (o jogador vê o salão encher). */
  function freeSeat(): number {
    const seats = o.seats ?? [];
    const busy = new Set(seatOf.values());
    const people = o.tablePeople.map(stagePoint);
    let best = -1;
    let bestD = Infinity;
    seats.forEach((st, i) => {
      if (busy.has(i)) return;
      const at = stagePoint(st.anchor);
      if (people.some((q) => Math.hypot(q[0] - at[0], q[1] - at[1]) < 0.2)) return;
      const d = Math.hypot(at[0], at[1] + 1.5);
      if (d < bestD) (bestD = d), (best = i);
    });
    return best;
  }
  /** Do balcão ao lugar: pelo corredor da esquerda e pelos vãos entre as fileiras de mesas. */
  function seatPath(i: number): Point[] {
    const st = o.seats![i];
    const seat = stagePoint(st.anchor);
    const out = stagePoint(st.out);
    const c = counter();
    if (st.booth) return [c, [-1.0, -2.1], [-2.5, -3.05], [-3.05, out[1]], out, seat];
    const gaps = [-2.9, -5.5, -8.3];
    const gap = gaps.reduce((a, b) => (Math.abs(b - out[1]) < Math.abs(a - out[1]) ? b : a));
    if (gap === -2.9) return [c, [-0.35, -1.95], [out[0], gap], out, seat];
    return [c, [-1.0, -2.1], [-2.5, -3.05], [-3.05, gap], [out[0], gap], out, seat];
  }
  /** Para onde a pessoa sentada olha (a mesa), como ângulo do andador. */
  function seatYaw(anchor: THREE.Object3D) {
    const q = anchor.getWorldQuaternion(new THREE.Quaternion());
    const d = new THREE.Vector3(0, 0, -1).applyQuaternion(q);
    const s = o.stage.getWorldQuaternion(new THREE.Quaternion()).invert();
    d.applyQuaternion(s);
    return Math.atan2(d.x, d.z);
  }

  function hideAll() {
    for (const m of seatedHere) m.removeFromParent();
    seatedHere.length = 0;
    seatOf.clear();
    doorUsers.clear();
    walkers.clear();
    for (const m of [...o.cast.models, ...o.cast.standing]) {
      if (!m) continue;
      m.visible = false;
      if (m.parent !== o.person) o.person.add(m);
      m.position.set(0, m.userData.baseY ?? 0, CUSTOMER_MODELS[o.cast.models.indexOf(m)]?.seated ? -0.12 : 0);
    }
    for (const t of o.tablePeople) t.visible = true;
    for (const c of o.stage.children.filter((c) => c.name === 'andando')) c.removeFromParent();
    away.clear();
    settles.length = 0;
    requested = present = arrived = -1;
    requestVersion++;
  }

  /** Corpo que anda: a versão em pé de quem senta; o próprio modelo de quem fica em pé. */
  function walker(index: number) {
    return o.cast.standing[index] ?? o.cast.models[index];
  }

  function arrive(index: number, delay: number) {
    const def = CUSTOMER_MODELS[index];
    const body = walker(index);
    const seated = o.cast.models[index];
    present = -1;
    arrived = -1;
    if (!body || !seated) return;
    present = index;
    body.position.set(0, 0, 0);
    const fromTable = def.table !== undefined;
    const path = fromTable ? tablePath(index) : doorPath();
    walkers.walk(body, path, {
      delay,
      endYaw: 0,
      onStart: () => {
        if (fromTable) o.tablePeople[def.table!].visible = false;
        else doorUsers.add(body);
      },
      onStep: step,
      onDone: () => {
        const rig = body.parent!;
        if (present !== index) return; // reinício no meio do caminho
        if (def.seated) {
          // senta na banqueta: troca para o modelo sentado e assenta devagar
          body.visible = false;
          o.person.add(body);
          seated.visible = true;
          const to = seated.userData.baseY as number;
          settles.push({ body: seated, from: to + 0.16, to, t: 0 });
          seated.position.y = to + 0.16;
        } else {
          o.person.add(body);
          body.position.set(0, 0, 0);
        }
        rig.removeFromParent();
        arrived = index;
      },
    });
  }

  function leave(index: number, carry: boolean) {
    const def = CUSTOMER_MODELS[index];
    const body = walker(index);
    const seated = o.cast.models[index];
    if (!body || !seated) return;
    const fromTable = def.table !== undefined;
    // quem entrou pela porta vai sentar (se tiver lugar e a versão sentada); senão, sai pela porta
    const seatIndex = !fromTable && def.sit && o.seats?.length ? freeSeat() : -1;
    if (seatIndex >= 0) seatOf.set(index, seatIndex);
    if (seatIndex >= 0) void o.cast.loadSit(index);
    const path = seatIndex >= 0 ? seatPath(seatIndex) : (fromTable ? tablePath(index) : doorPath()).reverse();
    const start = () => {
      o.onTurnAway?.(index);
      if (seatIndex >= 0) return goSit(index, body, seated, path, seatIndex, carry);
      seated.visible = false;
      body.visible = true;
      away.add(body);
      const rig = walkers.walk(body, path, {
        endYaw: fromTable ? Math.atan2(path.at(-2)![0] - path.at(-1)![0], path.at(-2)![1] - path.at(-1)![1]) + Math.PI : Math.PI,
        onStart: () => {
          if (!fromTable) doorUsers.add(body);
        },
        onStep: step,
        onDone: () => {
          away.delete(body);
          body.visible = false;
          o.person.add(body);
          body.position.set(0, body.userData.baseY ?? 0, 0);
          for (const c of [...rig.children]) if (c !== body) c.removeFromParent();
          rig.removeFromParent();
          doorUsers.delete(body);
          if (fromTable) o.tablePeople[def.table!].visible = true;
        },
      });
      if (carry) {
        const glass = o.drink();
        if (glass) {
          glass.position.set(0.22, 1.0, 0.16);
          rig.add(glass);
        }
      }
    };
    if (def.seated && seated.visible) {
      // levanta da banqueta antes de andar
      const to = seated.userData.baseY as number;
      settles.push({ body: seated, from: to, to: to + 0.14, t: 0, done: start });
    } else start();
  }

  function goSit(index: number, body: THREE.Object3D, counterModel: THREE.Object3D, path: Point[], seatIndex: number, carry: boolean) {
    const st = o.seats![seatIndex];
    counterModel.visible = false;
    body.visible = true;
    away.add(body);
    let glass: THREE.Object3D | null = null;
    const rig = walkers.walk(body, path, {
      endYaw: seatYaw(st.anchor),
      onStep: step,
      onDone: () => {
        away.delete(body);
        body.visible = false;
        o.person.add(body);
        body.position.set(0, body.userData.baseY ?? 0, 0);
        rig.removeFromParent();
        void o.cast.loadSit(index).then((sitter) => {
          if (seatOf.get(index) !== seatIndex) return; // reinício no meio
          if (!sitter) return;
          st.anchor.add(sitter);
          sitter.position.set(0, 0.16, 0);
          sitter.rotation.set(0, 0, 0);
          sitter.visible = true;
          seatedHere.push(sitter);
          settles.push({ body: sitter, from: 0.16, to: 0, t: 0 });
          // o copo fica na mesa, à frente dele
          if (glass) {
            st.anchor.add(glass);
            glass.position.set(0.1, st.booth ? 0.767 : 0.772, st.booth ? -0.32 : -0.4);
            glass.rotation.set(0, 0, 0);
            seatedHere.push(glass);
          }
        });
      },
    });
    if (carry) {
      glass = o.drink();
      if (glass) {
        glass.position.set(0.22, 1.0, 0.16);
        rig.add(glass);
      }
    }
  }

  return {
    /**
     * Pedido atual mudou: quem estava vai embora (com o drink, se foi servido) e o próximo vem.
     * `served`: o cliente anterior saiu satisfeito.
     */
    show(index: number, playing: boolean, served: boolean) {
      if (!playing) {
        hideAll();
        return;
      }
      if (index === requested) return;
      requested = index;
      const version = ++requestVersion;
      const previous = present;
      if (previous >= 0) leave(previous, served);
      const delay = previous >= 0 ? 1.6 : 0.4;
      present = arrived = -1;
      if (o.cast.models[index]) {
        arrive(index, delay);
      } else {
        void o.cast.load(index).then(() => {
          if (version !== requestVersion) return;
          arrive(index, 0.4);
          void o.cast.load(index + 1).catch(() => {});
        }).catch((error) => {
          if (version === requestVersion) requested = -1;
          console.error('Falha ao carregar o cliente', error);
        });
      }
    },
    /** Ensaios: quem já sentou (cliente → lugar e posição no salão). */
    seated: () =>
      [...seatOf.entries()].map(([who, seat]) => ({ who, seat, at: stagePoint(o.seats![seat].anchor), shown: seatedHere.some((m) => m.parent === o.seats![seat].anchor && m.visible) })),
    /** O cliente do pedido já está no balcão (a fala aparece). */
    isHere: (index: number) => arrived === index,
    update(dt: number) {
      walkers.update(dt);
      updateDoor();
      for (const s of [...settles]) {
        s.t = Math.min(1, s.t + dt / 0.35);
        const k = s.t * s.t * (3 - 2 * s.t);
        s.body.position.y = s.from + (s.to - s.from) * k;
        if (s.t >= 1) {
          settles.splice(settles.indexOf(s), 1);
          s.body.position.y = s.done ? (s.body.userData.baseY as number) : s.to;
          s.done?.();
        }
      }
    },
    reset: hideAll,
  };
}
