import * as T from 'three';
import { corpoVR } from './corpo';
import { customer, box, cylinder, group, sign } from '../scene/blockout';
import type { Vec3 } from '../scene/blockout';
import { toolDrawer } from '../scene/tool-drawer';
import type { Item, Target } from '../scene/types';
import { agir, bloodyMaryClassico, novaRodada, pedidos } from './rodada.js';

if (import.meta.env.DEV && new URLSearchParams(location.search).has('xr-emulate')) {
  await (await import('../dev/xr-emulate')).installQuestEmulator();
}

type Side = 'esquerda' | 'direita';
const sides: Side[] = ['esquerda', 'direita'];
let round = novaRodada();
const effects = () => round.efeitos as Partial<Record<string, Side>>;
let desktop: Side = 'direita';
const scene = new T.Scene();
scene.background = new T.Color('#1e322e');
const renderer = new T.WebGLRenderer({ antialias: true });
renderer.xr.enabled = true;
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
const main = document.querySelector('main')!;
main.append(renderer.domElement);
const camera = new T.PerspectiveCamera(55, 1, 0.04, 30);
const desktopEyes = new T.Vector3(0, 1.6, .12);
camera.position.copy(desktopEyes);
const resize = () => {
  if (renderer.xr.isPresenting) return;
  const { clientWidth: w, clientHeight: h } = main;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;

  camera.updateProjectionMatrix();
};
new ResizeObserver(resize).observe(main);
scene.add(new T.HemisphereLight(0xfff5de, 0x8a9c96, 2.8));
const key = new T.DirectionalLight(0xffe7bb, 2);
key.position.set(-2, 4, 2);
scene.add(key);
box(scene, [0,-.05,0], [9,.1,9], '#4d4336');
box(scene, [0,.77,-1.05], [2.3,.13,.6], '#815937');
const body = corpoVR(scene);
const rack = group(scene);
let placeRack = true;
const cup = cylinder(scene,[0,.93,-.88],.077,.17,'#9da6a0');
const contents = cylinder(scene,[0,1.018,-.88],.069,.01,'#ba644d');
const board = sign(scene,[0,1.98,-1.38],1.58,.39);
const dama = group(scene,[0,0,-1.85]);
const mostrarCliente = customer(dama,group(dama));

const livro = group(scene,[-.56,.94,-.91]);
livro.rotation.x = -.6;
box(livro,[0,0,0],[.55,.28,.025],'#664533');
const papel = {bg:'#efe2bf',ink:'#34271d',accent:'#81542e',font:.14};
sign(livro,[-.133,0,.016],.26,.264,{...papel,lines:['Bloody Mary', ...bloodyMaryClassico]});
sign(livro,[.133,0,.016],.26,.264,{...papel,lines:['Preparo','Monte diretamente no copo.']});
const targets: T.Object3D[] = [];
type Action = (s: Side) => void;
const actions = new Map<T.Object3D,Action>();
function button(at: Vec3, width: number, height: number, action: Action) {
  const panel = sign(scene,at,width,height);
  targets.push(panel.mesh);
  actions.set(panel.mesh,action);
  return panel;
}
function label(panel: ReturnType<typeof sign>, title: string, active = false) {
  panel.print({lines:[title],center:true,font:.32,bg:active?'#416854':'#293d36'});
}
let note = '';
function act(side: Side, action: string, value = '') {
  const ok = agir(round,side,action,value);
  note = ok ? '' : action === 'selo' ? 'Confira a ferramenta e escolha o lado oposto à mão que segura a faca para obter a mão inteira.' : 'Confira as doses e a etapa do pedido.';
  if (effects()['Mão inteira'] === desktop) desktop = desktop === 'direita' ? 'esquerda' : 'direita';
  if (ok) tone();
  refresh();
  return ok;
}

