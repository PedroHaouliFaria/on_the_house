// Cartazes do poste da introdução, desenhados por código num canvas.
// O novo: PRECISA-SE DE BARMAN, com a última linha escrita à mão e a seta para a porta.
// Os velhos: o mesmo anúncio, desbotado, rasgado, cada um com uma data (o bar contrata toda noite).
import * as THREE from 'three';

const DISPLAY = '"Cinzel", "Cormorant Garamond", Georgia, serif';
const SERIF = '"Cormorant Garamond", Georgia, serif';

function rng(seed: number) {
  let s = seed >>> 0 || 1;
  return () => ((s = (Math.imul(s, 1664525) + 1013904223) >>> 0) / 4294967296);
}

/** Papel com fibra, manchas de chuva e bordas irregulares (transparência). */
function paper(ctx: CanvasRenderingContext2D, w: number, h: number, base: string, seed: number, torn: number) {
  const r = rng(seed);
  ctx.clearRect(0, 0, w, h);
  // contorno rasgado
  ctx.beginPath();
  const jag = (n: number, f: (k: number) => [number, number]) => {
    for (let i = 0; i <= n; i++) {
      const [x, y] = f(i / n);
      ctx.lineTo(x + (r() - 0.5) * torn * w * 0.02, y + (r() - 0.5) * torn * h * 0.015);
    }
  };
  ctx.moveTo(0, 0);
  jag(30, (k) => [k * w, torn > 1 && k > 0.6 ? r() * h * 0.08 * torn : 0]);
  jag(40, (k) => [w, k * h]);
  jag(30, (k) => [w - k * w, h - (torn > 2 && k < 0.5 ? r() * h * 0.25 : 0)]);
  jag(40, (k) => [0, h - k * h]);
  ctx.closePath();
  ctx.fillStyle = base;
  ctx.fill();
  ctx.save();
  ctx.clip();
  // fibras
  for (let i = 0; i < 1600; i++) {
    ctx.fillStyle = `rgba(${r() > 0.5 ? '255,250,235' : '60,45,30'},${0.03 + r() * 0.04})`;
    ctx.fillRect(r() * w, r() * h, 1 + r() * 3, 1);
  }
  // escorrido de chuva (mais escuro, de cima para baixo)
  for (let i = 0; i < 14; i++) {
    const x = r() * w;
    const g = ctx.createLinearGradient(x, 0, x, h);
    g.addColorStop(0, 'rgba(70,55,35,0)');
    g.addColorStop(0.3 + r() * 0.4, `rgba(70,55,35,${0.06 + r() * 0.1})`);
    g.addColorStop(1, 'rgba(70,55,35,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, 4 + r() * 14, h);
  }
  // manchas
  for (let i = 0; i < 6; i++) {
    const x = r() * w;
    const y = r() * h;
    const rad = 20 + r() * 80;
    const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
    g.addColorStop(0, `rgba(90,70,40,${0.05 + r() * 0.12})`);
    g.addColorStop(1, 'rgba(90,70,40,0)');
    ctx.fillStyle = g;
    ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
  }
  ctx.restore();
}

function centered(ctx: CanvasRenderingContext2D, text: string, y: number, font: string, color: string, w: number, max = w * 0.86) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  const m = ctx.measureText(text).width;
  ctx.save();
  ctx.translate(w / 2, y);
  if (m > max) ctx.scale(max / m, 1);
  ctx.fillText(text, 0, 0);
  ctx.restore();
}

/** O anúncio impresso (igual no novo e nos velhos). */
function printed(ctx: CanvasRenderingContext2D, w: number, h: number, ink: string, accent: string) {
  // filete duplo
  ctx.strokeStyle = ink;
  ctx.lineWidth = w * 0.006;
  ctx.strokeRect(w * 0.06, h * 0.045, w * 0.88, h * 0.91);
  ctx.lineWidth = w * 0.002;
  ctx.strokeRect(w * 0.08, h * 0.06, w * 0.84, h * 0.88);
  centered(ctx, 'PRECISA-SE', h * 0.2, `700 ${w * 0.15}px ${DISPLAY}`, ink, w);
  centered(ctx, 'DE BARMAN', h * 0.33, `700 ${w * 0.15}px ${DISPLAY}`, ink, w);
  ctx.fillStyle = accent;
  ctx.fillRect(w * 0.3, h * 0.37, w * 0.4, h * 0.004);
  centered(ctx, 'Para hoje.', h * 0.45, `italic 500 ${w * 0.085}px ${SERIF}`, ink, w);
  centered(ctx, 'R$ 10.000', h * 0.585, `700 ${w * 0.16}px ${DISPLAY}`, accent, w);
  centered(ctx, 'por uma noite', h * 0.655, `600 ${w * 0.075}px ${SERIF}`, ink, w);
  centered(ctx, 'Não precisa de experiência.', h * 0.735, `500 ${w * 0.058}px ${SERIF}`, ink, w);
}

