// O que está dentro do copo, à vista (Felipe, 04/12/2026: "mostrar em cada copo os ingredientes
// dentro, a cor do liquido, a fruta as coisas que entram" / "o preparo deixa marca").
// Sem física de líquido: o desenho é refeito a cada mudança no estado do copo.
//   - líquido: o nível sobe a cada dose; a cor é a mistura homogênea das bebidas;
//   - gelo: cubos translúcidos boiando (ou no fundo, se o copo ainda está seco);
//   - limão em rodelas e hortelã em folhas; macerados, viram pedacinhos amassados no fundo;
//   - açúcar: camada branca no fundo até dissolver (mexer, macerar ou bater);
//   - batido: espuma no topo;
//   - barata, aranha e gosma aparecem dentro do drink.
import * as THREE from 'three';
import { BASE, glassShape } from './glass-shapes.js';

interface GlassState {
  type: string | null;
  ingredients: Record<string, number>;
  muddled: boolean;
  stirred: boolean;
  shaken: boolean;
  transferred: boolean;
}

/** Cor e transparência de cada bebida (destilado claro é quase transparente). */
const LIQUIDS: Record<string, [string, number]> = {
  rum: ['#8a4a16', 0.82],
  cola: ['#2b1307', 0.94],
  cachaca: ['#f1e7c4', 0.35],
  whisky: ['#b0661c', 0.8],
  lemon_juice: ['#e3dc8a', 0.75],
  sugar_syrup: ['#f0e6cf', 0.45],
  tequila: ['#efe6c2', 0.38],
  orange_liqueur: ['#d9862a', 0.8],
  gin: ['#eaf2ee', 0.3],
  campari: ['#c0101e', 0.9],
  sweet_vermouth: ['#5e1214', 0.9],
  soda_water: ['#e6f1f3', 0.25],
  // Felipe (16/12/2026): "agua tonica nao ta subindo" (faltava aqui, o copo ignorava a dose)
  tonic_water: ['#e4efdc', 0.3],
  licor_cafe: ['#2a140a', 0.95],
  angostura: ['#5a1a0c', 0.9],
  tomato_juice: ['#b3261a', 0.95],
  dry_vermouth: ['#ece3b8', 0.45],
  vodka: ['#f0f4f5', 0.25],
  ginger_beer: ['#d6ae62', 0.75],
  // Felipe (11/12/2026): "o sangue que entrou nao apareceu no copo, deve mostrar o vermelho enchendo o volume"
  blood: ['#7a0610', 0.97],
};
// Enchimento pela receita do pedido (Felipe, 04/12/2026): se o drink leva 1 dose, 1 dose enche
// o copo; se leva 2, cada uma enche metade; uma dose além da receita transborda.
const FULL = 0.9; // copo cheio = 90% da altura interna
const BRIM = 0.97; // transbordando: líquido na boca do copo

function rng(seed: number) {
  let s = seed;
  return () => ((s = (s * 9301 + 49297) % 233280) / 233280);
}

const mats = {
  ice: new THREE.MeshStandardMaterial({ color: '#e6f3f6', roughness: 0.15, transparent: true, opacity: 0.6, depthWrite: false }),
  limeRind: new THREE.MeshStandardMaterial({ color: '#5f8f1e', roughness: 0.5 }),
  limeFlesh: new THREE.MeshStandardMaterial({ color: '#d7e27a', roughness: 0.6, emissive: '#2a3008' }),
  mint: new THREE.MeshStandardMaterial({ color: '#2f6b24', roughness: 0.55, side: THREE.DoubleSide }),
  mintBits: new THREE.MeshStandardMaterial({ color: '#244f1b', roughness: 0.7 }),
  sugar: new THREE.MeshStandardMaterial({ color: '#f4efe4', roughness: 0.9 }),
  foam: new THREE.MeshStandardMaterial({ color: '#f3ead6', roughness: 0.95, transparent: true, opacity: 0.88 }),
};
const geos = {
  cube: new THREE.BoxGeometry(0.022, 0.02, 0.022),
  slice: new THREE.CylinderGeometry(0.017, 0.017, 0.004, 14),
  flesh: new THREE.CylinderGeometry(0.015, 0.015, 0.0045, 14),
  leaf: (() => {
    const g = new THREE.SphereGeometry(0.012, 8, 4);
    g.scale(1, 0.15, 0.55);
    return g;
  })(),
  bit: new THREE.IcosahedronGeometry(0.004, 0),
};