const items = new Map<string,Item>();
const makeTarget: Target = (id,name,at,held=false) => {
  const obj = group(scene,at);
  obj.name = id;
  items.set(id,{id,name,obj,held,home:obj.position.clone()});
  return obj;
};
toolDrawer(makeTarget,items);
items.get('drawer')!.obj.visible = false;
const syringe = makeTarget('syringe','Seringa',[0,0,0],true);
cylinder(syringe,[0,0,0],.023,.10,'#bbdbd6').rotation.z = Math.PI / 2;
box(syringe,[-.067,0,0],[.05,.012,.012],'#9aa5a0');
box(syringe,[-.092,0,0],[.012,.047,.037],'#9aa5a0');
box(syringe,[.066,0,0],[.033,.009,.009],'#d0d7d3');
const sampleSyringe = syringe.clone();
cylinder(sampleSyringe,[.012,0,0],.025,.064,'#ad333f').rotation.z = Math.PI / 2;
const ingredient = group(scene);
const piece = new T.Mesh(new T.SphereGeometry(.046,16,12),new T.MeshStandardMaterial({color:'#bb8177'}));
const heart = group(ingredient);
for (const x of [-.022,.022]) {
  const lobe = new T.Mesh(new T.SphereGeometry(.032,16,12),new T.MeshStandardMaterial({color:'#a93848'}));
  lobe.position.set(x,.014,0);
  heart.add(lobe);
}
const heartBase = new T.Mesh(new T.ConeGeometry(.046,.071,20),new T.MeshStandardMaterial({color:'#a93848'}));
heartBase.rotation.z = Math.PI;
heartBase.position.y = -.019;
heart.add(heartBase);
ingredient.add(piece,sampleSyringe);
targets.push(ingredient,cup);
actions.set(ingredient,side=>act(side,'pegar-ingrediente'));
actions.set(cup,side=>{ if (!renderer.xr.isPresenting) act(side,'depositar-ingrediente'); });
const ingredientSpot = new T.Vector3(.04,.9,-.67);
box(scene,[.04,.825,-.72],[.21,.025,.21],'#5c7164');
const gripPoint = new T.Vector3();
const toolItems = [...items.values()].filter(item=>item.held);
toolItems.forEach((item,i)=>{
  const x = -.83;
  const y = 1.52 - .17*i;
  item.home.set(x,y+.057,-1.03);
  item.obj.rotation.x = .7;
  const select: Action = side => act(side,round.ferramentas[side] === item.name ? 'guardar':'pegar',item.name);
  targets.push(item.obj);
  actions.set(item.obj,select);
  const panel=button([x,y-.02,-1.04],.33,.085,select);
  panel.mesh.userData.toolTarget = true;
  panel.mesh.userData.toolName = item.name;
  item.obj.userData.toolTarget = true;
  label(panel,item.name);
});
const sidePicker = document.querySelector<HTMLElement>('#sides')!;
for (const side of sides) {
  sidePicker.querySelector<HTMLButtonElement>('[data-side="'+side+'"]')!.onclick = ()=>act(desktop,'selo',side);
}
const reply = button([0,1.39,-1.06],.79,.13,s=>act(s,'avisar-falta'));
label(reply,'Estamos sem suco de tomate.');
const abrirPeito = button([0,1.39,-1.06],.79,.13,s=>act(s,'abrir-peito'));
label(abrirPeito,'Usar a faca no peito');
const doses = Array.from({length:4},(_,i)=>button([.74,1.59-i*.143,-1.08],.51,.12,hand=>{
  const value = pedidos[round.indice]?.bases[i];
  if (value) act(hand,'dose',value);
}));
const prep = button([-.24,.94,-.80],.29,.12,s=>act(s,'preparar'));
const serve = button([.25,.94,-.80],.29,.12,s=>act(s,'servir'));
label(serve,'Servir');
const restart = button([.78,.9,-1.04],.32,.09,()=>reset());
label(restart,'Reiniciar');
const handButton = document.querySelector<HTMLButtonElement>('#hand')!;
function reset() {
  landing = false;
  round = novaRodada();
  desktop = 'direita';
  note = '';
  refresh();
}
document.querySelector('#reset')!.addEventListener('click',reset);
handButton.onclick = () => {
  if (!effects()['Mão inteira']) desktop = desktop === 'direita'?'esquerda':'direita';
  refresh();
};