/** Letra de mão: texto em itálico tremido, linha por linha. */
function handwritten(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, color: string, seed: number) {
  const r = rng(seed);
  ctx.font = `italic 600 ${size}px ${SERIF}`;
  ctx.fillStyle = color;
  ctx.textBaseline = 'alphabetic';
  let cx = x;
  for (const ch of text) {
    ctx.save();
    ctx.translate(cx, y + (r() - 0.5) * size * 0.06);
    ctx.rotate(-0.06 + (r() - 0.5) * 0.06);
    ctx.fillText(ch, 0, 0);
    ctx.restore();
    cx += ctx.measureText(ch).width * (0.98 + r() * 0.06);
  }
  return cx;
}

/** Seta desenhada à mão, de (x0,y) até (x1,y). */
function arrow(ctx: CanvasRenderingContext2D, x0: number, x1: number, y: number, size: number, color: string) {
  ctx.strokeStyle = color;
  ctx.lineWidth = size * 0.09;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.beginPath();
  ctx.moveTo(x0, y + size * 0.05);
  ctx.quadraticCurveTo((x0 + x1) / 2, y - size * 0.12, x1, y - size * 0.02);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x1 - size * 0.42, y - size * 0.3);
  ctx.lineTo(x1, y - size * 0.02);
  ctx.lineTo(x1 - size * 0.38, y + size * 0.26);
  ctx.stroke();
}

function texture(canvas: HTMLCanvasElement) {
  const t = new THREE.CanvasTexture(canvas);
  t.flipY = false; // UV do glTF: v = 0 no topo
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

export function newPosterTexture() {
  const w = 680;
  const h = 960;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  paper(ctx, w, h, '#e4d7b8', 7, 0.6);
  printed(ctx, w, h, '#1d140c', '#7a1a12');
  // a linha escrita à mão (caneta-tinteiro azul-escura quase preta)
  const ink = '#141a2c';
  const end = handwritten(ctx, 'É na porta ao lado', w * 0.12, h * 0.85, w * 0.085, ink, 3);
  arrow(ctx, end + w * 0.025, Math.min(w * 0.9, end + w * 0.19), h * 0.835, w * 0.09, ink);
  return texture(c);
}

const OLD_DATES = ['7 DE DEZEMBRO', '6 DE DEZEMBRO', '30 DE NOVEMBRO', '14 DE NOVEMBRO', '2 DE NOVEMBRO', '19 DE OUTUBRO'];

/** Cartaz velho k (0 = o mais recente por baixo do novo). */
export function oldPosterTexture(k: number) {
  const w = 420;
  const h = 600;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  const fade = Math.min(1, 0.25 + k * 0.14);
  const base = new THREE.Color('#d9ccae').lerp(new THREE.Color('#8f8166'), fade);
  paper(ctx, w, h, '#' + base.getHexString(), 100 + k * 17, 1.5 + k * 0.6);
  ctx.save();
  ctx.globalAlpha = 1 - fade * 0.55;
  ctx.globalCompositeOperation = 'source-atop';
  printed(ctx, w, h, '#2a2015', '#6a2a20');
  ctx.font = `600 ${w * 0.05}px ${SERIF}`;
  ctx.fillStyle = '#2a2015';
  ctx.textAlign = 'center';
  ctx.fillText(OLD_DATES[k % OLD_DATES.length], w / 2, h * 0.92);
  ctx.restore();
  return texture(c);
}

/** Texto gravado da plaquinha de latão ao lado da porta. */
export function plaqueTexture() {
  const w = 512;
  const h = 210;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, w, h);
  ctx.strokeStyle = 'rgba(30,18,6,0.85)';
  ctx.lineWidth = 5;
  ctx.strokeRect(14, 14, w - 28, h - 28);
  ctx.font = `700 ${h * 0.3}px ${DISPLAY}`;
  ctx.fillStyle = 'rgba(30,18,6,0.9)';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ON THE HOUSE', w / 2, h / 2 + 4);
  const t = texture(c);
  t.flipY = true; // plano do Three.js (v = 0 embaixo)
  return t;
}
