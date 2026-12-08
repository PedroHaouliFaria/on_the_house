// Cena 1 da introdução: a calçada debaixo da marquise do bar, numa noite de chuva.
// O jogador fica parado (marcador "jogador" do rua.glb). A cidade passa por ele: gente de
// máscara com guarda-chuva, um táxi, vapor do bueiro, a folha batendo no poste.
// Modelo: art/blender/build_rua.py → public/models/cenario/rua.glb
import * as THREE from 'three';
import { loadModels } from '../lab/assets';
import { mergeStatic } from '../scene/merge-static';
import { newPosterTexture, oldPosterTexture, plaqueTexture } from './posters';

/** Mesmas medidas do build_rua.py */
export const STREET = {
  pole: new THREE.Vector2(-0.82, -1.5),
  poleRadius: 0.058,
  nearLane: -0.2,
  farLane: -9.4,
  sideY: 0.15,
  taxiLane: -2.6,
};

export interface StreetScene {
  root: THREE.Group;
  player: THREE.Vector3;
  markers: Record<string, THREE.Vector3>;
  update(t: number, dt: number): void;
  /** abre a porta do bar (0 = fechada, 1 = aberta) */
  door: { openness: number };
  /** reflexo do chão molhado: a rua num cubemap, renderizado uma vez */
  bakeEnv?(renderer: THREE.WebGLRenderer, scene: THREE.Scene): void;
}

const CROWD = [
  // id do modelo, faixa, sentido (+1 = vem na direção do jogador), velocidade, atraso, cor do guarda-chuva
  { model: 'mascara_cavalheiro', lane: 'near', dir: 1, speed: 1.15, offset: 0.0, umbrella: '#0c0c0e' },
  { model: 'mascara_festeira', lane: 'near', dir: -1, speed: 1.25, offset: 0.35, umbrella: '#3a0d12' },
  { model: 'mascara_turista_em_pe', lane: 'near', dir: 1, speed: 1.05, offset: 0.62, umbrella: '#14181f' },
  { model: 'mascara_universitario_em_pe', lane: 'near', dir: -1, speed: 1.35, offset: 0.85, umbrella: '' },
  { model: 'mascara_desavisada', lane: 'far', dir: 1, speed: 1.1, offset: 0.2, umbrella: '#5a4a1e' },
  { model: 'mascara_aposentado_em_pe', lane: 'far', dir: -1, speed: 0.9, offset: 0.55, umbrella: '#0c0c0e' },
  { model: 'mascara_detetive', lane: 'far', dir: 1, speed: 1.2, offset: 0.9, umbrella: '#1a1410' },
] as const;
/** quem para e encara o jogador (vem pela calçada dele, em direção a ele) */
const STARER = 'mascara_executivo';

const Z_SPAN = [-26, 24] as const; // a multidão some na neblina nas duas pontas

function basic(color: THREE.ColorRepresentation, k: number) {
  return new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), toneMapped: false, fog: true });
}