const ray = new T.Raycaster();
function invoke(side: Side) {
  if (effects()['Mão inteira'] === side) return;
  const hits = ray.intersectObjects(targets.filter(o=>o.visible && o.parent===scene && (o!==cup || !renderer.xr.isPresenting && round.ingrediente===side)),true);
  for (const hit of hits) {
    let obj: T.Object3D | null = hit.object;
    while (obj && !actions.has(obj)) obj = obj.parent;
    if (obj && renderer.xr.isPresenting && obj.userData.toolTarget) return;
    if (obj) { actions.get(obj)!(side); break; }
  }
}
const look = new T.Euler(-.14,0,0,'YXZ');
const desiredLook = new T.Quaternion().setFromEuler(look);
camera.quaternion.copy(desiredLook);
const canvas = renderer.domElement;
let drag: {id:number; x:number; y:number; yaw:number; pitch:number; moved:boolean} | undefined;
canvas.onpointerdown = e=>{
  if (renderer.xr.isPresenting || e.button!==0 || drag) return;
  drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:look.y,pitch:look.x,moved:false};
  canvas.setPointerCapture(e.pointerId);
};
canvas.onpointermove = e=>{
  if (!drag || drag.id!==e.pointerId) return;
  const dx=e.clientX-drag.x, dy=e.clientY-drag.y;
  if (!drag.moved && Math.hypot(dx,dy)<4) return;
  drag.moved=true;
  look.y=drag.yaw-dx*.005;
  look.x=T.MathUtils.clamp(drag.pitch-dy*.005,-1.51,1.4);
  desiredLook.setFromEuler(look);
};
canvas.onpointerup = e=>{
  if (!drag || drag.id!==e.pointerId) return;
  const click=!drag.moved;
  drag=undefined;
  if (!click || renderer.xr.isPresenting) return;
  const rect=canvas.getBoundingClientRect();
  ray.setFromCamera(new T.Vector2((e.clientX-rect.left)/rect.width*2-1,1-(e.clientY-rect.top)/rect.height*2),camera);
  invoke(desktop);
};
canvas.onlostpointercapture=()=>{drag=undefined;};
const desktopPose = group(scene);
desktopPose.position.copy(desktopEyes);
const desktopGrips = sides.map((_,i)=>{
  const grip=group(desktopPose,[i ? .21 : -.21,-.23,-.38]);
  box(grip,[0,0,0],[.075,.07,.12],'#cb9e81');
  return grip;
});
const controls = [0,1].map(i=>{
  const pointer = renderer.xr.getController(i);
  scene.add(pointer);
  const grip = renderer.xr.getControllerGrip(i);
  scene.add(grip);
  const model = group(grip);
  box(model,[0,0,.02],[.07,.075,.12],'#cb9e81');
  const beam = box(pointer,[0,0,-.68],[.003,.003,1.35],'#edd098');
  beam.material = new T.MeshBasicMaterial({color:0xdbc38a});
  const control = { pointer, grip, beam, model, side: null as Side|null };
  pointer.addEventListener('connected',e=>{
    control.side = e.data.handedness === 'left' ? 'esquerda' : e.data.handedness === 'right' ? 'direita' : null;
    refresh();
  });
  pointer.addEventListener('disconnected',()=>{
    if (control.side) {
      if (round.ingrediente === control.side) agir(round,control.side,'soltar-ingrediente');
      round.ferramentas[control.side]='';
    }
    control.side=null; body.clear(); refresh();
  });
  pointer.addEventListener('squeezestart',()=>{
    const side=control.side;
    if (!side || !grip.visible || effects()['Mão inteira']===side || round.ferramentas[side]) return;
    const pos=grip.getWorldPosition(gripPoint);
    const ingredientAvailable = round.ingrediente === 'peito' || (!landing && round.ingrediente === 'bancada');
    if (ingredientAvailable && pos.distanceTo(ingredient.getWorldPosition(new T.Vector3())) < .13) {
      act(side,'pegar-ingrediente');
      return;
    }
    let nearest: Item|undefined, range=.10;
    for (const item of toolItems) {
      if (item.obj.parent!==rack || !item.obj.visible) continue;
      const d=item.obj.getWorldPosition(new T.Vector3()).distanceTo(pos);
      if (d<range) { nearest=item; range=d; }
    }
    if (nearest) act(side,'pegar',nearest.name);
  });
  pointer.addEventListener('squeezeend',()=>{
    const side = control.side;
    if (!side) return;
    if (round.ingrediente === side) {
      const mouth = cup.position;
      const pos = ingredient.getWorldPosition(gripPoint);
      const overCup = Math.hypot(pos.x-mouth.x,pos.z-mouth.z) < .14 && pos.y >= 1 && pos.y <= 1.29;
      act(side,overCup ? 'depositar-ingrediente' : 'soltar-ingrediente');
    } else if (round.ferramentas[side]) act(side,'guardar');
  });
  pointer.addEventListener('selectstart',()=>{
    if (!control.side) return;
    pointer.updateWorldMatrix(true,false);
    ray.ray.origin.setFromMatrixPosition(pointer.matrixWorld);
    ray.ray.direction.set(0,0,-1).transformDirection(pointer.matrixWorld);
    invoke(control.side);
  });
  return control;
});

