// O que a cena faz durante as conversas com escolhas (Felipe, 14/12/2026). As regras (quem fala,
// as respostas, quando acaba) ficam em src/domain/conversation.js; aqui ficam o tempo e os efeitos.
//
// cue 'flicker' (Bloody Mary, recusar o sangue): todas as luzes do bar falham, inclusive a do
//   balcão. Um surto forte de ~1,5 s e depois um tremor nervoso até o bartender ceder; o salão
//   se cala enquanto dura. Ceder: as luzes se estabilizam.
//
// cue 'owner' (Cego, recusar e tentar ir embora): o bartender pisca e, ao abrir os olhos, o
//   Proprietário está no balcão, na frente dele. Um instante depois, corte seco: o piano e as
//   conversas param, as luzes do salão inteiro começam a piscar, todos (mesas, quem já foi
//   servido, o pianista) viram ao mesmo tempo para encarar o bartender com o rosto quebrado
//   (o mesmo do terceiro erro, face-mood.ts) e um grave contínuo toma o salão. A resposta só
//   aparece depois de alguns segundos de olhar. Aceitar: nova piscada, o Proprietário some,
//   as luzes param, os rostos voltam, cada um volta para a sua posição, o grave cessa e o piano
//   e as conversas voltam.
//
// Sem locomoção (regra 1): o jogador não é virado nem movido; a piscada troca o que ele vê.
import * as THREE from 'three';
import { loadModels } from '../lab/assets';
import type { Pianist } from '../audio/piano';
import { createDread } from '../audio/dread';
import type { faceMoods } from './face-mood';

export interface TalkView {
  id: string;
  speaker: 'customer' | 'barman' | 'owner';
  cue: 'flicker' | 'owner' | null;
  wait: number;
  choices: string[];
}

interface TalkSceneOptions {
  root: THREE.Object3D;
  listener: THREE.AudioListener;
  pianist: Pianist;
  murmurs: { setLevel(level: number): void };
  setPower: (k: number) => void;
  faces: ReturnType<typeof faceMoods>;
  blink: () => Promise<void>;
  /** volta a luz e o volume do salão do ato atual */
  restoreRoom: () => void;
  /** devolve ao cliente do balcão o rosto do nível de irritação atual */
  restoreMood: () => void;
  /** posição da cabeça do jogador (mundo) */
  head: (out: THREE.Vector3) => THREE.Vector3;
  /** cliente no balcão agora (já está de frente) */
  current: () => THREE.Object3D | null;
}

/** Onde o Proprietário aparece: no balcão, ao lado do cliente (à esquerda de quem olha). */
const OWNER_AT = new THREE.Vector3(-0.58, 0, -1.42);

const shortest = (from: number, to: number) => {
  let d = (to - from) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return from + d;
};