/** Interior de vitrine (repete a cada 2,4 m; UV em metros do build_rua.py). */
function shopTexture(warm: boolean) {
  const w = 512;
  const h = 512;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const g = c.getContext('2d')!;
  // linhas de cima para baixo = de 2,4 m até 0,6 m de altura; o resto é a faixa escura acima de 2,4 m
  const grad = g.createLinearGradient(0, 0, 0, h * 0.75);
  grad.addColorStop(0, warm ? '#8a6a48' : '#6a7c8c');
  grad.addColorStop(0.15, warm ? '#4a3420' : '#34404c');
  grad.addColorStop(1, '#0a0806');
  g.fillStyle = grad;
  g.fillRect(0, 0, w, h * 0.75);
  g.fillStyle = '#020202';
  g.fillRect(0, h * 0.75, w, h * 0.25);
  // lâmpadas no teto da loja
  for (let x = 0.12; x < 1; x += 0.25) {
    const r = g.createRadialGradient(x * w, h * 0.03, 0, x * w, h * 0.03, w * 0.14);
    r.addColorStop(0, warm ? 'rgba(255,210,150,0.9)' : 'rgba(220,240,255,0.9)');
    r.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = r;
    g.fillRect(0, 0, w, h * 0.3);
  }
  // prateleiras e silhuetas de mercadoria
  let seed = warm ? 3 : 9;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
  for (const y of [0.22, 0.4, 0.58]) {
    g.fillStyle = 'rgba(0,0,0,0.85)';
    g.fillRect(0, y * h, w, 6);
    for (let x = 0; x < w; ) {
      const bw = 10 + rnd() * 26;
      const bh = 18 + rnd() * 50;
      g.fillStyle = `rgba(0,0,0,${0.5 + rnd() * 0.4})`;
      g.fillRect(x, y * h - bh, bw, bh);
      x += bw + 2 + rnd() * 14;
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.flipY = false;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  return t;
}

/** Quest: fora o chão molhado (que reflete), Lambert em vez de PBR (mesma cor, bem mais barato). */
function lambertize(root: THREE.Object3D) {
  const cache = new Map<THREE.Material, THREE.Material>();
  const GROUND = ['calcada', 'asfalto', 'poca', 'pedra_meio_fio', 'faixa_branca', 'ferro_bueiro'];
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    const swap = (m: THREE.Material) => {
      const std = m as THREE.MeshStandardMaterial;
      if (!std.isMeshStandardMaterial || GROUND.includes(std.name)) return m;
      let out = cache.get(m);
      if (!out) {
        out = new THREE.MeshLambertMaterial({
          name: std.name, color: std.color, map: std.map, emissive: std.emissive, emissiveMap: std.emissiveMap,
          emissiveIntensity: std.emissiveIntensity, transparent: std.transparent, opacity: std.opacity,
          alphaTest: std.alphaTest, side: std.side, vertexColors: std.vertexColors,
        });
        cache.set(m, out);
      }
      return out;
    };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(swap) : swap(mesh.material);
  });
}

function fixStreetMaterials(root: THREE.Object3D) {
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = false;
    mesh.receiveShadow = false;
    const mats = (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) as THREE.MeshStandardMaterial[];
    const fixed = mats.map((m) => {
      const n = m.name ?? '';
      if (n === 'neon_vermelho') return basic('#ff2a36', 3.2);
      if (n === 'neon_verde') return basic('#3dff7a', 2.6);
      if (n === 'neon_ambar') return basic('#ff9a3a', 2.8);
      if (n === 'lampada_rua') return basic('#ffc27a', 4);
      if (n === 'lampada_marquise') return basic('#ffb060', 5);
      if (n === 'farol') return basic('#fff0d0', 4);
      if (n === 'lanterna') return basic('#ff2010', 2.5);
      if (n === 'brilho_interior') return basic('#ff8a30', 0.75);
      if (n === 'vidro_fosco_ambar') return basic('#c8722e', 0.5);
      if (n === 'mostrador_relogio') return basic('#d8cdb0', 0.55);
      if (n.startsWith('vitrine_')) {
        // vitrine de loja fechando: prateleiras na penumbra, luz de cima
        const warm = n.endsWith('quente');
        return new THREE.MeshStandardMaterial({
          name: n, color: '#050505', roughness: 0.12, envMapIntensity: 1.2,
          emissive: new THREE.Color(warm ? '#ffb070' : '#bfe0ff'), emissiveIntensity: warm ? 0.5 : 0.35,
          emissiveMap: shopTexture(warm),
        });
      }
      if (n.startsWith('janela_acesa')) {
        m.color.setScalar(0.03);
        m.emissiveIntensity = n.endsWith('quente') ? 0.22 : 0.14;
        m.envMapIntensity = 0.2;
        return m;
      }
      if (['calcada', 'asfalto', 'poca', 'pedra_meio_fio', 'faixa_branca', 'ferro_bueiro'].includes(n)) {
        // chão molhado: reflete o ambiente (neon, postes, porta)
        m.envMapIntensity = n === 'poca' ? 2.2 : n === 'asfalto' ? 1.4 : 1.0;
        m.roughness = n === 'poca' ? 0.06 : n === 'asfalto' ? 0.35 : 0.55;
        if (n === 'poca') {
          m.color.set('#2c313b');
          m.metalness = 0.25;
          m.roughness = 0.14;
        }
        return m;
      }
      m.envMapIntensity = 0.25;
      return m;
    });
    mesh.material = Array.isArray(mesh.material) ? fixed : fixed[0];
  });
}