let ctx: AudioContext | undefined;
let gains: GainNode[] = [];
function tone() {
  ctx ??= new AudioContext();
  void ctx.resume();
  if (!gains.length) {
    const stereo = ctx.createChannelMerger(2);
    stereo.connect(ctx.destination);
    gains = sides.map((_,i)=>{
      const gain = ctx!.createGain();
      gain.connect(stereo,0,i);
      return gain;
    });
  }
  const now = ctx.currentTime;
  gains.forEach((gain,i)=>{
    gain.gain.value = effects()['Orelha'] === sides[i] ? 0 : .06;
    const osc = ctx!.createOscillator(), env = ctx!.createGain();
    osc.frequency.value = i ? 440 : 330;
    env.gain.setValueAtTime(.6,now);
    env.gain.exponentialRampToValueAtTime(.001,now+.22);
    osc.connect(env).connect(gain);
    osc.start(); osc.stop(now+.23);
  });
}

function refresh() {
  const p = pedidos[round.indice];
  const fx = effects();
  const xr = renderer.xr.isPresenting;
  const primeiro = round.indice===0;
  const conversa = primeiro && !round.substituicaoPedida;
  mostrarCliente([4,2,7,3,5,8][round.indice] ?? 0,!!p);
  const final = p?.parte==='Coração';
  const chestOpen = round.ingrediente === 'peito';
  const knifeHeld = sides.some(side=>round.ferramentas[side]==='Faca');
  abrirPeito.mesh.visible = !xr && final && !fx.Coração && !chestOpen && knifeHeld;
  reply.mesh.visible = conversa;
  rack.visible = xr;
  sidePicker.hidden = final || conversa || xr || !p || !!fx[p.parte] || round.ferramentas[desktop]!==p.ferramenta;
  for (const side of sides) {
    sidePicker.querySelector<HTMLButtonElement>('[data-side="'+side+'"]')!.disabled = p?.parte==='Mão inteira' && side===desktop;
  }
  for (const obj of targets) if (obj.userData.toolTarget && !toolItems.some(t=>t.obj===obj)) obj.visible=!xr && (obj.userData.toolName !== 'Seringa' || p?.parte === 'Sangue' && !fx.Sangue);

  contents.visible = round.doses.length > 0;
  contents.scale.y = 1 + round.doses.length*.35;
  sides.forEach((s,i)=>{
    desktopGrips[i].visible = fx['Mão inteira'] !== s;
  });
  handButton.textContent = 'Mão '+desktop;
  handButton.disabled = !!fx['Mão inteira'];
  for (const c of controls) c.beam.visible = c.model.visible = !!c.side && fx['Mão inteira'] !== c.side;
  desktopPose.visible = !renderer.xr.isPresenting;
  for (const item of toolItems) {
    const owner = sides.find(s=>round.ferramentas[s] === item.name);
    const grip = owner && (renderer.xr.isPresenting ? controls.find(c=>c.side===owner)?.model : desktopGrips[sides.indexOf(owner)]);
    (grip || (xr ? rack : scene)).add(item.obj);
    item.obj.visible = (!owner || !!grip) && (item.name !== 'Seringa' || p?.parte === 'Sangue' && !fx.Sangue);
    item.obj.position.copy(grip ? new T.Vector3(0,0,-.08) : item.home);
    if (xr && !grip) item.obj.position.set((toolItems.indexOf(item)-1)*.19,0,0);
    item.obj.rotation.set(grip ? .3 : .7,grip ? 1.57 : 0,0);
  }
  const holder = sides.find(side=>round.ingrediente===side);
  const sampleGrip = holder && (xr ? controls.find(c=>c.side===holder)?.model : desktopGrips[sides.indexOf(holder)]);
  (sampleGrip || scene).add(ingredient);
  if (sampleGrip) ingredient.position.set(0,0,-.08);
  else if (xr && chestOpen) body.chestPosition(ingredient.position);
  else if (!landing || round.ingrediente !== 'bancada') ingredient.position.copy(ingredientSpot);
  ingredient.visible = !!round.ingrediente;
  sampleSyringe.visible = p?.parte === 'Sangue';
  heart.visible = final;
  piece.visible = !sampleSyringe.visible && !heart.visible;
  const shapes = { Olho: ['#e4dbce', 1, 1, 1], Orelha: ['#c6877a', .62, 1.23, .42], 'Mão inteira': ['#b77a6c', 1, 1.48, .55], Dentes: ['#e1d6b7', 1.3, .62, .65] } as const;
  const style = shapes[p?.parte as keyof typeof shapes];
  if (style) {
    piece.material.color.set(style[0]);
    piece.scale.set(style[1],style[2],style[3]);
  }
  doses.forEach((panel,i)=>{
    const base = p?.bases[i];
    panel.mesh.visible = !conversa && !!base;
    if (base) label(panel,base,round.doses.includes(base));
  });
  prep.mesh.visible = serve.mesh.visible = !conversa && !!p;
  if (p) label(prep,p.preparo,round.preparado);
  let instruction = 'Selecione as doses, o preparo e depois Servir.';
  if (p && !fx[p.parte]) {
    const owner = sides.find(s=>round.ferramentas[s]===p.ferramenta);
    instruction = owner ? p.ferramenta+' na mão '+owner+'. Escolha o lado do seu corpo.' : 'Pegue '+p.ferramenta.toLowerCase()+' e escolha o lado do seu corpo.';
  }
  if (xr && p && !fx[p.parte]) instruction = round.ferramentas.esquerda===p.ferramenta || round.ferramentas.direita===p.ferramenta
    ? (p.parte === 'Orelha' ? 'Com a faca virtual na mão, leve o controle ao lado da cabeça, mantendo um espaço do headset.' : 'Aproxime a ferramenta do marcador no seu corpo virtual.')
    : 'Segure o botão lateral junto à ferramenta na bandeja à sua frente: '+p.ferramenta+'.';
  if (xr && p?.parte === 'Sangue' && sides.some(side=>round.ferramentas[side]==='Seringa'))
    instruction = 'Encoste a seringa virtual no tronco ou em um braço do avatar.';
  if (round.ingrediente === 'bancada') instruction = xr
    ? 'Pegue o ingrediente na bancada com o botão lateral.'
    : 'Clique no ingrediente na bancada para pegar.';
  else if (holder) instruction = xr
    ? 'Leve o ingrediente até a boca do copo e solte o botão lateral.'
    : 'Clique no copo para colocar o ingrediente.';
  if (final && !fx.Coração) {
    if (chestOpen) instruction = xr ? 'Pegue o coração no peito do avatar com o botão lateral.' : 'Clique no coração para pegar.';
    else if (!knifeHeld) instruction = 'Quero a Última Batida. Com o seu coração. Pegue a faca.';
    else instruction = xr ? 'Aproxime a faca virtual do marcador no peito do avatar.' : 'Clique em Usar a faca no peito.';
  }
  const lines = conversa ? ['Dama Pálida','Um Bloody Mary, por favor.'] : p ? [p.numero+' · '+p.cliente+' — '+p.nome+' · '+p.parte, ...(primeiro ? ['Dama Pálida: Então use sangue no lugar do suco de tomate.'] : []), note || instruction,'No copo: '+(round.doses.join(' · ') || 'vazio')] : ['Fim do turno','O Proprietário bebe. Seu coração dá a última batida. Você morreu.'];
  board.print({lines,font:.135,bg:'#1c322f'});
  document.querySelector('#status')!.textContent = lines.join(' ');
}

