// Felipe (11/12/2026): "achei que está muito natural o cara pedindo uma aranha. Acho que deve ter
// alguma coisa mais estranha". Enquanto o Homem Alongado está no balcão, o bar se enche de aranhas:
// andando de cabeça para baixo no teto sobre o balcão e descendo em fios à volta do bartender
// (nunca na frente do rosto). Quando ele vai embora, elas sobem e somem.
import * as THREE from 'three';

const COUNT_CEILING = 16;
const COUNT_THREAD = 7;
const CEILING_Y = 3.37; // teto do bar (o fio da aranha do pedido também sobe até 3,38)

interface Crawler {
  obj: THREE.Object3D;
  x: number;
  z: number;
  heading: number;
  speed: number;
  turn: number;
}
interface Dangler {
  obj: THREE.Object3D;
  thread: THREE.Mesh;
  x: number;
  z: number;
  low: number;
  phase: number;
}

export function spiderSwarm(root: THREE.Object3D, make: () => THREE.Object3D | null) {
  const group = new THREE.Group();
  group.name = 'aranhas';
  group.visible = false;
  root.add(group);
  const silk = new THREE.MeshBasicMaterial({ color: '#d8d2c4', transparent: true, opacity: 0.55 });
  const crawlers: Crawler[] = [];
  const danglers: Dangler[] = [];
  let built = false;
  let level = 0; // 0 = longe, 1 = todas no lugar
  let want = 0;
  let t = 0;

  function spider(scale: number) {
    const s = make();
    if (!s) return null;
    s.scale.multiplyScalar(scale);
    s.traverse((o) => (o.raycast = () => {}));
    return s;
  }
  function build() {
    built = true;
    for (let i = 0; i < COUNT_CEILING; i++) {
      const obj = spider(1.6 + Math.random() * 1.6);
      if (!obj) return;
      obj.rotation.x = Math.PI; // de cabeça para baixo no teto
      group.add(obj);
      crawlers.push({
        obj,
        x: (Math.random() - 0.5) * 3.6,
        z: -1.9 + Math.random() * 2.6,
        heading: Math.random() * Math.PI * 2,
        speed: 0.03 + Math.random() * 0.06,
        turn: (Math.random() - 0.5) * 0.8,
      });
    }
    // fios em volta do bartender: à esquerda, à direita, atrás e nos cantos do balcão
    const spots: [number, number][] = [[-0.75, -0.25], [0.8, -0.15], [-0.45, 0.45], [0.5, 0.5], [-1.1, -0.85], [1.15, -0.9], [0.0, 0.75]];
    for (let i = 0; i < COUNT_THREAD; i++) {
      const obj = spider(2.2 + Math.random() * 1.2);
      if (!obj) return;
      const thread = new THREE.Mesh(new THREE.CylinderGeometry(0.0015, 0.0015, 1, 4), silk);
      group.add(obj, thread);
      const [x, z] = spots[i];
      danglers.push({ obj, thread, x, z, low: 1.55 + Math.random() * 0.5, phase: Math.random() * 6 });
    }
  }

  return {
    /** Liga quando o pedido da aranha está no balcão. */
    set(on: boolean) {
      want = on ? 1 : 0;
      if (on && !built) build();
    },
    update(dt: number) {
      level += Math.sign(want - level) * Math.min(Math.abs(want - level), dt / (want ? 6 : 3));
      group.visible = level > 0.001;
      if (!group.visible) return;
      t += dt;
      for (const c of crawlers) {
        c.heading += c.turn * dt + Math.sin(t * 0.7 + c.x) * 0.4 * dt;
        c.x += Math.sin(c.heading) * c.speed * dt;
        c.z += Math.cos(c.heading) * c.speed * dt;
        if (Math.abs(c.x) > 1.9 || c.z < -2.0 || c.z > 0.8) c.heading += Math.PI * dt * 2; // volta para a área
        c.obj.position.set(c.x, CEILING_Y, c.z);
        c.obj.rotation.y = c.heading;
        // aparecem uma a uma (as primeiras logo, as últimas quando a música já ficou estranha)
        c.obj.visible = level > crawlers.indexOf(c) / crawlers.length;
      }
      for (const [i, d] of danglers.entries()) {
        // descem devagar do teto até a altura delas e ficam balançando
        const reach = Math.max(0, Math.min(1, level * 1.6 - i * 0.08));
        const y = CEILING_Y - (CEILING_Y - d.low) * reach + Math.sin(t * 0.9 + d.phase) * 0.025;
        d.obj.position.set(d.x + Math.sin(t * 0.5 + d.phase) * 0.01, y, d.z);
        d.obj.rotation.set(Math.PI / 2, t * 0.3 + d.phase, 0);
        d.thread.position.set(d.obj.position.x, (y + CEILING_Y) / 2, d.z);
        d.thread.scale.y = Math.max(0.001, CEILING_Y - y);
        d.obj.visible = d.thread.visible = reach > 0.02;
      }
    },
  };
}
