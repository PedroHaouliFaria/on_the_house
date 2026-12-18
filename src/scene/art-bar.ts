// O bar Âmbar Noturno do laboratório (src/lab) como cenário do jogo.
// O greybox continua existindo só como colisor invisível da física; tudo o que
// se vê vem dos modelos do Blender (public/models) e do estilo aprovado.
import * as THREE from 'three';
import { loadBarAssets, loadModels, type BarAssets } from '../lab/assets';
import { buildBar } from '../lab/bar';
import { STYLES } from '../lab/styles';
import { QUEST } from '../app/device';
import { mergeStatic } from './merge-static';
import { applyBakedLight, exportForBake, type BakedLight } from './baked-light';
import { ORDER_ORIGIN } from '../domain/menu.js';

/** O tampo do balcão novo fica 8 mm acima do greybox; o bar desce para alinhar. */
export const ART_Y = -0.008;
/** A estante vem 60 cm para perto do bartender: as garrafas ficam ao alcance da mão em VR. */
export const SHELF_SHIFT = -0.6;

export const style = STYLES.ambar;

/**
 * Luz assada (src/scene/baked-light.ts): no Quest sempre; no computador com ?assada.
 * ?tempo-real força a luz em tempo real em qualquer aparelho.
 */
/** Pessoas leves no fundo (aprovado pelo Felipe em 04/12/2026: "ta otimo as leves, pode deixar como padrao"). ?pessoascompletas volta as completas. */
export const LIGHT_PEOPLE = !new URLSearchParams(location.search).has('pessoascompletas');

export const BAKED = (() => {
  const q = new URLSearchParams(location.search);
  if (q.has('tempo-real') || q.has('semjuntar')) return false;
  return q.has('assada') || QUEST;
})();

/**
 * Clientes Máscara, na ordem dos pedidos jogáveis (ORDERS). `seated` = modelo de quadril a
 * 0,46 m (senta na banqueta do balcão). `table` = espera sentado à mesa (índice em
 * tablePeople) e levanta na sua vez; `standing` = a versão em pé que anda até o balcão.
 * Quem não tem mesa entra pela porta dos fundos.
 */
/** `sit`: versão sentada de quem entra pela porta (servido, senta a uma mesa e fica; 11/12/2026). */
const ALL_CUSTOMER_MODELS: { file: string; seated: boolean; table?: number; standing?: string; sit?: string }[] = [
  { file: 'mascara_executivo', seated: false, sit: 'mascara_executivo_sentado' },
  { file: 'mascara_turista', seated: true, table: 0, standing: 'mascara_turista_em_pe' },
  { file: 'mascara_aposentado', seated: true, table: 1, standing: 'mascara_aposentado_em_pe' },
  { file: 'mascara_festeira', seated: false, sit: 'mascara_festeira_sentado' },
  { file: 'mascara_cavalheiro', seated: false, sit: 'mascara_cavalheiro_sentado' },
  { file: 'mascara_universitario', seated: true, table: 2, standing: 'mascara_universitario_em_pe' },
  { file: 'mascara_detetive', seated: false, sit: 'mascara_detetive_sentado' },
  { file: 'mascara_encharcado', seated: false, sit: 'mascara_encharcado_sentado' },
  { file: 'mascara_dama', seated: false, sit: 'mascara_dama_sentado' },
  { file: 'mascara_alongado', seated: false, sit: 'mascara_alongado_sentado' },
  // cliente 11: Desavisada (modelo pronto desde a rua da introdução)
  { file: 'mascara_desavisada', seated: false, sit: 'mascara_desavisada_sentado' },
  // Drinks corporais (pedidos 12 a 16)
  { file: 'mascara_cego', seated: false, sit: 'mascara_cego_sentado' },
  { file: 'mascara_semrosto', seated: false, sit: 'mascara_semrosto_sentado' },
  // Colecionador: personagem novo do João, ainda sem máscara aprovada. Provisório: o modelo do
  // Executivo até o Felipe aprovar o visual dele.
  { file: 'mascara_executivo', seated: false, sit: 'mascara_executivo_sentado' },
  { file: 'mascara_sorridente', seated: false, sit: 'mascara_sorridente_sentado' },
  { file: 'mascara_proprietario', seated: false },
];
/** Na ordem de ORDERS: na rota /demo, só os seis clientes da demo (ORDER_ORIGIN, menu.js). */
export const CUSTOMER_MODELS = ORDER_ORIGIN.map((origin) => ALL_CUSTOMER_MODELS[origin]);

