// Carrega os modelos gerados no Blender (art/blender) e ajusta os materiais
// que o glTF não descreve bem: vidro, líquido, cúpula âmbar e filamento.
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

export interface BarAssets {
  luminaria: THREE.Object3D;
  balcao: THREE.Object3D;
  copos: Record<string, THREE.Object3D>;
  garrafas: Record<string, THREE.Object3D>;
  /** sala e móveis, por nome do arquivo */
  models: Record<string, THREE.Object3D>;
}

const FURNITURE = ['sala', 'estante', 'banqueta', 'mesa', 'cadeira', 'cabine', 'piano', 'porta', 'janela', 'relogio'];

const loader = new GLTFLoader();
// v3 (11/12/2026): as mesmas garrafas da v2 + água tônica (Gin-tônica da cliente 11)
const BOTTLES_VERSION = new URLSearchParams(location.search).get('garrafas');
const BOTTLES_FILE = BOTTLES_VERSION === 'v1' ? 'garrafas' : BOTTLES_VERSION === 'v2' ? 'garrafas_v2' : 'garrafas_v3';
const base = import.meta.env.BASE_URL + 'models/';

function luminance(c: THREE.Color) {
  return 0.2126 * c.r + 0.7152 * c.g + 0.0722 * c.b;
}

function physical(source: THREE.MeshStandardMaterial, extra: THREE.MeshPhysicalMaterialParameters) {
  return new THREE.MeshPhysicalMaterial({
    name: source.name,
    color: source.color,
    roughness: source.roughness,
    metalness: 0,
    ior: 1.5,
    ...extra,
  });
}

function fixMaterials(root: THREE.Object3D) {
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const mats = (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) as THREE.MeshStandardMaterial[];
    const fixed = mats.map((m) => {
      const name = m.name ?? '';
      // o mármore claro rouba a cena: escurece para o salão ficar à meia-luz
      if (name === 'piso') m.color.setScalar(0.42);
      if (name.startsWith('vidro_ambar'))
        return physical(m, {
          transmission: 0.55,
          thickness: 0.003,
          roughness: 0.25,
          side: THREE.DoubleSide,
          emissive: new THREE.Color('#ff7a1a'),
          emissiveIntensity: 0.12,
          transparent: true,
          opacity: 0.92,
        });
      if (name.startsWith('vidro_lampada'))
        return physical(m, { transmission: 1, thickness: 0.001, roughness: 0.02, transparent: true, opacity: 0.4 });
      if (name.startsWith('vidro_gelo'))
        // gelo: claro, quase opaco no miolo, com brilho de borda
        return physical(m, {
          color: new THREE.Color('#e8f4f6'),
          transparent: true,
          opacity: 0.72,
          roughness: 0.18,
          clearcoat: 1,
          clearcoatRoughness: 0.1,
          envMapIntensity: 2,
          emissive: new THREE.Color('#2a3a40'),
          emissiveIntensity: 0.25,
        });
      if (name.startsWith('vidro_copo'))
        // vidro de copo: quase só reflexo e borda, como vidro real num bar escuro
        return physical(m, {
          color: new THREE.Color('#dfe9e6'),
          transparent: true,
          opacity: 0.22,
          roughness: 0.03,
          clearcoat: 1,
          clearcoatRoughness: 0.02,
          envMapIntensity: 3.5,
          specularIntensity: 1,
          depthWrite: false,
        });
      if (name.startsWith('vidro'))
        // garrafa: vidro escuro tingido, deixa o líquido e o rótulo aparecerem
        return physical(m, {
          color: m.color.clone().multiplyScalar(0.55),
          transparent: true,
          opacity: 0.38,
          roughness: 0.05,
          clearcoat: 1,
          clearcoatRoughness: 0.03,
          envMapIntensity: 2.5,
          depthWrite: false,
        });
      if (name.startsWith('liquido'))
        return physical(m, {
          color: m.color.clone().multiplyScalar(0.8),
          transparent: true,
          // destilado claro (vodka, gin, cachaça, água) é transparente; licor escuro, quase opaco
          opacity: luminance(m.color) > 0.55 ? 0.3 : 0.93,
          roughness: 0.12,
          envMapIntensity: 1.2,
        });
      if (name.startsWith('cupula_tecido'))
        return new THREE.MeshStandardMaterial({
          name, color: m.color, roughness: 0.9, side: THREE.DoubleSide,
          emissive: new THREE.Color('#ff9a40'), emissiveIntensity: 0.9,
        });
      if (name.startsWith('vidro_janela'))
        return new THREE.MeshStandardMaterial({
          name, color: '#0b1424', roughness: 0.08, metalness: 0.2, emissive: new THREE.Color('#0a1830'), emissiveIntensity: 0.6,
        });
      if (name === 'sombra' || name === 'sombra_fita') {
        // silhueta: quase preta, com luz de contorno quente desenhando a forma
        const shadow = new THREE.MeshStandardMaterial({ name, color: m.color, roughness: 0.9, envMapIntensity: 0 });
        const rim = new THREE.Color(name === 'sombra' ? '#ff9a4a' : '#ff6a3a').multiplyScalar(0.45);
        shadow.onBeforeCompile = (shader) => {
          shader.uniforms.rimColor = { value: rim };
          shader.fragmentShader = shader.fragmentShader
            .replace('#include <common>', '#include <common>\nuniform vec3 rimColor;')
            .replace(
              '#include <emissivemap_fragment>',
              `#include <emissivemap_fragment>
               float facing = abs(dot(normalize(normal), normalize(vViewPosition)));
               totalEmissiveRadiance += rimColor * pow(1.0 - facing, 8.0);`,
            );
        };
        return shadow;
      }
      if (name.startsWith('filamento'))
        return new THREE.MeshBasicMaterial({ color: new THREE.Color('#ffb15a').multiplyScalar(6), toneMapped: false });
      return m;
    });
    if (fixed.some((m) => (m as THREE.MeshPhysicalMaterial).transmission)) mesh.castShadow = false;
    mesh.material = Array.isArray(mesh.material) ? fixed : fixed[0];
  });
  return root;
}

