import type * as THREE from 'three';
import type { Vec3 } from './blockout';

/** Objeto da estação que pode ser apontado, pego ou acionado. */
export interface Item {
  id: string;
  name: string;
  obj: THREE.Object3D;
  /** true quando o objeto pode ser segurado (garrafa, copo, utensílio...). */
  held: boolean;
  home: THREE.Vector3;
  homeQuaternion?: THREE.Quaternion;
  thrownSpecial?: boolean;
  /** Utensílios da gaveta: soltos ficam onde caem; `stow` os guarda de volta. */
  stow?: () => void;
  stowed?: boolean;
  /** Garrafas: altura da boca acima da origem (despejo). */
  mouth?: number;
  /** Garrafas: raio e altura do corpo para a física (origem a 0,0945 m da base). */
  bottle?: { radius: number; height: number };
  /** Pegar este alvo pega outro objeto (as páginas pegam o livro). */
  grabAs?: string;
  /** Como fica na mão do VR: ponto do objeto que fica na mão e giro relativo ao controle. */
  hold?: { grip: THREE.Vector3; turn: THREE.Quaternion };
  /** Objeto preso por um cordão: ao soltar, volta sozinho para a base em vez de cair. */
  tether?: () => void;
}

export type Target = (id: string, name: string, at: Vec3, held?: boolean, parent?: THREE.Object3D) => THREE.Group;

export interface Action {
  type: string;
  [key: string]: unknown;
}

export interface Result {
  ok: boolean;
  message: string;
}