export function glassContents(glass: THREE.Object3D, special: (id: string) => THREE.Object3D | null) {
  const group = new THREE.Group();
  group.name = 'conteudo_do_copo';
  glass.add(group);
  let last = '';

  function clear() {
    for (const c of [...group.children]) {
      c.removeFromParent();
      c.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.isMesh && m.userData.ownGeo) m.geometry.dispose();
        if (m.isMesh && m.userData.ownMat) (m.material as THREE.Material).dispose();
      });
    }
  }

  /** Raio interno do copo na altura `y` (a taça se abre para cima). */
  function radiusAt(type: string, y: number) {
    const s = glassShape(type);
    const f = Math.max(0, Math.min(1, (y - s.bottom) / (s.rim - s.bottom)));
    return s.radius * (type === 'coupe' ? 0.5 + 0.45 * f : 0.9);
  }

  function liquidLayer(type: string, y0: number, y1: number, color: THREE.Color, opacity: number) {
    const geo = new THREE.CylinderGeometry(radiusAt(type, y1), radiusAt(type, y0), Math.max(0.002, y1 - y0), 28);
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.12, transparent: true, opacity, depthWrite: false });
    const m = new THREE.Mesh(geo, mat);
    m.userData.ownGeo = m.userData.ownMat = true;
    m.position.y = (y0 + y1) / 2;
    m.renderOrder = 2;
    group.add(m);
    return m;
  }

  function update(g: GlassState, expected = 2) {
    const key = JSON.stringify(g) + expected;
    if (key === last) return;
    last = key;
    clear();
    if (!g.type) return;
    const s = glassShape(g.type);
    const span = s.rim - s.bottom;
    const r = rng(7 + Object.keys(g.ingredients).length * 13);
    // líquidos, na ordem em que entraram
    const liquids = Object.entries(g.ingredients).filter(([id]) => LIQUIDS[id]);
    const doses = liquids.reduce((n, [, c]) => n + c, 0);
    const full = Math.max(1, expected);
    const overflow = doses > full;
    const top = s.bottom + span * (overflow ? BRIM : FULL * Math.min(1, doses / full));
    let y = s.bottom + 0.002;
    // A bebida é sempre uma mistura homogênea: a cor é a média das doses (Felipe, 04/12/2026:
    // "se colocar 2 liquidos [...] de cores diferentes, o conteudo final deve ser homogeneo").
    if (doses > 0) {
      const color = new THREE.Color(0, 0, 0);
      let opacity = 0;
      // o sangue tinge tudo: pesa 20 vezes na cor (uma dose num copo de vodka já fica vermelho-escuro)
      const tint = (id: string) => (id === 'blood' ? 20 : 1);
      const weight = liquids.reduce((w, [id, n]) => w + n * tint(id), 0);
      for (const [id, n] of liquids) {
        color.add(new THREE.Color(LIQUIDS[id][0]).multiplyScalar((n * tint(id)) / weight));
        opacity += (LIQUIDS[id][1] * n * tint(id)) / weight;
      }
      liquidLayer(g.type, y, top, color, opacity);
    }
    const surface = doses > 0 ? top : s.bottom + 0.01;
    // transbordou: escorre pelo lado de fora e faz uma poça na bancada
    if (overflow) {
      const mix = new THREE.Color(0, 0, 0);
      for (const [id, n] of liquids) mix.add(new THREE.Color(LIQUIDS[id][0]).multiplyScalar(n / doses));
      const wet = new THREE.MeshStandardMaterial({ color: mix.multiplyScalar(0.6), roughness: 0.08, transparent: true, opacity: 0.7, depthWrite: false });
      const puddle = new THREE.Mesh(new THREE.CircleGeometry(s.radius * 1.9, 32), wet);
      puddle.userData.ownGeo = puddle.userData.ownMat = true;
      puddle.rotation.x = -Math.PI / 2;
      puddle.position.y = BASE + 0.0025; // na bancada, 2,5 mm acima (sem disputar a superfície)
      group.add(puddle);
      const outer = radiusAt(g.type, top) / (g.type === 'coupe' ? 0.95 : 0.9) + 0.0025;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        const len = span * (0.35 + r() * 0.4);
        const drip = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0018, len, 6), wet);
        drip.userData.ownGeo = true;
        drip.position.set(Math.cos(a) * outer, top - len / 2, Math.sin(a) * outer);
        group.add(drip);
      }
    }
    // açúcar no fundo até dissolver
    if (g.ingredients.sugar && !(g.stirred || g.muddled || g.shaken)) {
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(radiusAt(g.type, s.bottom) * 0.95, radiusAt(g.type, s.bottom) * 0.95, 0.006, 24), mats.sugar);
      disc.userData.ownGeo = true;
      disc.position.y = s.bottom + 0.004;
      group.add(disc);
    }
    // gelo: 3 cubos por porção
    const cubes = (g.ingredients.ice ?? 0) * 3;
    for (let i = 0; i < cubes; i++) {
      const c = new THREE.Mesh(geos.cube, mats.ice);
      const a = (i / Math.max(1, cubes)) * Math.PI * 2 + r();
      const rad = radiusAt(g.type, surface) * 0.45;
      c.position.set(Math.cos(a) * rad, surface - 0.008 - (i % 2) * 0.012, Math.sin(a) * rad);
      c.rotation.set(r() * 3, r() * 3, r() * 3);
      c.renderOrder = 3;
      group.add(c);
    }
    // limão e hortelã: inteiros boiando, ou amassados no fundo
    const lime = g.ingredients.lime ?? 0;
    const mint = g.ingredients.mint ?? 0;
    if (g.muddled) {
      for (let i = 0; i < lime * 9 + mint * 9; i++) {
        const isMint = i >= lime * 9;
        const b = new THREE.Mesh(geos.bit, isMint ? mats.mintBits : i % 3 ? mats.limeFlesh : mats.limeRind);
        const a = r() * Math.PI * 2;
        const rad = r() * radiusAt(g.type, s.bottom) * 0.8;
        b.position.set(Math.cos(a) * rad, s.bottom + 0.004 + r() * 0.012, Math.sin(a) * rad);
        b.scale.setScalar(0.7 + r() * 0.8);
        group.add(b);
      }
    } else {
      for (let i = 0; i < lime * 2; i++) {
        const slice = new THREE.Group();
        slice.add(new THREE.Mesh(geos.slice, mats.limeRind), new THREE.Mesh(geos.flesh, mats.limeFlesh));
        (slice.children[1] as THREE.Mesh).position.y = 0.0005;
        const a = r() * Math.PI * 2;
        const rad = radiusAt(g.type, surface) * 0.4;
        slice.position.set(Math.cos(a) * rad, doses > 0 ? surface - 0.01 : s.bottom + 0.01 + i * 0.006, Math.sin(a) * rad);
        slice.rotation.set(0.9 + r(), r() * 3, 0.3);
        group.add(slice);
      }
      for (let i = 0; i < mint * 4; i++) {
        const leaf = new THREE.Mesh(geos.leaf, mats.mint);
        const a = r() * Math.PI * 2;
        const rad = radiusAt(g.type, surface) * 0.5;
        leaf.position.set(Math.cos(a) * rad, surface - 0.004, Math.sin(a) * rad);
        leaf.rotation.set((r() - 0.5) * 0.6, r() * 3, (r() - 0.5) * 0.6);
        group.add(leaf);
      }
    }
    // espuma de quem foi batido
    if (g.shaken && doses > 0) {
      const foam = new THREE.Mesh(new THREE.CylinderGeometry(radiusAt(g.type, top), radiusAt(g.type, top), 0.008, 28), mats.foam);
      foam.userData.ownGeo = true;
      foam.position.y = top + 0.004;
      group.add(foam);
    }
    // os bichos, dentro do drink
    // e as partes do corpo (Felipe, 11/12/2026: "o olho e a orelha ao colocar no copo nao estao
    // aparecendo, eles devem aparecer no copo"): boiando na superfície, do tamanho que cabe no copo
    const SIZE: Record<string, number> = { slug_slime: 0.35, eye: 0.55, ear: 0.6, teeth: 0.7, hand: 0.4, heart: 0.45 };
    for (const id of ['cockroach', 'spider', 'slug_slime', 'eye', 'ear', 'teeth', 'hand', 'heart']) {
      if (!g.ingredients[id]) continue;
      const bug = special(id);
      if (!bug) continue;
      bug.traverse((o) => (o.raycast = () => {}));
      bug.position.set(0.006, doses > 0 ? surface - 0.006 : s.bottom + 0.008, -0.004);
      bug.rotation.set(0.25, r() * 6, 0.2);
      // o olho boia com a pupila para cima, um pouco virada para o bartender
      if (id === 'eye') bug.rotation.set(Math.PI / 2 - 0.45, 0, 0);
      bug.scale.multiplyScalar(SIZE[id] ?? 0.8);
      group.add(bug);
    }
  }

  return {
    group,
    update,
    /** Cópia do conteúdo (o cliente leva o drink embora). */
    copy: () => group.clone(true),
  };
}
