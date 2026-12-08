// O rosto do cliente reage aos erros (Felipe, 04/12/2026: "a mascara racha... a cada erro ele
// fica mais irritado a cara").
//   1º erro: sobrancelhas franzidas e uma trinca na testa;
//   2º erro: mais trincas, olheiras escuras, boca para baixo;
//   3º erro: a porcelana parte, os olhos viram buracos pretos que escorrem — e algo estranho
//            acontece (o cliente se inclina para o bartender e as luzes falham).
// É um decalque projetado no rosto de porcelana (DecalGeometry): o modelo não muda.
import * as THREE from 'three';
import { DecalGeometry } from 'three/examples/jsm/geometries/DecalGeometry.js';

type Level = 0 | 1 | 2 | 3;

function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 9301 + 49297) % 233280) / 233280);
}

/** Desenha a camada do nível (cumulativa) numa textura 512×512 (rosto visto de frente). */
function paint(level: Level, seed: number) {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const g = c.getContext('2d')!;
  const r = rng(seed);
  const crack = (x: number, y: number, len: number, width: number, dir: number) => {
    g.strokeStyle = 'rgba(25,14,10,0.92)';
    g.lineCap = 'round';
    g.lineJoin = 'round';
    let a = dir;
    let px = x,
      py = y;
    g.lineWidth = width;
    g.beginPath();
    g.moveTo(px, py);
    for (let i = 0; i < len; i++) {
      a += (r() - 0.5) * 0.9;
      px += Math.cos(a) * 14;
      py += Math.sin(a) * 14;
      g.lineTo(px, py);
      if (r() < 0.18 && width > 1.5) {
        g.stroke();
        crack(px, py, Math.floor(len / 3), width * 0.6, a + (r() - 0.5) * 2);
        g.lineWidth = width;
        g.beginPath();
        g.moveTo(px, py);
      }
    }
    g.stroke();
  };
  // olhos ficam a ~45% da altura, a ±18% do centro (estilo Máscara)
  const eyeY = 230,
    eyeX = 92;
  if (level >= 1) {
    // sobrancelhas franzidas: pontas de dentro descem
    g.strokeStyle = 'rgba(30,18,12,0.95)';
    g.lineWidth = 11;
    g.lineCap = 'round';
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(256 + s * (eyeX + 52), eyeY - 62 - level * 4);
      g.quadraticCurveTo(256 + s * (eyeX + 5), eyeY - 58, 256 + s * 22, eyeY - 30 + level * 3);
      g.stroke();
    }
    crack(300, 40, 6, 3.2, Math.PI / 2 + 0.3);
  }
  if (level >= 2) {
    // olheiras e boca para baixo
    for (const s of [-1, 1]) {
      const grad = g.createRadialGradient(256 + s * eyeX, eyeY + 18, 4, 256 + s * eyeX, eyeY + 18, 62);
      grad.addColorStop(0, 'rgba(40,18,22,0.55)');
      grad.addColorStop(1, 'rgba(40,18,22,0)');
      g.fillStyle = grad;
      g.fillRect(256 + s * eyeX - 70, eyeY - 50, 140, 140);
    }
    g.strokeStyle = 'rgba(40,16,14,0.8)';
    g.lineWidth = 6;
    for (const s of [-1, 1]) {
      g.beginPath();
      g.moveTo(256 + s * 38, 372);
      g.lineTo(256 + s * 60, 392);
      g.stroke();
    }
    crack(160, 20, 9, 3.5, Math.PI / 2 - 0.2);
    crack(420, 300, 7, 3, Math.PI * 0.85);
  }
  if (level >= 3) {
    // olhos vazios que escorrem e a porcelana partida
    for (const s of [-1, 1]) {
      g.fillStyle = 'rgba(6,3,3,0.97)';
      const ey = eyeY + 34; // o olho pintado fica um pouco abaixo da linha das sobrancelhas
      g.beginPath();
      g.ellipse(256 + s * eyeX, ey, 46, 32, 0, 0, Math.PI * 2);
      g.fill();
      g.fillStyle = 'rgba(10,4,4,0.9)';
      for (let k = 0; k < 2; k++) {
        const x = 256 + s * eyeX + (r() - 0.5) * 40;
        g.fillRect(x - 4, ey + 20, 8, 60 + r() * 90);
        g.beginPath();
        g.arc(x, ey + 85 + r() * 90, 7, 0, Math.PI * 2);
        g.fill();
      }
    }
    crack(256, 0, 22, 5, Math.PI / 2);
    crack(40, 260, 12, 4, 0.1);
    crack(480, 120, 12, 4, Math.PI - 0.2);
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

interface Face {
  mesh: THREE.Mesh;
  center: THREE.Vector3; // no espaço do mundo, no momento do cálculo
  size: THREE.Vector3;
}

/** Acha o rosto de porcelana de um modelo Máscara (o material "porcelana_*"), na parte mais alta. */
function findFace(model: THREE.Object3D): Face | null {
  let best: THREE.Mesh | null = null;
  model.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    const mat = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.Material;
    if (mat.name.startsWith('porcelana') && !best) best = m;
  });
  if (!best) return null;
  const mesh = best as THREE.Mesh;
  mesh.updateMatrixWorld(true);
  const pos = mesh.geometry.attributes.position;
  const v = new THREE.Vector3();
  let top = -Infinity;
  for (let i = 0; i < pos.count; i++) top = Math.max(top, v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld).y);
  const box = new THREE.Box3();
  for (let i = 0; i < pos.count; i++) {
    v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
    if (v.y > top - 0.3) box.expandByPoint(v);
  }
  return { mesh, center: box.getCenter(new THREE.Vector3()), size: box.getSize(new THREE.Vector3()) };
}