// Camada no espaço de projeção: a câmera de cada olho recebe seu próprio estado.
const veilMat = new T.ShaderMaterial({
  transparent:true, depthWrite:false, depthTest:false,
  uniforms:{ blood:{value:0}, blind:{value:0}, edge:{value:0}, teeth:{value:0} },
  vertexShader:'varying vec2 pos; void main(){pos=position.xy;gl_Position=vec4(position.xy,0.,1.);}',
  fragmentShader:`varying vec2 pos; uniform float blood,blind,edge,teeth;
    void main() {
      float mask=max(blind,step(.78,pos.x*edge));
      float rim=teeth*smoothstep(.46,1.08,length(pos));
      float red=blood*(1.-rim)*(1.-mask);
      float opacity=max(mask,rim+red);
      gl_FragColor=vec4(vec3(.48,.012,.015)*red/max(opacity,.001),opacity);
    }`
});
const veil = new T.Mesh(new T.PlaneGeometry(2,2),veilMat);
veil.frustumCulled = false;
veil.renderOrder = 100;
veil.onBeforeRender = (_r,_s,eye)=>{
  const side = effects().Olho;
  const xr = renderer.xr.isPresenting;
  veilMat.uniforms.blood.value = effects().Sangue ? .085 : 0;
  veilMat.uniforms.teeth.value = xr ? teethVeil : 0;
  veilMat.uniforms.edge.value = side && !xr ? (side==='esquerda'?-1:1) : 0;
  veilMat.uniforms.blind.value = xr && side && renderer.xr.getCamera().cameras[sides.indexOf(side)]===eye ? 1 : 0;
  veilMat.uniformsNeedUpdate = true;
};
scene.add(veil);

