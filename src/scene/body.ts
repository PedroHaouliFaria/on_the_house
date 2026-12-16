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
    const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.1, 12), new THREE.MeshStandardMaterial({ color: '#e6f0ec', roughness: 0.1, transparent: true, opacity: 0.3, depthWrite: false }));
    barrel.rotation.x = Math.PI / 2;
    // Felipe (11/12/2026): "nao ta muito claro quando a seringa ta com sangue dentro". Sangue vivo,
    // que brilha um pouco por dentro do vidro, e o êmbolo puxado para trás.
    const fill = new THREE.Mesh(
      new THREE.CylinderGeometry(0.0145, 0.0145, 0.085, 12),
      new THREE.MeshStandardMaterial({ color: '#b3101c', emissive: '#6a0008', emissiveIntensity: 0.9, roughness: 0.25 }),
    );
    fill.rotation.x = Math.PI / 2;
    fill.position.z = 0.004;
    const needle = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 0.04, 6), mat('#c8cfcc', 0.3));
    needle.rotation.x = Math.PI / 2;
    needle.position.z = -0.07;
    const plunger = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.036, 0.008), mat('#9aa5a0', 0.4));
    plunger.position.z = 0.075;
    const rod = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.008, 0.03), mat('#9aa5a0', 0.4));
    rod.position.z = 0.058;
    // gota na ponta da agulha
    const drop = new THREE.Mesh(new THREE.SphereGeometry(0.004, 8, 6), fill.material);
    drop.position.z = -0.091;
    g.add(fill, barrel, needle, plunger, rod, drop);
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

/** Comprimentos dos segmentos do braço (iguais aos do modelo, art/blender/build_corpo.py). */
const UPPER = 0.29;
const FORE = 0.26;
/** Punho em relação ao controle: a mão de porcelana tem o punho 5,5 cm atrás da pegada (1 cm de encaixe). */
const WRIST = new THREE.Vector3(0, 0, 0.045);
/** Grossura dos braços em relação ao modelo. Com o braço v2 (tubos lisos, art/blender/build_corpo.py
 *  --v2) a grossura vem do modelo; o afinamento por escala deformava a junta (Felipe, 11/12/2026:
 *  "o braco ta extremamente ruim [...] ta com bolas"). */
const ARM_THIN = { upper: 1, fore: 1 };
/** Pescoço em relação aos olhos: y para baixo, z para trás (eixos da cabeça). */
const NECK = new THREE.Vector3(0, 0.1, 0.1);
/** Ombro em relação à cabeça (eixos do tronco; +Z para trás). */
const SHOULDER = new THREE.Vector3(0.165, -0.235, 0.075);

/**
 * Corpo do bartender no VR (Felipe, 11/12/2026: "faz com que dê pra ver a nossa mão, o nosso
 * corpo"). Tronco sob a cabeça, que acompanha o giro do olhar com atraso, e braços de dois
 * segmentos (ombro, cotovelo, punho) resolvidos a cada quadro a partir dos controles. Sem a mão,
 * o antebraço termina num coto. `frame` devolve o lado tirado quando o utensílio fica tempo
 * suficiente no marcador ('center' para o coração).
 */
