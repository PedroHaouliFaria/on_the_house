import * as T from 'three';
import { box, group, sphere } from '../scene/blockout';

type Side = 'esquerda' | 'direita';
type Hands = Record<Side, T.Object3D | undefined>;
const sides: Side[] = ['esquerda', 'direita'];
const up = new T.Vector3(0,1,0);

// Corpo aproximado pelas três poses disponíveis no Quest (cabeça e duas mãos).
export function corpoVR(scene: T.Scene) {
  const root = group(scene);
  const torso = group(root);
  box(torso,[0,-.39,.065],[.34,.43,.19],'#a5afa0');
  box(torso,[0,-.67,.075],[.31,.18,.18],'#524b40');
  const mancha = sphere(torso,[.045,-.36,-.035],.085,'#842c32');
  mancha.scale.set(1,1.25,.13);
  const chestOpening = box(torso,[0,-.34,-.032],[.033,.11,.012],'#5e2530');
  chestOpening.visible = false;
  const arms = sides.map(()=>box(root,[0,0,0],[.071,1,.076],'#a5afa0'));
  const anchors = sides.map(()=>sphere(root,[0,0,0],.031,'#80e4ce'));
  const toolPoint = new T.Vector3();
  const earApproach = new T.Vector3();
  const samplePoint = new T.Vector3();
  const nearestBody = new T.Vector3();
  const armLine = new T.Line3();
  const chestBounds = new T.Box3(new T.Vector3(-.17,-.605,-.03),new T.Vector3(.17,-.175,.16));
  const waistBounds = new T.Box3(new T.Vector3(-.155,-.76,-.015),new T.Vector3(.155,-.58,.165));
  const start = new T.Vector3(), end = new T.Vector3(), delta = new T.Vector3();
  const rotation = new T.Euler(0,0,0,'YXZ');
  const orientation = new T.Quaternion();
  let last = '', dwell = 0;
  function clear() { last=''; dwell=0; }

  function chestPosition(out: T.Vector3) {
    return torso.localToWorld(out.set(0,-.34,-.26));
  }

  function frame(head:T.Object3D, hands:Hands, part:string, stained:boolean, toolHand:Side|undefined, tool:T.Object3D|undefined, dt:number, chestOpen = false) {
    head.getWorldPosition(torso.position);
    head.getWorldQuaternion(orientation);
    rotation.setFromQuaternion(orientation,'YXZ');
    torso.rotation.y = rotation.y;
    mancha.visible = stained;
    chestOpening.visible = chestOpen;
    let closest:Side|undefined;
    let distance = part === 'Sangue' ? .08 : .09;
    const tip = tool && part !== 'Orelha'
      ? tool.localToWorld(toolPoint.set(part === 'Coração' ? .112 : .075,0,0))
      : undefined;
    if (part === 'Sangue' && tip) {
      torso.worldToLocal(samplePoint.copy(tip));
      const torsoDistance = Math.min(
        chestBounds.distanceToPoint(samplePoint),
        waistBounds.distanceToPoint(samplePoint),
      );
      if (torsoDistance < distance) {
        closest = samplePoint.x < 0 ? 'esquerda' : 'direita';
        distance = torsoDistance;
      }
    }
    for (const [i,side] of sides.entries()) {
      const sign = i===0 ? -1 : 1;
      const grip = hands[side];
      const arm = arms[i];
      arm.visible = !!grip;
      if (grip) {
        torso.localToWorld(start.set(sign*.16,-.23,.035));
        grip.getWorldPosition(end);
        delta.subVectors(end,start);
        if (part === 'Sangue' && tip) {
          armLine.set(start,end).closestPointToPoint(tip,true,nearestBody);
          const armDistance = tip.distanceTo(nearestBody);
          if (armDistance < distance) {
            closest = side;
            distance = armDistance;
          }
        }
        arm.position.copy(start).lerp(end,.5);
        arm.scale.y=delta.length();
        if (arm.scale.y>.001) arm.quaternion.setFromUnitVectors(up,delta.normalize());
      }
      const anchor=anchors[i];
      anchor.visible=!!part && part!=='Orelha' && part!=='Sangue' && (part!=='Mão inteira' || (!!grip && side!==toolHand));
      if (part==='Coração') anchor.visible = i===0;
      if (!anchor.visible) continue;
      if (part==='Coração') chestPosition(anchor.position);
      else if (part==='Mão inteira' && grip) grip.getWorldPosition(anchor.position);
      else {
        const x = part==='Olho' ? .13 : .08;
        const y = part==='Dentes' ? -.16 : -.015;
        anchor.position.set(sign*x,y,-.32).applyQuaternion(orientation).add(torso.position);
      }
      const d=tip?.distanceTo(anchor.position) ?? Infinity;
      if (d<distance) { closest=side; distance=d; }
    }
    if (part === 'Orelha' && tool && toolHand && hands[toolHand]) {
      // Usa a posição da mão em relação à cabeça. O giro do pulso e a
      // inclinação da cabeça não deslocam a região lateral do gesto.
      hands[toolHand].getWorldPosition(earApproach);
      earApproach.sub(torso.position).applyAxisAngle(up, -rotation.y);
      const lateral = Math.abs(earApproach.x);
      if (lateral >= .18 && lateral <= .47 &&
          earApproach.y >= -.23 && earApproach.y <= .14 &&
          earApproach.z >= -.24 && earApproach.z <= .22) {
        closest = earApproach.x < 0 ? 'esquerda' : 'direita';
      }
    }
    if (!closest || !toolHand) { clear(); return; }
    const key=part+toolHand+closest;
    if (key!==last) { last=key; dwell=0; }
    dwell+=dt;
    if (dwell >= (part === 'Orelha' ? .10 : .22)) { clear(); return closest; }
  }
  return {root,frame,clear,chestPosition};
}
