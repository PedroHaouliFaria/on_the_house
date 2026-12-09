// Camadas presas à câmera para a introdução: as pálpebras (a piscada entre um lugar e outro)
// e a legenda de cinema. Funcionam no computador e no VR (filhas da câmera, bem perto do olho).
import * as THREE from 'three';

const SERIF = '"Cormorant Garamond", Georgia, serif';

/** Pálpebras: escuro que fecha de cima e de baixo, com a borda curva e macia. */
export function createEyelids() {
  const mat = new THREE.ShaderMaterial({
    transparent: true,
    depthTest: false,
    depthWrite: false,
    uniforms: { open: { value: 0 }, fullScreen: { value: false } },
    vertexShader: `
      varying vec2 vUv; uniform bool fullScreen;
      void main() {
        vUv = uv;
        gl_Position = fullScreen ? vec4(position.xy * 2.0, 0.0, 1.0)
          : projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec2 vUv; uniform float open; uniform bool fullScreen;
      void main(){
        if (fullScreen) {
          gl_FragColor = vec4(0.0, 0.0, 0.0, 1.0 - open);
          return;
        }
        vec2 p = vUv * 2.0 - 1.0;
        // a pálpebra é curva: abre mais no meio que nos cantos
        float lid = open * 1.25 * (1.0 - 0.35 * p.x * p.x);
        float d = abs(p.y) - lid;
        float a = smoothstep(-0.18, 0.06, d);
        // um pouco de penumbra nas bordas mesmo aberto
        a = max(a, (1.0 - open) * 1.0);
        gl_FragColor = vec4(0.0, 0.0, 0.0, clamp(a, 0.0, 1.0));
      }`,
  });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), mat);
  plane.name = 'palpebras';
  plane.renderOrder = 9999;
  plane.frustumCulled = false;
  // a 6 cm do olho; grande o bastante para cobrir o campo de visão do Quest
  plane.position.set(0, 0, -0.06);
  plane.scale.set(0.5, 0.5, 1);
  let open = 0;
  let target = 0;
  let speed = 1;
  return {
    object: plane,
    /** 0 = fechado, 1 = aberto */
    set(value: number, seconds = 0) {
      target = value;
      speed = seconds > 0 ? 1 / seconds : Infinity;
      if (!seconds) open = value;
    },
    get open() {
      return open;
    },
    /** Fade uniforme para os dois olhos, sem geometria aparente na frente do rosto. */
    setFullScreen(enabled: boolean) {
      mat.uniforms.fullScreen.value = enabled;
    },
    update(dt: number) {
      if (open !== target) {
        const step = speed === Infinity ? 1 : dt * speed;
        open = open < target ? Math.min(target, open + step) : Math.max(target, open - step);
      }
      // abre com "ease" (pálpebra pesada)
      const e = open * open * (3 - 2 * open);
      mat.uniforms.open.value = e;
      plane.visible = e < 0.999;
    },
  };
}

/** Legenda de cinema embaixo, presa à visão: quem fala + a fala. */
export function createSubtitles() {
  const w = 1400;
  const h = 220;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthTest: false, depthWrite: false, toneMapped: false, fog: false, opacity: 0 });
  const plane = new THREE.Mesh(new THREE.PlaneGeometry(1, h / w), mat);
  plane.name = 'legenda';
  plane.renderOrder = 9998;
  plane.frustumCulled = false;
  // a 1,2 m, um pouco abaixo do centro da visão
  plane.position.set(0, -0.34, -1.2);
  plane.scale.setScalar(0.95);
  let until = 0;
  let clock = 0;
  function draw(who: string, text: string) {
    ctx.clearRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(0,0,0,0)');
    g.addColorStop(0.35, 'rgba(0,0,0,0.55)');
    g.addColorStop(1, 'rgba(0,0,0,0.55)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    ctx.textAlign = 'center';
    if (who) {
      ctx.font = `600 34px ${SERIF}`;
      ctx.fillStyle = '#c9a46a';
      ctx.fillText(who.toUpperCase(), w / 2, 78);
    }
    ctx.font = `italic 500 64px ${SERIF}`;
    ctx.fillStyle = '#efe4cf';
    ctx.fillText(text, w / 2, who ? 150 : 120, w - 80);
    tex.needsUpdate = true;
  }
  return {
    object: plane,
    show(who: string, text: string, seconds: number) {
      draw(who, text);
      until = clock + seconds;
    },
    hide() {
      until = clock;
    },
    update(dt: number, fov = 72) {
      clock += dt;
      // acompanha o zoom: mesma fração da tela com qualquer campo de visão
      const h = 2 * 1.2 * Math.tan(THREE.MathUtils.degToRad(fov) / 2);
      plane.scale.setScalar(1.15 * h);
      plane.position.y = -0.33 * h;
      const target = clock < until ? 1 : 0;
      mat.opacity += (target - mat.opacity) * Math.min(1, dt * 6);
      plane.visible = mat.opacity > 0.01;
    },
  };
}