export function mountArtBar(root: THREE.Object3D, scene: THREE.Scene, playableBottles: (x: number, worldZ: number, y: number) => boolean) {
  const bar = buildBar(style, { game: true, shelfShift: SHELF_SHIFT, autoDoor: false }); // a porta só abre quando alguém passa por ela
  bar.root.position.y = ART_Y;
  root.add(bar.root);
  // Mesmas luzes de base do laboratório.
  const ambient = new THREE.AmbientLight(style.light.ambient[0], style.light.ambient[1]);
  const hemi = new THREE.HemisphereLight(style.light.hemi[0], style.light.hemi[1], style.light.hemi[2]);
  root.add(ambient, hemi);
  scene.background = new THREE.Color(style.background);
  scene.fog = new THREE.FogExp2(style.fog.color, style.fog.density);

  // Esconde as garrafas decorativas que ocupariam o lugar das garrafas jogáveis.
  const p = new THREE.Vector3();
  bar.root.updateMatrixWorld(true);
  for (const g of bar.shelfBottles) {
    root.worldToLocal(g.getWorldPosition(p));
    if (playableBottles(p.x, p.z, p.y)) g.visible = false;
  }

  let loaded: BarAssets | null = null;
  let mergeReport = { before: 0, after: 0 };
  let baked: BakedLight | null = null;
  const ready: Promise<BarAssets> = loadBarAssets().then(async (assets) => {
    bar.applyAssets(assets);
    loaded = assets;
    if (BAKED) {
      baked = await applyBakedLight(bar.root, import.meta.env.BASE_URL + 'models/luz/bar_luz');
      if (baked.ok) {
        // A luz do salão já está na textura: em tempo real só ficam as luminárias do balcão
        // e o spot do piano, que iluminam o que se mexe (pessoas, copos, garrafas, mãos).
        const keep = new Set<THREE.Object3D>([...bar.pendantLights]);
        bar.root.traverse((o) => {
          const l = o as THREE.Light;
          if (!l.isLight) return;
          if ((l as THREE.SpotLight).isSpotLight) keep.add(l); // piano e porta
          if (!keep.has(l)) l.userData.bakedOff = true;
        });
      }
    }
    // Tudo o que é fixo vira poucas malhas (uma por material): ~10x menos chamadas de desenho.
    if (!new URLSearchParams(location.search).has('semjuntar')) mergeReport = mergeStatic(bar.root);
    return assets;
  });

  // Pianista de porcelana (estilo Máscara), de costas no banco do piano.
  // Pessoa parada: junta as peças de mesmo material (o pianista tem 11 peças de fraque).
  // Visual idêntico, menos chamadas de desenho.
  const compact = (person: THREE.Object3D) => {
    const flag = person.userData.dynamic;
    person.userData.dynamic = false;
    person.updateMatrixWorld(true);
    mergeStatic(person);
    person.userData.dynamic = flag;
  };
  // Quem fica longe do balcão (mesas e pianista) pode usar a versão leve (~14 mil triângulos
  // em vez de ~70 mil; art/blender/build_mascaras_leves.py). Quem vem ao balcão é sempre completo.
  const far = (file: string) => (LIGHT_PEOPLE ? file + '_leve' : file);
  const pianistLoaded = loadModels([far('mascara_pianista')]).then(([pianist]) => {
    const f = bar.pianistFigure;
    pianist.userData.person = true; // vira para encarar o bartender (cena do contrato)
    pianist.position.copy(f.position);
    pianist.rotation.copy(f.rotation);
    f.visible = false;
    pianist.userData.dynamic = true; // pessoa: fica fora da junção e da luz assada
    f.parent!.add(pianist);
    compact(pianist);
  });

  // Pessoas sentadas às mesas: os clientes sentados esperam ali até a vez deles.
  const tablePeople: THREE.Object3D[] = [];
  const seatedLoaded = loadModels(['mascara_turista', 'mascara_aposentado', 'mascara_universitario'].map(far)).then((models) => {
    bar.tableFigures.forEach((f, i) => {
      const person = models[i];
      f.visible = false;
      if (!person) return;
      person.position.copy(f.position);
      person.rotation.copy(f.rotation);
      person.userData.dynamic = true; // aparece e some conforme o pedido
      person.userData.person = true;
      f.parent!.add(person);
      compact(person);
      tablePeople.push(person);
    });
    return models;
  });

  // ---- Luz: igual ao laboratório, no computador e no Quest ----
  // Regra do Felipe (26/11/2026): atmosfera é o mais importante; luz e som não entram em economia.
  // Todas as luzes, sombras e o vidro âmbar ficam nos dois. No Quest só o mapa de sombra fica
  // menor (512 px): mesma luz e mesmas sombras, com borda um pouco mais macia.
  // O perfil 'leve' (?leve) existe só para os ensaios no simulador sem GPU.
  let quality: 'alta' | 'vr' | 'leve' = 'alta';
  // Sombras em rodízio: redesenhar os 4 mapas em todo quadro era a maior parte dos desenhos
  // (cada luz pontual desenha a cena 6 vezes). Cada quadro atualiza um mapa só; as luzes e as
  // sombras são as mesmas, e a sombra do que se mexe acompanha a cada 4 quadros.
  const shadowLights: THREE.Light[] = [];
  let shadowTurn = 0;
  function applyQuality(gl: THREE.WebGLRenderer) {
    // Com luz assada as sombras e o vidro com refração saem (o Felipe aprovou: o que importa
    // é a atmosfera, não a qualidade dos objetos).
    const light = quality === 'leve' || (BAKED && baked?.ok === true);
    gl.shadowMap.enabled = !light;
    shadowLights.length = 0;
    bar.root.traverse((o) => {
      const l = o as THREE.Light;
      if (l.isLight) {
        l.userData.castShadow ??= l.castShadow;
        l.castShadow = light ? false : l.userData.castShadow;
        l.visible = !l.userData.bakedOff;
        const shadow = (l as THREE.PointLight).shadow;
        if (shadow && l.castShadow) {
          shadowLights.push(l);
          shadow.autoUpdate = false;
          shadow.needsUpdate = true; // o primeiro quadro desenha todos
          const size = 1024; // mesma sombra no computador e no Quest
          if (shadow.mapSize.x !== size) {
            shadow.mapSize.set(size, size);
            shadow.map?.dispose();
            shadow.map = null;
          }
        }
        return;
      }
      const mesh = o as THREE.Mesh;
      if (!mesh.isMesh) return;
      mesh.userData.castShadow ??= mesh.castShadow;
      mesh.castShadow = light ? false : mesh.userData.castShadow;
      for (const m of (Array.isArray(mesh.material) ? mesh.material : [mesh.material]) as THREE.MeshPhysicalMaterial[]) {
        if (!m.isMeshPhysicalMaterial) continue;
        m.userData.transmission ??= m.transmission;
        m.userData.opacity ??= m.opacity;
        if (!m.userData.transmission) continue;
        m.transmission = light ? 0 : m.userData.transmission;
        m.opacity = light ? 0.55 : m.userData.opacity;
        m.needsUpdate = true;
      }
    });
  }

  // Luzes que a falha de energia apaga (setPower): todas as do bar mais a ambiente e a do céu.
  let power = 1;
  let powered = false;
  let actGain = 1;
  let lights: THREE.Light[] | null = null;
  const powerLights = () => {
    if (lights) return lights;
    const list: THREE.Light[] = [ambient, hemi];
    bar.root.traverse((o) => {
      if ((o as THREE.Light).isLight) list.push(o as THREE.Light);
    });
    if (loaded) lights = list; // só guarda depois que o bar está completo
    return list;
  };

  return {
    bar,
    ready,
    /** Um mapa de sombra por quadro (chamado antes de desenhar). */
    stepShadows() {
      if (!shadowLights.length) return;
      shadowTurn = (shadowTurn + 1) % shadowLights.length;
      (shadowLights[shadowTurn] as THREE.PointLight).shadow.needsUpdate = true;
    },
    /** Troca o perfil de desempenho (o jogo chama ao entrar e sair do VR). */
    setQuality(mode: 'alta' | 'vr' | 'leve', gl: THREE.WebGLRenderer) {
      quality = mode;
      applyQuality(gl);
      ready.then(() => applyQuality(gl));
    },
    seatedLoaded,
    pianistLoaded,
    tablePeople,
    merged: () => mergeReport,
    /** Banqueta extra para o cliente sentado no balcão (null até os modelos carregarem). */
    stool: () => loaded?.models.banqueta?.clone() ?? null,
    /** Atos: a luz do salão vai sumindo e as lâmpadas tremem mais. */
    /** Luz assada ativa? (diagnóstico) */
    baked: () => baked,
    /** Exporta o bar para assar a luz no Blender (scripts/export-bake.js). */
    exportBake: () => exportForBake(bar.root, [ambient, hemi]),
    setAct(act: number) {
      actGain = act >= 3 ? 0.8 : act === 2 ? 0.9 : 1;
      baked?.setGain(actGain * power);
      ambient.intensity = style.light.ambient[1] * (act >= 3 ? 0.55 : act === 2 ? 0.8 : 1);
      hemi.intensity = style.light.hemi[2] * (act >= 3 ? 0.6 : act === 2 ? 0.85 : 1);
      ambient.userData.unpowered = ambient.intensity; // setPower aplica o fator por cima
      hemi.userData.unpowered = hemi.intensity;
      (scene.fog as THREE.FogExp2).density = style.fog.density * (act >= 3 ? 1.35 : act === 2 ? 1.15 : 1);
    },
    /**
     * Força da luz do bar inteiro, 0..1 (1 = normal). As conversas estranhas (Bloody Mary, Cego)
     * fazem as luzes falharem: luminárias do salão, a luz sobre o balcão, a assada e a ambiente.
     */
    setPower(k: number) {
      power = Math.max(0, k);
    },
    update(t: number, dt: number) {
      // Desfaz o fator do quadro anterior, deixa o bar animar (as lâmpadas tremem) e aplica o novo.
      if (powered) for (const l of powerLights()) l.intensity = l.userData.unpowered ?? l.intensity;
      bar.update(t, dt);
      if (power === 1 && !powered) return;
      for (const l of powerLights()) {
        l.userData.unpowered = l.intensity;
        l.intensity *= power;
      }
      baked?.setGain(actGain * power);
      powered = power !== 1;
    },
  };
}