export function talkScene(o: TalkSceneOptions) {
  const dread = createDread(o.listener);
  let key = '';
  let cue: TalkView['cue'] = null;
  let elapsed = 0;
  let wait = 0;
  // ---- luz que falha ----
  let power = 1;
  let nextFlip = 0;
  let strobeUntil = 0;
  // ---- cena do contrato ----
  let owner: THREE.Object3D | null = null;
  let ownerLoading: Promise<void> | null = null;
  let stage = 0; // 0 nada, 1 piscada, 2 Proprietário à vista, 3 corte (todos encaram)
  const turns = new Map<THREE.Object3D, { from: number; to: number; base: number; t: number; back: boolean }>();
  const broken: THREE.Object3D[] = [];
  const head = new THREE.Vector3();
  const p = new THREE.Vector3();

  function loadOwner() {
    ownerLoading ??= loadModels(['mascara_proprietario'])
      .then(([model]) => {
        owner = model;
        owner.name = 'proprietario_contrato';
        owner.visible = false;
        owner.userData.dynamic = true;
        o.root.add(owner);
      })
      .catch(() => {
        ownerLoading = null;
      });
    return ownerLoading;
  }

  /** Todos os que estão no salão e à vista (mesas, servidos sentados, pianista, o do balcão). */
  function salon() {
    const people: THREE.Object3D[] = [];
    o.root.traverse((obj) => {
      if (!obj.userData.person || obj === owner) return;
      for (let a: THREE.Object3D | null = obj; a; a = a.parent) if (!a.visible) return;
      people.push(obj);
    });
    return people;
  }

  function stare() {
    o.head(head);
    const here = o.current();
    for (const person of salon()) {
      o.faces.set(person, 3);
      broken.push(person);
      if (person === here) continue; // o do balcão já olha para o bartender
      const parent = person.parent!;
      parent.worldToLocal(p.copy(head));
      // modelos Máscara olham para -Z: o giro que aponta -Z para a cabeça do jogador
      const to = Math.atan2(-(p.x - person.position.x), -(p.z - person.position.z));
      const base = turns.get(person)?.base ?? person.rotation.y;
      turns.set(person, { from: person.rotation.y, to: shortest(person.rotation.y, to), base, t: 0, back: false });
    }
  }

  function release() {
    for (const person of broken) o.faces.set(person, 0);
    broken.length = 0;
    o.restoreMood();
    for (const [person, turn] of turns) {
      turns.set(person, { from: person.rotation.y, to: shortest(person.rotation.y, turn.base), base: turn.base, t: 0, back: true });
    }
  }

  function placeOwner() {
    if (!owner) return;
    owner.position.copy(OWNER_AT);
    o.head(head);
    o.root.worldToLocal(head);
    owner.rotation.set(0, Math.atan2(-(head.x - OWNER_AT.x), -(head.z - OWNER_AT.z)), 0);
    owner.visible = true;
  }

  function begin(next: TalkView['cue']) {
    cue = next;
    if (cue === 'flicker') {
      strobeUntil = 1.5;
      o.murmurs.setLevel(0);
    }
    if (cue === 'owner') {
      stage = 1;
      void loadOwner();
      void o.blink().then(() => {
        if (cue !== 'owner') return;
        placeOwner();
        stage = 2;
      });
    }
  }

  function end(previous: TalkView['cue']) {
    if (previous === 'flicker') {
      power = 1;
      o.setPower(1);
      o.restoreRoom();
    }
    if (previous === 'owner') {
      const wasCut = stage === 3;
      stage = 0;
      void o.blink().then(() => {
        if (owner) owner.visible = false;
        power = 1;
        o.setPower(1);
        if (wasCut) release();
        dread.set(false);
        o.pianist.silence(false);
        o.restoreRoom();
      });
    }
    cue = null;
  }

  /** Falha de energia: valores 0..1 trocados em intervalos irregulares. */
  function flicker(dt: number, violent: boolean) {
    nextFlip -= dt;
    if (nextFlip > 0) return;
    if (violent) {
      power = power > 0.5 ? Math.random() * 0.12 : 0.55 + Math.random() * 0.6;
      nextFlip = 0.04 + Math.random() * 0.13;
    } else {
      // tremor nervoso: quase sempre aceso e meio fraco, com quedas curtas
      const drop = Math.random() < 0.22;
      power = drop ? Math.random() * 0.15 : 0.55 + Math.random() * 0.3;
      nextFlip = drop ? 0.05 + Math.random() * 0.1 : 0.15 + Math.random() * 0.6;
    }
  }

  return {
    /** Baixa o Proprietário antes (o Cego está chegando). */
    prefetch: loadOwner,
    /**
     * Cada quadro. `talk`: o nó da conversa (ou null). Devolve se as respostas já podem aparecer.
     */
    update(dt: number, orderIndex: number, talk: TalkView | null) {
      const nextKey = talk ? orderIndex + ':' + talk.id : '';
      if (nextKey !== key) {
        key = nextKey;
        if (cue) end(cue);
        elapsed = 0;
        wait = talk?.wait ?? 0;
        if (talk?.cue) begin(talk.cue);
      }
      elapsed += dt;
      if (cue === 'flicker') {
        flicker(dt, elapsed < strobeUntil);
        o.setPower(power);
      } else if (cue === 'owner') {
        if (stage === 2 && elapsed > 1.6) {
          // o corte: ninguém fala, o piano para, as luzes do salão inteiro falham, todos encaram
          stage = 3;
          o.pianist.silence(true);
          o.murmurs.setLevel(0);
          dread.set(true);
          stare();
        }
        if (stage === 3) {
          flicker(dt, false);
          o.setPower(power);
        }
      }
      for (const [person, turn] of turns) {
        // virar ao mesmo tempo e rápido; voltar devagar
        turn.t = Math.min(1, turn.t + dt / (turn.back ? 1.4 : 0.35));
        const k = turn.back ? turn.t * turn.t * (3 - 2 * turn.t) : 1 - Math.pow(1 - turn.t, 3);
        person.rotation.y = turn.from + (turn.to - turn.from) * k;
        if (turn.back && turn.t >= 1) {
          person.rotation.y = turn.base;
          turns.delete(person);
        }
      }
      return !talk || (elapsed >= wait && (cue !== 'owner' || stage === 3));
    },
    /** Ensaios: estado da cena. */
    debug: () => ({ elapsed: Math.round(elapsed * 10) / 10, wait, cue, stage, power, staring: broken.length, owner: Boolean(owner?.visible), dread: dread.on }),
  };
}