const vr = document.querySelector<HTMLButtonElement>('#vr')!;
vr.onclick = async()=>{
  try {
    if (!navigator.xr) throw Error('Abra em HTTPS no navegador do headset.');
    const session = await navigator.xr.requestSession('immersive-vr',{optionalFeatures:['local-floor']});
    await renderer.xr.setSession(session);
  } catch(e) { vr.textContent = e instanceof Error ? e.message : 'VR indisponível'; }
};
box(rack,[0,-.026,0],[.58,.025,.19],'#78583f');
toolItems.forEach((item,i)=>label(sign(rack,[(i-1)*.19,-.054,.10],.16,.052),item.name));
renderer.xr.addEventListener('sessionstart',()=>{placeRack=true; body.clear(); refresh();});
renderer.xr.addEventListener('sessionend',()=>{
  camera.position.copy(desktopEyes);
  camera.quaternion.copy(desiredLook);
  camera.fov=55;
  body.clear();
  landing = false;
  for (const side of sides) if (round.ingrediente === side) agir(round,side,'soltar-ingrediente');
  refresh();
  resize();
});
const headsetPose = new T.Object3D();
let previous = 0;
let landing = false;
const previousHead = new T.Quaternion();
let headTracked = false;
let teethVeil = 0;

function updateTeethEffect(tracked: boolean, dt: number) {
  const active = tracked && Boolean(effects().Dentes);
  if (!active) {
    headTracked = false;
    teethVeil = 0;
    return;
  }
  // A resposta visual acompanha a velocidade do olhar. A pose estereoscópica
  // continua vindo do headset, como nos demais quadros.
  const turn = headTracked && dt > 0 ? previousHead.angleTo(headsetPose.quaternion) / dt : 0;
  previousHead.copy(headsetPose.quaternion);
  headTracked = true;
  const target = .24 + .48 * T.MathUtils.clamp(turn / 2,0,1);
  teethVeil = T.MathUtils.lerp(teethVeil,target,1-Math.exp(-dt*12));
}
refresh();
resize();
renderer.setAnimationLoop((time,frame)=>{
  const dt = Math.min(.1,(time-previous)/1000);
  previous=time;
  if (renderer.xr.isPresenting) {
    const reference = renderer.xr.getReferenceSpace();
    const tracking = frame && reference && frame.getViewerPose(reference);
    if (tracking) {
      headsetPose.position.copy(tracking.transform.position);
      headsetPose.quaternion.copy(tracking.transform.orientation);
      if (placeRack) {
        const yaw = new T.Euler().setFromQuaternion(headsetPose.quaternion,'YXZ').y;
        rack.rotation.y = yaw;
        rack.position.set(0,-.47,-.39).applyQuaternion(rack.quaternion).add(headsetPose.position);
        placeRack=false;
      }
      const p=pedidos[round.indice], fx=effects();
      const hand=(s:Side)=>controls.find(c=>c.side===s && c.grip.visible && fx['Mão inteira']!==s)?.grip;
      const owner=sides.find(s=>hand(s) && p && round.ferramentas[s]===p.ferramenta);
      const tool=owner ? toolItems.find(t=>t.name===round.ferramentas[owner])?.obj : undefined;
      const canExtract = p?.ferramenta && (round.indice!==0 || round.substituicaoPedida) && !fx[p.parte] && !round.ingrediente;
      const side=body.frame(headsetPose,{esquerda:hand('esquerda'),direita:hand('direita')},canExtract ? p.parte : '',!!fx.Sangue,owner,tool,dt,round.ingrediente === 'peito' || !!fx.Coração);
      if (round.ingrediente === 'peito') body.chestPosition(ingredient.position);
      if (owner && side && tool) {
        if (p.parte === 'Coração') act(owner,'abrir-peito');
        else {
          const extractedAt = tool.getWorldPosition(new T.Vector3());
          if (act(owner,'selo',side) && round.ingrediente === 'bancada') {
            // A peça sai da região do avatar e cai até o apoio na bancada.
            ingredient.position.copy(extractedAt);
            landing = true;
          }
        }
      }
    }
    if (!tracking) body.clear();
    updateTeethEffect(Boolean(tracking), dt);
  } else {
    updateTeethEffect(false, dt);
    camera.quaternion.slerp(desiredLook,1-Math.exp(-dt*(effects().Dentes?2:40)));
    desktopPose.rotation.y=new T.Euler().setFromQuaternion(camera.quaternion,'YXZ').y;
    body.frame(camera,{
      esquerda:desktopGrips[0].visible ? desktopGrips[0] : undefined,
      direita:desktopGrips[1].visible ? desktopGrips[1] : undefined
    },'',!!effects().Sangue,undefined,undefined,dt,round.ingrediente === 'peito' || !!effects().Coração);
  }
  if (landing) {
    if (round.ingrediente !== 'bancada') landing = false;
    else {
      ingredient.position.lerp(ingredientSpot,1-Math.exp(-dt*11));
      if (ingredient.position.distanceTo(ingredientSpot) < .01) {
        ingredient.position.copy(ingredientSpot);
        landing = false;
      }
    }
  }
  renderer.render(scene,camera);
});