export function faceMoods() {
  const layers = new Map<THREE.Object3D, { decal: THREE.Mesh; level: Level }>();
  const textures = new Map<Level, THREE.Texture>();
  const tex = (level: Level) => {
    if (!textures.has(level)) textures.set(level, paint(level, 7 + level));
    return textures.get(level)!;
  };
  const material = (level: Level) =>
    new THREE.MeshStandardMaterial({
      map: tex(level),
      transparent: true,
      depthWrite: false,
      roughness: 0.6,
      polygonOffset: true, // fica sobre a porcelana sem disputar a mesma superfície
      polygonOffsetFactor: -4,
      polygonOffsetUnits: -4,
    });

  return {
    /** Põe o rosto do `model` no nível de irritação (0 tira tudo). O cliente olha para +Z. */
    set(model: THREE.Object3D | null, level: Level) {
      if (!model) return;
      const current = layers.get(model);
      if (current?.level === level) return;
      if (current) {
        current.decal.removeFromParent();
        current.decal.geometry.dispose();
        (current.decal.material as THREE.Material).dispose();
        layers.delete(model);
      }
      if (level === 0) return;
      const face = findFace(model);
      if (!face) return;
      const { mesh, center, size } = face;
      // projeta só na frente do rosto (metade da profundidade, do lado do bartender)
      const at = new THREE.Vector3(center.x, center.y - size.y * 0.02, center.z + size.z * 0.25);
      const box = new THREE.Vector3(size.x * 1.05, size.y * 0.9, size.z * 0.6);
      const geo = new DecalGeometry(mesh, at, new THREE.Euler(0, 0, 0), box);
      const decal = new THREE.Mesh(geo, material(level));
      decal.renderOrder = 5;
      // a geometria do decalque vem no espaço do mundo: prende no modelo para acompanhar
      model.updateMatrixWorld(true);
      decal.applyMatrix4(model.matrixWorld.clone().invert());
      model.add(decal);
      layers.set(model, { decal, level });
    },
    clear(model: THREE.Object3D | null) {
      this.set(model, 0);
    },
  };
}