/**
 * Pastas de public/models:
 *   cenario/      sala e móveis (art/blender/build_salao.py, build_balcao.py)
 *   props/        copos e garrafas (build_balcao.py)
 *   pessoas/      clientes e pianista no estilo Máscara (build_mascaras.py) — mascara_<id>.glb
 *   experimentos/ estilos de pessoa testados e descartados (build_pessoas*.py) — pessoa_<estilo>.glb
 */
export function modelPath(name: string) {
  const file = name.endsWith('.glb') ? name : name + '.glb';
  if (file.includes('/')) return file;
  if (file.startsWith('mascara_')) return 'pessoas/' + file;
  if (file.startsWith('pessoa_')) return 'experimentos/' + file;
  if (file === 'copos.glb' || file.startsWith('garrafas')) return 'props/' + file;
  return 'cenario/' + file;
}

// Texturas iguais em modelos diferentes (a mesma madeira assada vinha em 8 arquivos) viram uma
// só na GPU. A comparação é pelo conteúdo (miniatura 16×16 + tamanho + formato), então só junta
// o que é de fato a mesma imagem. Antes: ~510 MB de textura; a madeira sozinha ocupava 180 MB.
const SLOTS = ['map', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'emissiveMap', 'alphaMap'] as const;
const shared = new Map<string, THREE.Texture>();
const probe = typeof document !== 'undefined' ? document.createElement('canvas') : null;
function textureKey(t: THREE.Texture) {
  const img = t.image as (CanvasImageSource & { width: number; height: number }) | undefined;
  if (!img?.width || !probe) return null;
  probe.width = probe.height = 16;
  const g = probe.getContext('2d', { willReadFrequently: true })!;
  try {
    g.clearRect(0, 0, 16, 16);
    g.drawImage(img, 0, 0, 16, 16);
  } catch {
    return null;
  }
  const d = g.getImageData(0, 0, 16, 16).data;
  let h = 2166136261;
  for (let i = 0; i < d.length; i++) h = Math.imul(h ^ d[i], 16777619);
  return [img.width, img.height, t.colorSpace, t.wrapS, t.wrapT, t.flipY, t.channel, h >>> 0].join('|');
}
function shareTextures(root: THREE.Object3D) {
  root.traverse((o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh) return;
    for (const m of (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) as unknown as Record<string, unknown>[]) {
      for (const slot of SLOTS) {
        const t = m[slot] as THREE.Texture | undefined;
        if (!t?.isTexture) continue;
        const key = textureKey(t);
        if (!key) continue;
        const first = shared.get(key);
        if (!first) shared.set(key, t);
        else if (first !== t) {
          m[slot] = first;
          t.dispose();
        }
      }
    }
  });
  return root;
}

async function load(name: string) {
  const gltf = await loader.loadAsync(base + modelPath(name));
  return shareTextures(fixMaterials(gltf.scene));
}

function byPrefix(root: THREE.Object3D, prefix: string) {
  const out: Record<string, THREE.Object3D> = {};
  for (const child of [...root.children]) {
    if (!child.name.startsWith(prefix)) continue;
    child.position.set(0, 0, 0);
    out[child.name.slice(prefix.length)] = child;
  }
  return out;
}

export async function loadBarAssets(): Promise<BarAssets> {
  const [luminaria, balcao, copos, garrafas, ...furniture] = await Promise.all(
    // garrafas_v2: cada bebida com o seu formato (art/blender/build_garrafas_v2.py, 04/12/2026)
    // ?garrafas=v1 carrega as antigas (para comparar desempenho e visual)
    ['luminaria', 'balcao', 'copos', BOTTLES_FILE, ...FURNITURE].map((n) => load(n + '.glb')),
  );
  const models = Object.fromEntries(FURNITURE.map((n, i) => [n, furniture[i]]));
  // As garrafas v2 vêm com o rótulo em -X; giradas, o rótulo olha para -Z (o lado de quem
  // está atrás do balcão, de frente para a estante).
  const bottles = byPrefix(garrafas, 'garrafa_');
  if (BOTTLES_FILE !== 'garrafas') for (const b of Object.values(bottles)) b.rotation.y = -Math.PI / 2;
  return { luminaria, balcao, copos: byPrefix(copos, 'copo_'), garrafas: bottles, models };
}

/** Pessoas em teste de estilo (art/blender/build_pessoas.py). */
export async function loadPeople(keys: string[]) {
  return Promise.all(keys.map((k) => load(`pessoa_${k}.glb`)));
}

/** Carrega modelos de public/models pelo nome do arquivo (sem .glb). */
export async function loadModels(names: string[]) {
  return Promise.all(names.map((n) => load(`${n}.glb`)));
}
