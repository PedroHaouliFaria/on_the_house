// O corpo do bartender no VR e as partes que saem dele (drinks corporais).
// Porta do corpoVR do protótipo do João Guilherme (src/corporais/corpo.ts, 10/12/2026):
// o tronco e os braços são aproximados pelas três poses que o Quest dá (cabeça e duas mãos),
// e marcadores mostram onde encostar o utensílio. Segurar o utensílio no lugar por um
// instante (0,22 s; 0,10 s na orelha) tira a parte daquele lado.
//
// Sem modelo no Blender ainda: tronco, braços, seringa e partes são blocos com cores do
// Âmbar Noturno (mesma regra dos utensílios que ainda não têm modelo).
import * as THREE from 'three';
import { box, group, sphere } from './blockout';

export type Side = 'left' | 'right';
const SIDES: Side[] = ['left', 'right'];
const up = new THREE.Vector3(0, 1, 0);

const mat = (color: string, roughness = 0.7) => new THREE.MeshStandardMaterial({ color, roughness });
const SHIRT = mat('#c9b99a');
const VEST = mat('#2b1c14', 0.55);
const FLESH = mat('#b77a6c', 0.6);
const WOUND = mat('#5e1f28', 0.5);
const BLOOD = mat('#842c32', 0.35);
/** Marcador: latão aceso, como a mira das mãos. */
const MARK = new THREE.MeshBasicMaterial({ color: '#f1d59a', transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false });

function paint(obj: THREE.Object3D, material: THREE.Material) {
  obj.traverse((o) => {
    if ((o as THREE.Mesh).isMesh) (o as THREE.Mesh).material = material;
  });
  return obj;
}

/** Ponta do utensílio na mão: 9 cm à frente do controle (independe do modelo). */
export const TOOL_REACH = new THREE.Vector3(0, 0, -0.09);

/** Malha estilizada de cada parte (mão, copo, bancada). Nova a cada chamada. */
export function bodyPiece(part: string): THREE.Group {
  const g = new THREE.Group();
  g.name = 'parte-' + part;
  const ball = (r: number, color: string, at: [number, number, number] = [0, 0, 0], scale: [number, number, number] = [1, 1, 1]) => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), mat(color, 0.5));
    m.position.set(...at);
    m.scale.set(...scale);
    g.add(m);
    return m;
  };
  if (part === 'blood') {
    // Seringa cheia
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.1, 12), new THREE.MeshStandardMaterial({ color: '#d9e6e2', roughness: 0.15, transparent: true, opacity: 0.55, depthWrite: false }));
    barrel.rotation.x = Math.PI / 2;
    const fill = new THREE.Mesh(new THREE.CylinderGeometry(0.0135, 0.0135, 0.075, 12), BLOOD);
    fill.rotation.x = Math.PI / 2;
    fill.position.z = 0.008;
    const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 0.04, 6), mat('#c8cfcc', 0.3));
    needle.rotation.x = Math.PI / 2;
    needle.position.z = -0.07;
    const plunger = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.036, 0.008), mat('#9aa5a0', 0.4));
    plunger.position.z = 0.062;
    g.add(fill, barrel, needle, plunger);
  } else if (part === 'eye') {
    ball(0.03, '#e8e0d2');
    ball(0.013, '#3f5a4c', [0, 0, -0.026], [1, 1, 0.35]);
    ball(0.006, '#0c0a09', [0, 0, -0.031], [1, 1, 0.3]);
  } else if (part === 'ear') {
    ball(0.036, '#c6877a', [0, 0, 0], [0.62, 1.23, 0.32]);
    ball(0.014, '#9b5c52', [0.004, 0, -0.006], [0.8, 1.5, 0.5]);
  } else if (part === 'hand') {
    ball(0.046, '#b77a6c', [0, 0, 0], [1, 0.5, 1.25]);
    for (let i = 0; i < 4; i++) ball(0.012, '#b77a6c', [(i - 1.5) * 0.022, 0, -0.07], [1, 0.9, 2.4]);
    ball(0.012, '#b77a6c', [0.05, 0, -0.01], [1, 0.9, 2]).rotation.y = 0.7;
    ball(0.03, '#5e1f28', [0, 0, 0.055], [1.1, 0.55, 0.3]);
  } else if (part === 'teeth') {
    for (let i = 0; i < 5; i++) {
      const t = new THREE.Mesh(new THREE.BoxGeometry(0.011, 0.016, 0.009), mat('#e7dcbd', 0.35));
      t.position.set((i - 2) * 0.014, 0, (i % 2) * 0.006);
      t.rotation.y = (i - 2) * 0.2;
      g.add(t);
    }
    ball(0.008, '#8c3a3a', [0, -0.01, 0], [4, 0.6, 1.4]);
  } else if (part === 'heart') {
    for (const x of [-0.022, 0.022]) ball(0.032, '#a93848', [x, 0.014, 0]);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.046, 0.071, 20), mat('#a93848', 0.5));
    tip.rotation.z = Math.PI;
    tip.position.y = -0.019;
    g.add(tip);
  }
  return g;
}