export function playerBody(scene: THREE.Scene) {
  const root = group(scene);
  root.name = 'corpo-do-bartender';
  root.visible = false;
  const torso = group(root);
  // blocos provisórios (trocados pelo modelo do Blender em dress)
  const torsoBlocks = [
    paint(box(torso, [0, -0.39, 0.065], [0.34, 0.43, 0.19], '#000'), VEST),
    paint(box(torso, [0, -0.67, 0.075], [0.31, 0.18, 0.18], '#000'), SHIRT),
  ];
  const stain = paint(sphere(torso, [0.045, -0.36, -0.035], 0.085, '#000'), BLOOD);
  stain.scale.set(1, 1.25, 0.13);
  const opening = paint(box(torso, [0, -0.34, -0.032], [0.033, 0.11, 0.012], '#000'), WOUND);
  // aberto (sem o coração), o corte vira um buraco largo por onde o coração aparece
  opening.scale.set(3.3, 1.25, 1);
  const segment = (length: number, radius: number, material: THREE.Material) => {
    const g = group(root);
    paint(box(g, [0, -length / 2, 0], [radius * 2, length, radius * 2], '#000'), material);
    return g;
  };
  const arms = SIDES.map(() => ({ upper: segment(UPPER, 0.045, SHIRT), fore: segment(FORE, 0.032, FLESH), stump: group(root) }));
  for (const arm of arms) {
    paint(sphere(arm.stump, [0, -0.004, 0], 0.026, '#000'), WOUND).scale.set(1, 0.4, 0.85);
    arm.stump.visible = false;
  }
  // Pingo de sangue que cai do coto de tempos em tempos (some ao chegar no balcão).
  const drop = paint(sphere(root, [0, 0, 0], 0.0045, '#000'), BLOOD);
  drop.scale.set(1, 1.6, 1);
  drop.visible = false;
  let dropT = 0,
    dropY = 0,
    dropSpeed = 0;
  const marks = SIDES.map(() => {
    const m = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 8), MARK);
    m.renderOrder = 20;
    root.add(m);
    return m;
  });
  const markOn = SIDES.map(() => false);
  const quiet = () => root.traverse((c) => (c.raycast = () => {}));
  quiet();
  const tip = new THREE.Vector3(),
    near = new THREE.Vector3(),
    sample = new THREE.Vector3(),
    start = new THREE.Vector3(),
    end = new THREE.Vector3(),
    elbow = new THREE.Vector3(),
    dir = new THREE.Vector3(),
    pole = new THREE.Vector3(),
    delta = new THREE.Vector3(),
    ear = new THREE.Vector3();
  const down = new THREE.Vector3(0, -1, 0);
  const eyeCenter = new THREE.Vector3();
  const neck = new THREE.Vector3();
  const armLine = new THREE.Line3();
  const chest = new THREE.Box3(new THREE.Vector3(-0.17, -0.605, -0.03), new THREE.Vector3(0.17, -0.175, 0.16));
  const waist = new THREE.Box3(new THREE.Vector3(-0.155, -0.76, -0.015), new THREE.Vector3(0.155, -0.58, 0.165));
  const yaw = new THREE.Euler(0, 0, 0, 'YXZ');
  const orientation = new THREE.Quaternion();
  const inverse = new THREE.Quaternion();
  const face = new THREE.Vector3();
  let bodyYaw: number | null = null;
  let last = '',
    dwell = 0;
  const clear = () => {
    last = '';
    dwell = 0;
  };
  // Felipe (16/12/2026): "ao cortar o coracao ele deve continuar dentor do corpo e pegar o coraca
  // de dentro nao na frente". Antes o corte e o coração ficavam 26 cm à frente do peito. Agora a
  // faca corta no próprio peito (rente à abertura) e o coração fica dentro, atrás da ferida: a mão
  // entra no peito para tirá-lo.
  function chestPosition(out: THREE.Vector3) {
    return torso.localToWorld(out.set(0, -0.34, -0.07));
  }
  /** Onde o coração fica depois do corte: dentro do peito, aparecendo pela abertura. */
  function heartPosition(out: THREE.Vector3) {
    return torso.localToWorld(out.set(0, -0.33, -0.022));
  }
  /** Troca os blocos pelo modelo do Blender (public/models/props/corpo_bartender_v2.glb). */
  function dress(get: (name: string) => THREE.Object3D | null) {
    const swap = (parent: THREE.Object3D, name: string, old: THREE.Object3D[]) => {
      const model = get(name);
      if (!model) return;
      for (const o of old) o.removeFromParent();
      parent.add(model);
    };
    swap(torso, 'corpo_tronco', torsoBlocks);
    for (const arm of arms) {
      swap(arm.upper, 'corpo_braco', [...arm.upper.children]);
      swap(arm.fore, 'corpo_antebraco', [...arm.fore.children]);
      swap(arm.stump, 'corpo_coto', [...arm.stump.children]);
    }
    quiet();
  }
  /** Aponta um segmento (modelado ao longo de -Y) de `from` até `to`. */
  function aim(obj: THREE.Object3D, from: THREE.Vector3, to: THREE.Vector3, length: number) {
    obj.position.copy(from);
    delta.subVectors(to, from);
    const d = delta.length();
    // Braços mais finos (Felipe, 11/12/2026: "olha pra baixo da o corpo inteiro nao da pra ver nada
    // direito"): na grossura do modelo, o braço de cima passava colado ao rosto e tapava o balcão.
    const thin = length === UPPER ? ARM_THIN.upper : ARM_THIN.fore;
    obj.scale.set(thin, Math.max(0.001, d / length), thin);
    if (d > 1e-6) obj.quaternion.setFromUnitVectors(down, delta.divideScalar(d));
  }
  /** IK de dois ossos: cotovelo para baixo, para fora e um pouco para trás. */
  function solveArm(i: number, wrist: THREE.Vector3) {
    const sign = i === 0 ? -1 : 1;
    torso.localToWorld(start.set(sign * SHOULDER.x, SHOULDER.y, SHOULDER.z));
    dir.subVectors(wrist, start);
    const d = Math.max(1e-4, dir.length());
    dir.divideScalar(d);
    const reach = UPPER + FORE;
    if (d >= reach * 0.999) {
      elbow.copy(start).addScaledVector(dir, (d * UPPER) / reach); // braço esticado (estica um pouco se precisar)
    } else {
      const a = (UPPER * UPPER - FORE * FORE + d * d) / (2 * d);
      const h = Math.sqrt(Math.max(0, UPPER * UPPER - a * a));
      pole.set(sign * 0.55, -1, 0.45).applyQuaternion(torso.quaternion);
      pole.addScaledVector(dir, -pole.dot(dir));
      if (pole.lengthSq() < 1e-8) pole.set(sign, 0, 0);
      pole.normalize();
      elbow.copy(start).addScaledVector(dir, a).addScaledVector(pole, h);
    }
    aim(arms[i].upper, start, elbow, UPPER);
    aim(arms[i].fore, elbow, wrist, FORE);
  }

  interface Frame {
    head: THREE.Object3D;
    hands: Partial<Record<Side, THREE.Object3D>>;
    /** parte pedida e ainda não tirada ('' = nenhuma) */
    part: string;
    /** pose de cada controle, mesmo do lado da mão perdida (para os braços) */
    tracked: Partial<Record<Side, THREE.Object3D>>;
    /** lado da mão perdida */
    lost?: Side;
    /** mão que segura o utensílio certo */
    toolHand?: Side;
    dt: number;
    stained: boolean;
    chestOpen: boolean;
  }
  function frame({ head, hands, tracked, lost, part, toolHand, dt, stained, chestOpen }: Frame): Side | 'center' | undefined {
    root.visible = true;
    // No VR a câmera é um par de olhos: o centro da cabeça fica entre os dois.
    const eyes = (head as THREE.ArrayCamera).isArrayCamera ? (head as THREE.ArrayCamera).cameras : [];
    if (eyes.length === 2) {
      eyes[0].getWorldPosition(eyeCenter);
      eyes[1].getWorldPosition(sample);
      eyeCenter.add(sample).multiplyScalar(0.5);
    } else head.getWorldPosition(eyeCenter);
    head.getWorldQuaternion(orientation);
    yaw.setFromQuaternion(orientation, 'YXZ');
    // Felipe (11/12/2026): "olha pra baixo da o corpo inteiro nao da pra ver nada direito". O tronco
    // pendurava nos olhos: ao baixar a cabeça ele vinha junto para a frente e tapava o balcão. Agora
    // ele pende do pescoço (10 cm abaixo e 10 cm atrás dos olhos, girando com a cabeça) e fica
    // 10 cm mais para trás: olhando para baixo se vê o peito e a barriga, e o balcão continua à vista.
    neck.set(0, -NECK.y, NECK.z).applyQuaternion(orientation).add(eyeCenter);
    torso.position.set(0, NECK.y, 0).add(neck);
    // O tronco segue o olhar com atraso e no máximo 35° de diferença (o pescoço gira primeiro).
    if (bodyYaw === null) bodyYaw = yaw.y;
    let diff = Math.atan2(Math.sin(yaw.y - bodyYaw), Math.cos(yaw.y - bodyYaw));
    const limit = 0.6;
    if (Math.abs(diff) > limit) {
      bodyYaw += diff - Math.sign(diff) * limit;
      diff = Math.sign(diff) * limit;
    }
    bodyYaw += diff * (1 - Math.exp(-dt * 1.8));
    torso.rotation.y = bodyYaw;
    torso.updateMatrixWorld(true);
    stain.visible = stained;
    opening.visible = chestOpen;
    if (drop.visible) {
      dropSpeed += 9.8 * dt;
      drop.position.y -= dropSpeed * dt;
      if (drop.position.y < 1.09 || dropY - drop.position.y > 0.9 || !lost) drop.visible = false;
    }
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
      const pose = tracked[side];
      arm.upper.visible = arm.fore.visible = Boolean(pose);
      arm.stump.visible = Boolean(pose) && lost === side;
      if (pose) {
        pose.localToWorld(end.copy(WRIST));
        solveArm(i, end);
        if (lost === side) {
          arm.stump.position.copy(end);
          arm.stump.quaternion.copy(arm.fore.quaternion);
          dropT += dt;
          if (!drop.visible && dropT > 1.3) {
            arm.stump.localToWorld(drop.position.set(0, -0.012, 0));
            dropY = drop.position.y;
            dropSpeed = 0;
            drop.visible = true;
            dropT = 0;
          }
        }
      }
      if (hand && part === 'blood' && point) {
        hand.localToWorld(end.copy(WRIST));
        armLine.set(arm.fore.position, end).closestPointToPoint(point, true, near);
        const d = point.distanceTo(near);
        if (d < distance) {
          closest = side;
          distance = d;
        }
      }
      const mark = marks[i];
      markOn[i] =
        Boolean(part) && part !== 'ear' && part !== 'blood' && (part !== 'hand' || (Boolean(hand) && side !== toolHand));
      if (part === 'heart') markOn[i] = i === 0;
      // Felipe (11/12/2026): "nao ficou legal o jeito que apareceram os olhos na camera essas bolas
      // brancas, eles nao devem aparecer". Olho e dentes: o ponto de encostar existe, mas não se vê.
      // Felipe (16/12/2026): "remover as bolas de onde cortar no corporais": nenhum marcador aparece;
      // o ponto de encostar continua valendo (no peito, na mão, no rosto).
      mark.visible = false;
      if (!markOn[i]) return;
      if (part === 'heart') chestPosition(mark.position);
      else if (part === 'hand' && hand) hand.getWorldPosition(mark.position);
      else {
        const x = part === 'eye' ? 0.13 : 0.08;
        const y = part === 'teeth' ? -0.16 : -0.015;
        mark.position.set(sign * x, y, -0.32).applyQuaternion(orientation).add(eyeCenter);
      }
      const d = point?.distanceTo(mark.position) ?? Infinity;
      if (d < distance) {
        closest = part === 'heart' ? 'center' : side;
        distance = d;
      }
    });
    if (part === 'ear' && grip) {
      // Posição da mão em relação à cabeça: girar o pulso ou inclinar a cabeça não muda o lado.
      grip.getWorldPosition(ear).sub(eyeCenter).applyAxisAngle(up, -yaw.y);
      const lateral = Math.abs(ear.x);
      if (lateral >= 0.18 && lateral <= 0.47 && ear.y >= -0.23 && ear.y <= 0.14 && ear.z >= -0.24 && ear.z <= 0.22)
        closest = ear.x < 0 ? 'left' : 'right';
    }
    // Felipe (11/12/2026): "ta bugando tirar o olho, a gente coloca com a pinca e nao ta dando pra
    // tirar ele". O ponto de encostar ficava 32 cm à frente do rosto e 13 cm para o lado (a bola
    // branca mostrava onde); escondida a bola, ninguém o achava. Agora vale levar a ponta da pinça
    // até o próprio olho (e o alicate até a boca): uma zona logo à frente do rosto, e o lado é o
    // lado da cabeça onde a ponta está.
    if ((part === 'eye' || part === 'teeth') && point) {
      face.copy(point).sub(eyeCenter).applyQuaternion(inverse.copy(orientation).invert());
      const eye = part === 'eye';
      const inZone = eye
        ? Math.abs(face.x) <= 0.12 && face.y >= -0.07 && face.y <= 0.08 && face.z >= -0.26 && face.z <= 0.02
        : Math.abs(face.x) <= 0.1 && face.y >= -0.2 && face.y < -0.03 && face.z >= -0.26 && face.z <= 0.02;
      closest = inZone && Math.abs(face.x) > 0.004 ? (face.x < 0 ? 'left' : 'right') : undefined;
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
      out.set(-0.3, -0.04, 0).applyAxisAngle(up, yaw.y).add(eyeCenter);
      return 'grip';
    }
    if (part === 'eye' || part === 'teeth') {
      // diante do olho esquerdo / da boca, 14 cm à frente (dentro da zona de extrair)
      out.set(-0.04, part === 'eye' ? 0 : -0.1, -0.14).applyQuaternion(orientation).add(eyeCenter);
      return 'tip';
    }
    out.copy(markOn[0] ? marks[0].position : marks[1].position);
    return 'tip';
  }
  return {
    root,
    frame,
    dress,
    /** Ensaios: ombro, cotovelo e punho de cada braço (mundo) e se o coto aparece. */
    report: () =>
      arms.map((a) => ({
        shoulder: a.upper.position.toArray().map((v) => +v.toFixed(3)),
        elbow: a.fore.position.toArray().map((v) => +v.toFixed(3)),
        wrist: a.fore.localToWorld(new THREE.Vector3(0, -FORE, 0)).toArray().map((v) => +v.toFixed(3)),
        visible: a.upper.visible,
        stump: a.stump.visible,
      })),
    clear,
    chestPosition,
    heartPosition,
    target,
    hide() {
      root.visible = false;
      bodyYaw = null;
      clear();
    },
  };
}