/** Chuva: riscos finos caindo, animados no shader (um só desenho). Não cai debaixo da marquise. */
function makeRain(center: THREE.Vector3) {
  const N = 2600;
  const box = { x: [-9.5, 4], y: [0, 7], z: [-16, 6] };
  const pos = new Float32Array(N * 2 * 3);
  const seed = new Float32Array(N * 2);
  let i = 0;
  while (i < N) {
    const x = box.x[0] + Math.random() * (box.x[1] - box.x[0]);
    const z = box.z[0] + Math.random() * (box.z[1] - box.z[0]);
    // debaixo da marquise e dentro dos prédios não chove
    if (x > -0.4 && z < 1.35 && z > -4.35) continue;
    if (x > 2 || x < -11) continue;
    const y = Math.random() * (box.y[1] - box.y[0]);
    const len = 0.08 + Math.random() * 0.08;
    pos.set([x, y, z, x - 0.02, y + len, z + 0.01], i * 6);
    seed[i * 2] = seed[i * 2 + 1] = Math.random();
    i++;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('seed', new THREE.BufferAttribute(seed, 1));
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    fog: true,
    uniforms: { time: { value: 0 }, height: { value: box.y[1] }, ...THREE.UniformsUtils.clone(THREE.UniformsLib.fog) },
    vertexShader: `
      attribute float seed;
      uniform float time; uniform float height;
      varying float vAlpha;
      #include <fog_pars_vertex>
      void main() {
        vec3 p = position;
        float fall = mod(p.y - time * (7.5 + seed * 2.0), height);
        p.y = fall;
        vAlpha = 0.07 + seed * 0.12;
        vec4 mvPosition = modelViewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `
      varying float vAlpha;
      #include <fog_pars_fragment>
      void main() {
        gl_FragColor = vec4(vec3(0.62, 0.68, 0.78) * vAlpha, 1.0);
        #include <fog_fragment>
      }`,
  });
  const rain = new THREE.LineSegments(geo, mat);
  rain.name = 'chuva';
  rain.raycast = () => {};
  rain.frustumCulled = false;
  rain.position.set(0, 0, 0);
  void center;
  return { object: rain, update: (t: number) => (mat.uniforms.time.value = t) };
}

/** Vapor do bueiro: poucos planos virados para a câmera, subindo e se abrindo. */
function makeSteam(at: THREE.Vector3, count = 10) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const grad = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,255,255,0.55)');
  grad.addColorStop(0.5, 'rgba(255,255,255,0.18)');
  grad.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grad;
  g.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  const group = new THREE.Group();
  group.name = 'vapor';
  const puffs: { s: THREE.Sprite; phase: number; drift: number }[] = [];
  for (let i = 0; i < count; i++) {
    const mat = new THREE.SpriteMaterial({ map: tex, color: '#9aa3b4', transparent: true, depthWrite: false, opacity: 0, fog: true });
    const s = new THREE.Sprite(mat);
    group.add(s);
    puffs.push({ s, phase: i / count, drift: (Math.random() - 0.5) * 0.6 });
  }
  group.position.copy(at);
  return {
    object: group,
    update(t: number) {
      for (const p of puffs) {
        const k = (t * 0.12 + p.phase) % 1;
        p.s.position.set(p.drift * k + Math.sin(t * 0.7 + p.phase * 9) * 0.15 * k, k * 3.2, Math.cos(t * 0.5 + p.phase * 7) * 0.2 * k);
        const size = 0.6 + k * 2.6;
        p.s.scale.set(size, size, 1);
        (p.s.material as THREE.SpriteMaterial).opacity = Math.sin(k * Math.PI) * 0.22;
      }
    },
  };
}

/** A folha nova: a ponta de cima à direita se soltou e bate no poste com o vento. */
function makeFlap(poster: THREE.Mesh) {
  const geo = poster.geometry as THREE.BufferGeometry;
  const pos = geo.getAttribute('position') as THREE.BufferAttribute;
  const uv = geo.getAttribute('uv') as THREE.BufferAttribute;
  const base = (pos.array as Float32Array).slice();
  const weight = new Float32Array(pos.count);
  const out = new Float32Array(pos.count * 3);
  // posição no espaço do nó do cartaz → direção para fora da haste (no plano xz do mundo da rua)
  const m = poster.matrixWorld.clone();
  const inv = m.clone().invert();
  const v = new THREE.Vector3();
  for (let i = 0; i < pos.count; i++) {
    const u = uv.getX(i);
    const vv = uv.getY(i);
    // glTF inverte o v: o topo do cartaz tem v pequeno
    const top = 1 - vv;
    const wu = THREE.MathUtils.smoothstep(u, 0.5, 1);
    const wv = THREE.MathUtils.smoothstep(top, 0.55, 1);
    weight[i] = wu * wv;
    v.set(base[i * 3], base[i * 3 + 1], base[i * 3 + 2]).applyMatrix4(m);
    const d = new THREE.Vector2(v.x - STREET.pole.x, v.z - STREET.pole.y).normalize();
    const dir = new THREE.Vector3(d.x, 0.15, d.y).transformDirection(inv);
    out.set([dir.x, dir.y, dir.z], i * 3);
  }
  return (t: number) => {
    // duas batidas a cada 13 s (a primeira chama a atenção) + tremor contínuo
    const c = t % 13;
    const hit = (c0: number) => {
      const k = (c - c0) / 0.55;
      return k > 0 && k < 1 ? Math.sin(k * Math.PI) : 0;
    };
    const lift = 0.05 + 0.025 * Math.sin(t * 6.3) * Math.sin(t * 2.1) + 0.11 * (hit(2.0) + hit(2.75));
    for (let i = 0; i < pos.count; i++) {
      const w = weight[i] * weight[i];
      if (!w) continue;
      pos.setXYZ(i, base[i * 3] + out[i * 3] * lift * w, base[i * 3 + 1] + out[i * 3 + 1] * lift * w, base[i * 3 + 2] + out[i * 3 + 2] * lift * w);
    }
    pos.needsUpdate = true;
    geo.computeVertexNormals();
  };
}

interface Walker {
  body: THREE.Object3D;
  lane: number;
  dir: number;
  speed: number;
  offset: number;
  starer?: boolean;
}

/**
 * `light` (Quest): a mesma rua com o custo do jogo no óculos: multidão nas versões leves
 * (~15 mil triângulos cada, art/blender/build_mascaras_leves.py) com as peças juntadas,
 * 5 luzes em vez de 13 (os neons e postes de longe brilham sozinhos) e Lambert fora do chão.
 */
export async function buildStreet(renderer?: THREE.WebGLRenderer, opts: { light?: boolean } = {}): Promise<StreetScene> {
  const light = Boolean(opts.light);
  const crowdFile = (m: string) => (light ? m + '_leve' : m);
  const [rua, starerModel, ...people] = await loadModels(['rua', STARER, ...CROWD.map((c) => crowdFile(c.model))]);
  const root = new THREE.Group();
  root.name = 'rua';
  root.add(rua);
  fixStreetMaterials(rua);
  if (light) lambertize(rua);

  // marcadores (vazios do Blender)
  const markers: Record<string, THREE.Vector3> = {};
  rua.updateMatrixWorld(true);
  rua.traverse((o) => {
    if (!(o as THREE.Mesh).isMesh && o !== rua && o.children.length === 0) markers[o.name] = o.getWorldPosition(new THREE.Vector3());
  });
  const player = markers.jogador ?? new THREE.Vector3(0.7, 1.62, 0);

  // cartazes
  const poster = rua.getObjectByName('cartaz_novo') as THREE.Mesh;
  (poster.material as THREE.MeshStandardMaterial) = new THREE.MeshStandardMaterial({
    map: newPosterTexture(), roughness: 0.85, side: THREE.DoubleSide, envMapIntensity: 0.15,
  });
  for (let k = 0; k < 6; k++) {
    const old = rua.getObjectByName(`cartaz_velho_${k}`) as THREE.Mesh | undefined;
    if (!old) continue;
    old.material = new THREE.MeshStandardMaterial({
      map: oldPosterTexture(k), roughness: 0.95, side: THREE.DoubleSide, transparent: true, alphaTest: 0.5, envMapIntensity: 0.1,
    });
  }
  const flap = makeFlap(poster);

  // texto da plaquinha de latão
  if (markers.placa_texto) {
    const plate = new THREE.Mesh(
      new THREE.PlaneGeometry(0.32, 0.13),
      new THREE.MeshStandardMaterial({ map: plaqueTexture(), transparent: true, roughness: 0.4, metalness: 0.6, color: '#4a3010' }),
    );
    plate.position.copy(markers.placa_texto).add(new THREE.Vector3(-0.002, 0, 0));
    plate.rotation.y = -Math.PI / 2;
    root.add(plate);
  }

  // luzes: postes de sódio, neon, a porta do bar e a lâmpada da marquise
  const lights = new THREE.Group();
  lights.name = 'luzes_rua';
  const point = (at: THREE.Vector3 | undefined, color: string, intensity: number, distance: number) => {
    if (!at) return null;
    const l = new THREE.PointLight(color, intensity, distance, 2);
    l.position.copy(at);
    lights.add(l);
    return l;
  };
  // Quest: só os dois postes que iluminam o que o jogador vê de perto (o do cartaz e o da frente)
  const posts = Object.keys(markers).filter((n) => n.startsWith('luz_poste') && (!light || n === 'luz_poste_cartaz' || n === 'luz_poste_3'));
  for (const k of posts) point(markers[k], '#ffae62', 24, 16);
  point(markers.luz_neon_farmacia, '#ff2a3a', 7, 9);
  if (!light) {
    point(markers.luz_neon_lavanderia, '#3dff7a', 3.5, 6);
    point(markers.luz_neon_hotel, '#ff9a3a', 5, 9);
  }
  const bulb = point(markers.luz_marquise, '#ffb060', 2.2, 5);
  // a luz âmbar que vaza pela porta entreaberta e atravessa a calçada
  const doorLight = new THREE.SpotLight('#ff9440', 70, 9, 0.6, 0.7, 2);
  if (markers.luz_porta) {
    doorLight.position.copy(markers.luz_porta).add(new THREE.Vector3(0.4, 0.4, 0));
    doorLight.target.position.copy(markers.luz_porta).add(new THREE.Vector3(-3, -1.5, 0.6));
    lights.add(doorLight, doorLight.target);
  }
  lights.add(new THREE.HemisphereLight('#22304f', '#07080c', light ? 0.5 : 0.35));
  lights.add(new THREE.AmbientLight('#2a3550', light ? 0.14 : 0.08));
  root.add(lights);

  // porta do bar (entreaberta)
  const doorLeaf = rua.getObjectByName('porta_bar');
  const door = { openness: 0.4 };

  // chuva e vapor
  const rain = makeRain(player);
  root.add(rain.object);
  const steams = ['vapor_bueiro', 'vapor_bueiro_2'].filter((k) => markers[k]).map((k) => makeSteam(markers[k]));
  for (const s of steams) root.add(s.object);

  // táxi
  const taxi = rua.getObjectByName('taxi')!;
  taxi.removeFromParent();
  root.add(taxi);
  if (!light) {
    // no Quest o táxi passa só com os faróis acesos (uma luz a menos em toda a rua)
    const taxiLights = new THREE.SpotLight('#fff1d6', 18, 22, 0.5, 0.5, 2);
    taxiLights.position.set(0, 0.7, -2.6);
    taxiLights.target.position.set(0, 0, -12);
    taxi.add(taxiLights, taxiLights.target);
  }

  // multidão
  const umbrellaModel = rua.getObjectByName('guarda_chuva')!;
  umbrellaModel.removeFromParent();
  const walkers: Walker[] = [];
  const addWalker = (body: THREE.Object3D, lane: number, dir: number, speed: number, offset: number, umbrellaColor: string, starer = false) => {
    const rig = new THREE.Group();
    rig.add(body);
    // pessoa rígida (só anda e balança): as peças de mesmo material viram uma malha
    if (light) mergeStatic(body);
    if (umbrellaColor) {
      const u = umbrellaModel.clone(true);
      u.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        const mats = (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) as THREE.MeshStandardMaterial[];
        mesh.material = mats.map((m) =>
          m.name === 'tecido_guarda_chuva' ? Object.assign(m.clone(), { color: new THREE.Color(umbrellaColor), side: THREE.DoubleSide }) : m,
        );
      });
      u.position.set(0.16, 1.95, 0.05);
      u.rotation.z = -0.12;
      rig.add(u);
    }
    root.add(rig);
    walkers.push({ body: rig, lane, dir, speed, offset, starer });
  };
  CROWD.forEach((c, i) => addWalker(people[i], c.lane === 'near' ? STREET.nearLane + (c.dir > 0 ? 0.05 : -0.35) : STREET.farLane, c.dir, c.speed, c.offset, c.umbrella));
  addWalker(starerModel, STREET.nearLane - 0.05, 1, 1.0, 0, '#0c0c0e', true);

  // reflexo: a própria rua num cubemap, renderizado uma vez (o chão molhado reflete neon e postes)
  let envReady = false;
  const bakeEnv = (r: THREE.WebGLRenderer, scene: THREE.Scene) => {
    const target = new THREE.WebGLCubeRenderTarget(256, { type: THREE.HalfFloatType });
    const cam = new THREE.CubeCamera(0.1, 60, target);
    cam.position.set(player.x - 1.5, 0.6, player.z - 3);
    const hidden = [rain.object, ...walkers.map((w) => w.body)];
    hidden.forEach((h) => (h.visible = false));
    cam.update(r, scene);
    hidden.forEach((h) => (h.visible = true));
    const pmrem = new THREE.PMREMGenerator(r);
    scene.environment = pmrem.fromCubemap(target.texture).texture;
    pmrem.dispose();
    target.dispose();
  };

  const STARE_AT = 10.0; // segundos do ciclo em que o que encara passa pelo jogador
  const CYCLE = 34;
  function update(t: number, dt: number) {
    void dt;
    rain.update(t);
    for (const s of steams) s.update(t);
    flap(t);
    if (bulb) bulb.intensity = 2.2 * (1 - 0.25 * Math.max(0, Math.sin(t * 13) * Math.sin(t * 3.7) - 0.6));
    if (doorLeaf) doorLeaf.rotation.y = -door.openness * 1.4; // abre para dentro (dobradiça do lado do jogador)

    // táxi: passa de trás para a frente na faixa da direita a cada ciclo
    const tc = (t + 19.6) % CYCLE; // passa pelo jogador em t ≈ 16,8 (na piscada)
    const tz = 22 - tc * 9;
    // fora da passagem ele espera lá longe, na neblina, mas sempre visível: a luz dos faróis
    // entrando e saindo da cena faria o Three.js recompilar os materiais (um engasgo)
    taxi.visible = true;
    taxi.position.set(STREET.taxiLane, 0, tz > -40 && tz < 22 ? tz : -70);

    const span = Z_SPAN[1] - Z_SPAN[0];
    for (const w of walkers) {
      if (w.starer) {
        // vem pela calçada em direção ao jogador; ao passar, diminui o passo e vira o rosto para ele
        const c = t % CYCLE;
        const z0 = Z_SPAN[0];
        const pass = (c - STARE_AT) * w.speed; // 0 = ao lado do jogador
        const slow = Math.exp(-pass * pass * 0.35);
        const z = player.z + pass - slow * 0.0 + (c < STARE_AT ? 0 : -0.4 * (1 - Math.exp(-(c - STARE_AT))));
        w.body.position.set(w.lane, STREET.sideY, Math.max(z0, z));
        w.body.visible = z > z0 && z < Z_SPAN[1];
        // olhar: de frente para o caminho (+z) → vira para o jogador e continua virado ao se afastar
        // os modelos Máscara olham para -z: rotação = atan2(-dx, -dz) da direção desejada
        const toPlayer = Math.atan2(-(player.x - w.lane), -(player.z - z));
        const look = THREE.MathUtils.smoothstep(pass, -3.5, -0.8);
        w.body.rotation.y = THREE.MathUtils.lerp(Math.PI, toPlayer + (toPlayer < 0 ? 2 * Math.PI : 0), look);
        w.body.position.y = STREET.sideY + Math.abs(Math.sin(t * w.speed * 5.7)) * 0.02 * (1 - slow * 0.8);
        continue;
      }
      const k = ((t * w.speed) / span + w.offset) % 1;
      const z = w.dir > 0 ? Z_SPAN[0] + k * span : Z_SPAN[1] - k * span;
      w.body.position.set(w.lane, STREET.sideY + Math.abs(Math.sin(t * w.speed * 5.7)) * 0.02, z);
      w.body.rotation.y = w.dir > 0 ? Math.PI : 0;
      w.body.rotation.z = Math.sin(t * w.speed * 5.7) * 0.02;
    }
  }

  // primeiro quadro: o cubemap de reflexo precisa da cena montada
  const scene: StreetScene & { bakeEnv?: typeof bakeEnv } = { root, player, markers, update, door };
  scene.bakeEnv = (r, s) => {
    if (envReady) return;
    envReady = true;
    bakeEnv(r, s);
  };
  void renderer;
  return scene;
}