/** Seringa vazia (utensílio da gaveta), apontando para +X como os outros utensílios. */
export function syringeModel(parent: THREE.Object3D) {
  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.1, 12), new THREE.MeshStandardMaterial({ color: '#d9e6e2', roughness: 0.15, transparent: true, opacity: 0.55, depthWrite: false }));
  barrel.rotation.z = Math.PI / 2;
  parent.add(barrel);
  box(parent, [-0.064, 0, 0], [0.04, 0.009, 0.009], '#9aa5a0');
  box(parent, [-0.087, 0, 0], [0.008, 0.034, 0.034], '#9aa5a0');
  const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 0.04, 6), mat('#c8cfcc', 0.3));
  needle.rotation.z = Math.PI / 2;
  needle.position.x = 0.07;
  parent.add(needle);
}

/**
 * Corpo do bartender no VR. `frame` devolve o lado tirado quando o utensílio fica tempo
 * suficiente no marcador ('center' para o coração).
 */
export function playerBody(scene: THREE.Scene) {
  const root = group(scene);
  root.name = 'corpo-do-bartender';
  root.visible = false;
  const torso = group(root);
  paint(box(torso, [0, -0.39, 0.065], [0.34, 0.43, 0.19], '#000'), VEST);
  paint(box(torso, [0, -0.67, 0.075], [0.31, 0.18, 0.18], '#000'), SHIRT);
  const stain = paint(sphere(torso, [0.045, -0.36, -0.035], 0.085, '#000'), BLOOD);
  stain.scale.set(1, 1.25, 0.13);
  const opening = paint(box(torso, [0, -0.34, -0.032], [0.033, 0.11, 0.012], '#000'), WOUND);
  const arms = SIDES.map(() => paint(box(root, [0, 0, 0], [0.071, 1, 0.076], '#000'), SHIRT));
  const marks = SIDES.map(() => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 8), MARK);
    m.renderOrder = 20;
    root.add(m);
    return m;
  });
  for (const o of [root]) o.traverse((c) => (c.raycast = () => {}));
  const tip = new THREE.Vector3(),
    near = new THREE.Vector3(),
    sample = new THREE.Vector3(),
    start = new THREE.Vector3(),
    end = new THREE.Vector3(),
    delta = new THREE.Vector3(),
    ear = new THREE.Vector3();
  const armLine = new THREE.Line3();
  const chest = new THREE.Box3(new THREE.Vector3(-0.17, -0.605, -0.03), new THREE.Vector3(0.17, -0.175, 0.16));
  const waist = new THREE.Box3(new THREE.Vector3(-0.155, -0.76, -0.015), new THREE.Vector3(0.155, -0.58, 0.165));
  const yaw = new THREE.Euler(0, 0, 0, 'YXZ');
  const orientation = new THREE.Quaternion();
  let last = '',
    dwell = 0;
  const clear = () => {
    last = '';
    dwell = 0;
  };
  function chestPosition(out: THREE.Vector3) {
    return torso.localToWorld(out.set(0, -0.34, -0.26));
  }

  interface Frame {
    head: THREE.Object3D;
    hands: Partial<Record<Side, THREE.Object3D>>;
    /** parte pedida e ainda não tirada ('' = nenhuma) */
    part: string;
    /** mão que segura o utensílio certo */
    toolHand?: Side;
    dt: number;
    stained: boolean;
    chestOpen: boolean;
  }
  function frame({ head, hands, part, toolHand, dt, stained, chestOpen }: Frame): Side | 'center' | undefined {
    root.visible = true;
    head.getWorldPosition(torso.position);
    head.getWorldQuaternion(orientation);
    yaw.setFromQuaternion(orientation, 'YXZ');
    torso.rotation.y = yaw.y;
    torso.updateMatrixWorld(true);
    stain.visible = stained;
    opening.visible = chestOpen;
    const grip = toolHand && hands[toolHand];
    const point = grip ? grip.localToWorld(tip.copy(TOOL_REACH)) : undefined;
    let closest: Side | 'center' | undefined;
    let distance = part === 'blood' ? 0.08 : 0.09;
    if (part === 'blood' && point) {
      torso.worldToLocal(sample.copy(point));
      const d = Math.min(chest.distanceToPoint(sample), waist.distanceToPoint(sample));
      if (d < distance) {
        closest = sample.x < 0 ? 'left' : 'right';
        distance = d;
      }
    }
    SIDES.forEach((side, i) => {
      const sign = i === 0 ? -1 : 1;
      const hand = hands[side];
      const arm = arms[i];
      arm.visible = Boolean(hand);
      if (hand) {
        torso.localToWorld(start.set(sign * 0.16, -0.23, 0.035));
        hand.getWorldPosition(end);
        delta.subVectors(end, start);
        if (part === 'blood' && point) {
          armLine.set(start, end).closestPointToPoint(point, true, near);
          const d = point.distanceTo(near);
          if (d < distance) {
            closest = side;
            distance = d;
          }
        }
        arm.position.copy(start).lerp(end, 0.5);
        arm.scale.y = Math.max(0.001, delta.length());
        if (delta.lengthSq() > 1e-6) arm.quaternion.setFromUnitVectors(up, delta.normalize());
      }
      const mark = marks[i];
      mark.visible =
        Boolean(part) && part !== 'ear' && part !== 'blood' && (part !== 'hand' || (Boolean(hand) && side !== toolHand));
      if (part === 'heart') mark.visible = i === 0;
      if (!mark.visible) return;
      if (part === 'heart') chestPosition(mark.position);
      else if (part === 'hand' && hand) hand.getWorldPosition(mark.position);
      else {
        const x = part === 'eye' ? 0.13 : 0.08;
        const y = part === 'teeth' ? -0.16 : -0.015;
        mark.position.set(sign * x, y, -0.32).applyQuaternion(orientation).add(torso.position);
      }
      const d = point?.distanceTo(mark.position) ?? Infinity;
      if (d < distance) {
        closest = part === 'heart' ? 'center' : side;
        distance = d;
      }
    });
    if (part === 'ear' && grip) {
      // Posição da mão em relação à cabeça: girar o pulso ou inclinar a cabeça não muda o lado.
      grip.getWorldPosition(ear).sub(torso.position).applyAxisAngle(up, -yaw.y);
      const lateral = Math.abs(ear.x);
      if (lateral >= 0.18 && lateral <= 0.47 && ear.y >= -0.23 && ear.y <= 0.14 && ear.z >= -0.24 && ear.z <= 0.22)
        closest = ear.x < 0 ? 'left' : 'right';
    }
    if (!closest || !toolHand) {
      clear();
      return undefined;
    }
    const key = part + toolHand + closest;
    if (key !== last) {
      last = key;
      dwell = 0;
    }
    dwell += dt;
    if (dwell >= (part === 'ear' ? 0.1 : 0.22)) {
      clear();
      return closest;
    }
    return undefined;
  }
  /** Onde encostar para tirar `part` (mundo): a ponta do utensílio ('tip') ou a mão ('grip', na orelha). */
  function target(part: string, out: THREE.Vector3): 'tip' | 'grip' {
    if (part === 'blood') {
      torso.localToWorld(out.set(-0.08, -0.4, -0.05));
      return 'tip';
    }
    if (part === 'heart') {
      chestPosition(out);
      return 'tip';
    }
    if (part === 'ear') {
      out.set(-0.3, -0.04, 0).applyAxisAngle(up, yaw.y).add(torso.position);
      return 'grip';
    }
    out.copy(marks[0].visible ? marks[0].position : marks[1].position);
    return 'tip';
  }
  return {
    root,
    frame,
    clear,
    chestPosition,
    target,
    hide() {
      root.visible = false;
      clear();
    },
  };
}
