// Livro de receitas preso ao atril por um cordão retrátil (Felipe, 11/12/2026):
// "trazer para perto dele o manual e que quando ele solte, o livro volte automaticamente
// para a estação dele, talvez por um cordão [...] mostra ele indo e voltando até a base dele".
// O jogador pega o livro pela alça de latão, lê de perto e solta: o carretel no atril recolhe
// o cordão e o livro volta deslizando, balança um pouco e assenta no lugar.
import * as THREE from 'three';
import type { FoleyName } from '../audio/foley';
import type { Vec3 } from './blockout';
import type { Item } from './types';

/** Atril na ponta do balcão à direita, de frente para o jogador, sem tapar o pote de açúcar. */
export const MANUAL_AT: Vec3 = [0.9, 1.085, -0.14];
export const MANUAL_TURN = '0 -76 0';
/** Pose do livro pousado, no atril. */
const REST_AT: Vec3 = [0, 0.25, 0];
const REST_TILT = -48;
/** Saída do cordão no carretel (no atril) e o olhal na alça do livro. */
const REEL_EXIT: Vec3 = [0, 0.12, 0.092];
const EYE: Vec3 = [0, -0.241, 0];
const SEGMENTS = 28;
const SIDES = 6;
const RADIUS = 0.0022;

export function tetheredBook(
  root: THREE.Object3D,
  manual: THREE.Object3D,
  item: Item,
  play: (name: FoleyName, gain: number) => void,
) {
  const book = item.obj;
  // pose de descanso em coordenadas da estação
  const rest = new THREE.Object3D();
  rest.position.set(...REST_AT);
  rest.rotation.x = THREE.MathUtils.degToRad(REST_TILT);
  manual.add(rest);
  root.updateMatrixWorld(true);
  const home = root.worldToLocal(rest.getWorldPosition(new THREE.Vector3()));
  const homeQuaternion = manual.quaternion.clone().multiply(rest.quaternion);
  manual.remove(rest);
  book.position.copy(home);
  book.quaternion.copy(homeQuaternion);
  item.home.copy(home);
  item.homeQuaternion = homeQuaternion.clone();
  // Na mão: segura pela alça, livro aberto de frente para o rosto, topo um pouco para trás.
  item.hold = {
    grip: new THREE.Vector3(0, -0.222, 0),
    turn: new THREE.Quaternion().setFromEuler(new THREE.Euler(-0.3, 0, 0)),
  };

  // Cordão: um tubo fino (malha única, reescrita só quando o livro se move).
  const anchor = root.worldToLocal(manual.localToWorld(new THREE.Vector3(...REEL_EXIT)));
  const ring = SIDES + 1;
  const positions = new Float32Array((SEGMENTS + 1) * ring * 3);
  const index: number[] = [];
  for (let i = 0; i < SEGMENTS; i++)
    for (let j = 0; j < SIDES; j++) {
      const a = i * ring + j,
        b = (i + 1) * ring + j;
      index.push(a, b, a + 1, b, b + 1, a + 1);
    }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3).setUsage(THREE.DynamicDrawUsage));
  geometry.setIndex(index);
  const cord = new THREE.Mesh(
    geometry,
    new THREE.MeshStandardMaterial({ color: '#3a2216', roughness: 0.7, metalness: 0.05 }),
  );
  cord.name = 'cordao-livro';
  cord.frustumCulled = false;
  root.add(cord);

  const eye = new THREE.Vector3(),
    mid = new THREE.Vector3(),
    at = new THREE.Vector3(),
    tangent = new THREE.Vector3(),
    side = new THREE.Vector3(),
    normal = new THREE.Vector3(),
    up = new THREE.Vector3(0, 1, 0),
    last = new THREE.Vector3(Infinity, 0, 0);
  function bezier(t: number, out: THREE.Vector3) {
    const u = 1 - t;
    return out
      .copy(anchor)
      .multiplyScalar(u * u)
      .addScaledVector(mid, 2 * u * t)
      .addScaledVector(eye, t * t);
  }
  function drawCord(force = false) {
    book.updateMatrixWorld(true);
    root.worldToLocal(book.localToWorld(eye.set(...EYE)));
    if (!force && eye.distanceToSquared(last) < 1e-8) return;
    last.copy(eye);
    const span = anchor.distanceTo(eye);
    // o carretel mantém o cordão quase esticado: só uma barriga leve
    mid.addVectors(anchor, eye).multiplyScalar(0.5);
    mid.y -= Math.min(0.06, 0.035 * span + 0.004);
    for (let i = 0; i <= SEGMENTS; i++) {
      const t = i / SEGMENTS;
      bezier(t, at);
      bezier(Math.min(1, t + 0.01), tangent);
      bezier(Math.max(0, t - 0.01), normal);
      tangent.sub(normal).normalize();
      side.crossVectors(tangent, up);
      if (side.lengthSq() < 1e-6) side.set(1, 0, 0);
      side.normalize();
      normal.crossVectors(side, tangent).normalize();
      for (let j = 0; j <= SIDES; j++) {
        const a = (j / SIDES) * Math.PI * 2;
        const k = (i * ring + j) * 3;
        positions[k] = at.x + (Math.cos(a) * side.x + Math.sin(a) * normal.x) * RADIUS;
        positions[k + 1] = at.y + (Math.cos(a) * side.y + Math.sin(a) * normal.y) * RADIUS;
        positions[k + 2] = at.z + (Math.cos(a) * side.z + Math.sin(a) * normal.z) * RADIUS;
      }
    }
    geometry.attributes.position.needsUpdate = true;
    geometry.computeVertexNormals();
    geometry.computeBoundingSphere();
  }

  // Volta pelo cordão: acelera puxado pelo carretel, freia perto do atril e balança ao assentar.
  let back: { from: THREE.Vector3; fromQ: THREE.Quaternion; t: number; duration: number } | null = null;
  const placed = new THREE.Vector3();
  const swing = new THREE.Quaternion();
  item.tether = () => {
    back = {
      from: book.position.clone(),
      fromQ: book.quaternion.clone(),
      t: 0,
      duration: 0.35 + 0.6 * book.position.distanceTo(home),
    };
    placed.copy(book.position);
    play('drawer', 0.35);
  };

  drawCord(true);
  return {
    book,
    cord,
    /** Está voltando ao atril (ensaios). */
    returning: () => Boolean(back),
    atRest: () => !back && book.position.distanceTo(home) < 1e-3,
    frame(dt: number) {
      if (back) {
        // alguém pegou o livro no meio do caminho: o cordão volta a seguir a mão
        if (book.position.distanceToSquared(placed) > 1e-10) back = null;
      }
      if (back) {
        back.t = Math.min(1, back.t + dt / back.duration);
        const t = back.t;
        const e = t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
        book.position.lerpVectors(back.from, home, e);
        // arco suave: o livro pendura no cordão enquanto vem
        book.position.y -= Math.sin(Math.PI * e) * 0.04 * back.from.distanceTo(home);
        book.quaternion.slerpQuaternions(back.fromQ, homeQuaternion, Math.min(1, e * 1.15));
        if (t > 0.82) {
          const wobble = Math.sin((t - 0.82) * 40) * (1 - t) * 0.25;
          book.quaternion.multiply(swing.setFromAxisAngle(up.set(1, 0, 0), wobble));
          up.set(0, 1, 0);
        }
        if (t >= 1) {
          book.position.copy(home);
          book.quaternion.copy(homeQuaternion);
          back = null;
          play('wood', 0.5);
        }
        placed.copy(book.position);
      }
      drawCord();
    },
  };
}
