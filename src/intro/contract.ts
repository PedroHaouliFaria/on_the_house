// O contrato da introdução: prancheta, folha em letra miúda com NUNCA RECUSE UM DRINK em
// destaque, a assinatura do Proprietário já feita (selo vermelho) e a linha do CONTRATADO,
// onde a assinatura vai aparecendo traço a traço e seca de preto para vermelho-escuro.
import * as THREE from 'three';

const DISPLAY = '"Cinzel", "Cormorant Garamond", Georgia, serif';
const SERIF = '"Cormorant Garamond", Georgia, serif';

const LEGAL = [
  'Pelo presente instrumento particular, o ESTABELECIMENTO e o CONTRATADO, doravante assim designados, ajustam entre si as cláusulas seguintes, que se obrigam a cumprir por si e por seus sucessores, a qualquer título e em qualquer tempo.',
  'Cláusula 1ª. O CONTRATADO prestará serviços de bartender no turno noturno, das 22h00 até o fechamento da casa, que se dará quando a casa assim o determinar.',
  'Cláusula 2ª. A remuneração de R$ 10.000,00 (dez mil reais) por noite será efetuada por conta da casa, em moeda a critério da casa, ao término do turno.',
  'Cláusula 3ª. O CONTRATADO cede ao ESTABELECIMENTO, em caráter integral e irrevogável, seu corpo e sua alma, para uso durante e após a vigência deste contrato.',
  'Cláusula 4ª. Integram a cessão, sem limitação, olhos, ouvidos, dentes, dedos e sangue, conforme a demanda da casa e de seus clientes.',
  'Cláusula 5ª. É vedado ao CONTRATADO deixar o posto atrás do balcão antes do fechamento.',
  'Cláusula 6ª. Os clientes desta casa têm sempre razão, mesmo quando não a têm.',
  'Cláusula 7ª. A recusa de qualquer pedido implica a execução imediata desta cláusula, cujo teor será conhecido pelo CONTRATADO no momento oportuno.',
  'Cláusula 8ª. Este contrato não admite rescisão. A assinatura dispensa testemunhas, que já estão presentes.',
  'Cláusula 9ª. A papelada restante será resolvida depois.',
];

function wrap(ctx: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, lh: number) {
  const words = text.split(' ');
  let line = '';
  for (const word of words) {
    const test = line ? line + ' ' + word : word;
    if (ctx.measureText(test).width > max && line) {
      ctx.fillText(line, x, y);
      y += lh;
      line = word;
    } else line = test;
  }
  if (line) ctx.fillText(line, x, y);
  return y + lh;
}

function paperTexture() {
  const W = 1536;
  const H = Math.round(W * 1.414);
  const c = document.createElement('canvas');
  c.width = W;
  c.height = H;
  const g = c.getContext('2d')!;
  g.fillStyle = '#e8dcc0';
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 3000; i++) {
    g.fillStyle = `rgba(${Math.random() > 0.5 ? '255,250,235' : '70,55,35'},${0.03 + Math.random() * 0.03})`;
    g.fillRect(Math.random() * W, Math.random() * H, 1 + Math.random() * 3, 1);
  }
  const ink = '#1d140c';
  g.fillStyle = ink;
  g.textAlign = 'center';
  g.font = `700 ${W * 0.05}px ${DISPLAY}`;
  g.fillText('CONTRATO DE TRABALHO', W / 2, H * 0.075);
  g.font = `italic 500 ${W * 0.028}px ${SERIF}`;
  g.fillText('On the House · por conta da casa', W / 2, H * 0.105);
  g.fillRect(W * 0.3, H * 0.118, W * 0.4, 2);
  // letra miúda: as linhas viram riscos de longe; de perto, dá para ler
  g.textAlign = 'left';
  g.font = `500 ${W * 0.0125}px ${SERIF}`;
  const lh = W * 0.0155;
  let y = H * 0.15;
  const x = W * 0.08;
  const max = W * 0.84;
  for (let pass = 0; pass < 2; pass++) for (const p of LEGAL.slice(0, pass ? 5 : 10)) y = wrap(g, p, x, y, max, lh) + lh * 0.3;
  // o destaque
  const yb = H * 0.6;
  g.fillStyle = '#e8dcc0';
  g.fillRect(W * 0.06, yb - W * 0.06, W * 0.88, W * 0.1);
  g.fillStyle = '#5a0f0b';
  g.textAlign = 'center';
  g.font = `700 ${W * 0.058}px ${DISPLAY}`;
  g.fillText('NUNCA RECUSE UM DRINK.', W / 2, yb + W * 0.01);
  g.fillRect(W * 0.12, yb + W * 0.03, W * 0.76, 3);
  g.fillStyle = ink;
  g.textAlign = 'left';
  g.font = `500 ${W * 0.0125}px ${SERIF}`;
  y = yb + W * 0.08;
  for (const p of LEGAL.slice(3, 9)) y = wrap(g, p, x, y, max, lh) + lh * 0.3;
  // assinaturas
  const ys = H * 0.9;
  g.fillRect(W * 0.08, ys, W * 0.36, 2);
  g.fillRect(W * 0.56, ys, W * 0.36, 2);
  g.font = `600 ${W * 0.017}px ${SERIF}`;
  g.textAlign = 'center';
  g.fillText('O ESTABELECIMENTO', W * 0.26, ys + W * 0.028);
  g.fillText('O CONTRATADO', W * 0.74, ys + W * 0.028);
  // a casa já assinou: um selo de lacre e um traço que não é letra de ninguém
  g.strokeStyle = '#4a0a08';
  g.lineWidth = 5;
  g.beginPath();
  g.moveTo(W * 0.1, ys - 10);
  for (let i = 0; i <= 40; i++) {
    const k = i / 40;
    g.lineTo(W * (0.1 + k * 0.3), ys - 12 - Math.sin(k * 23) * 16 * (1 - k) - k * 22);
  }
  g.stroke();
  const sx = W * 0.4;
  const sy = ys - 55;
  const seal = g.createRadialGradient(sx, sy, 4, sx, sy, 46);
  seal.addColorStop(0, '#8a1712');
  seal.addColorStop(0.8, '#5c0d0a');
  seal.addColorStop(1, 'rgba(60,8,6,0)');
  g.fillStyle = seal;
  g.beginPath();
  g.arc(sx, sy, 46, 0, Math.PI * 2);
  g.fill();
  g.strokeStyle = 'rgba(20,0,0,0.6)';
  g.lineWidth = 3;
  g.beginPath();
  g.arc(sx, sy, 26, 0, Math.PI * 2);
  g.moveTo(sx - 18, sy);
  g.lineTo(sx + 18, sy);
  g.moveTo(sx, sy - 18);
  g.lineTo(sx, sy + 18);
  g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
}

/** Pontos da assinatura do jogador (um rabisco cursivo), de 0 a 1 no retângulo da linha. */
function signaturePath() {
  // letra cursiva: laços (cicloide) que avançam, com uma inicial alta e um traço final sublinhado
  const pts: [number, number][] = [];
  const n = 320;
  for (let i = 0; i <= n; i++) {
    const k = i / n;
    if (k < 0.78) {
      const u = k / 0.78;
      const a = u * Math.PI * 2 * 7;
      const tall = u < 0.16 ? 1.7 : 1; // a inicial
      const x = 0.08 + u * 0.66 - Math.sin(a) * 0.035;
      const y = 0.55 - (1 - Math.cos(a)) * 0.16 * tall * (0.75 + 0.25 * Math.sin(u * 9)) + u * 0.06;
      pts.push([x, y]);
    } else {
      // o sublinhado volta da direita para a esquerda e sobe no fim
      const u = (k - 0.78) / 0.22;
      pts.push([0.74 + 0.12 * Math.sin(u * Math.PI * 0.5) - u * 0.62, 0.7 + u * 0.06 - Math.sin(u * Math.PI) * 0.05]);
    }
  }
  return pts;
}

export function createContract() {
  const group = new THREE.Group();
  group.name = 'contrato';
  const BW = 0.25;
  const BH = 0.34;
  // prancheta (madeira escura) e prendedor de metal
  const board = new THREE.Mesh(
    new THREE.BoxGeometry(BW, 0.008, BH),
    new THREE.MeshStandardMaterial({ color: '#2a170c', roughness: 0.55 }),
  );
  group.add(board);
  const clip = new THREE.Mesh(
    new THREE.BoxGeometry(0.09, 0.014, 0.03),
    new THREE.MeshStandardMaterial({ color: '#8d8a80', roughness: 0.3, metalness: 0.9 }),
  );
  clip.position.set(0, 0.009, -BH / 2 + 0.03);
  group.add(clip);
  // a folha, 2 mm acima da prancheta
  const PW = 0.21;
  const PH = 0.297;
  const paper = new THREE.Mesh(
    new THREE.PlaneGeometry(PW, PH),
    new THREE.MeshStandardMaterial({ map: paperTexture(), roughness: 0.9, color: new THREE.Color(0.6, 0.6, 0.6) }),
  );
  paper.rotation.x = -Math.PI / 2;
  paper.position.set(0, 0.006, 0.012);
  group.add(paper);

  // assinatura do jogador: textura própria, redesenhada enquanto a caneta anda
  // retângulo da linha do CONTRATADO (na folha: x 0,56–0,92; um pouco acima da linha em y 0,9)
  const lineW = PW * 0.36;
  const lineH = lineW * (160 / 512);
  const aspect = lineH / lineW;
  // v2 (Felipe, 16/12/2026: "escrever no contrato ta estranho caneta ta ruim"): a tinta não fica
  // mais presa à faixa estreita da linha; a textura cobre uma área folgada em volta dela (o que
  // passa da linha também aparece, em vez de sumir cortado) e o traço sai em curvas suaves.
  const U0 = -0.15;
  const U1 = 1.15;
  const V0 = -0.9;
  const V1 = 1.6;
  const sw = 768;
  const sh = Math.round((sw * ((V1 - V0) * lineH)) / ((U1 - U0) * lineW));
  const sc = document.createElement('canvas');
  sc.width = sw;
  sc.height = sh;
  const sg = sc.getContext('2d')!;
  const sTex = new THREE.CanvasTexture(sc);
  sTex.colorSpace = THREE.SRGBColorSpace;
  sTex.anisotropy = 8;
  const sig = new THREE.Mesh(
    new THREE.PlaneGeometry(lineW * (U1 - U0), lineH * (V1 - V0)),
    new THREE.MeshBasicMaterial({ map: sTex, transparent: true, depthWrite: false }),
  );
  sig.rotation.x = -Math.PI / 2;
  const sigX = -PW / 2 + PW * 0.74;
  const sigZ = -PH / 2 + PH * 0.9 - lineH * 0.45 + 0.012;
  // o centro da área folgada, em coordenadas da linha
  sig.position.set(sigX - lineW / 2 + ((U0 + U1) / 2) * lineW, 0.0075, sigZ - lineH / 2 + ((V0 + V1) / 2) * lineH);
  group.add(sig);
  const px = (u: number) => ((u - U0) / (U1 - U0)) * sw;
  const py = (v: number) => ((v - V0) / (V1 - V0)) * sh;
  const path = signaturePath();
  let progress = 0;
  let dry = 0;
  // Assinatura do próprio jogador (pedido do Felipe, 11/12/2026: "seria legal se nos realmente
  // assinássemos"): traços livres em coordenadas da linha (u 0..1 na largura, v 0..1 na altura).
  // Sem traço nenhum, vale o rabisco automático (`path`), que fica como reserva.
  const strokes: [number, number][][] = [];
  let stroke: [number, number][] | null = null;
  let own = false;
  let inked = 0;
  let hint = 0;
  /** traço suave: curvas pelos pontos médios (sem quinas do tremor da mão) */
  function smoothLine(line: [number, number][]) {
    if (!line.length) return;
    sg.beginPath();
    sg.moveTo(px(line[0][0]), py(line[0][1]));
    if (line.length === 1) {
      sg.lineTo(px(line[0][0]) + 0.5, py(line[0][1]));
    } else {
      for (let i = 1; i < line.length - 1; i++) {
        const [u, v] = line[i];
        const [nu, nv] = line[i + 1];
        sg.quadraticCurveTo(px(u), py(v), px((u + nu) / 2), py((v + nv) / 2));
      }
      const [lu, lv] = line[line.length - 1];
      sg.lineTo(px(lu), py(lv));
    }
    sg.stroke();
  }
  function drawSignature() {
    sg.clearRect(0, 0, sw, sh);
    if (hint > 0.01) {
      // onde assinar: a linha acende em âmbar e um "x" marca o começo
      sg.strokeStyle = `rgba(255, 176, 90, ${0.25 + 0.6 * hint})`;
      sg.lineWidth = 4;
      sg.lineCap = 'round';
      sg.beginPath();
      sg.moveTo(px(0.04), py(0.86));
      sg.lineTo(px(0.96), py(0.86));
      sg.moveTo(px(0.02), py(0.5));
      sg.lineTo(px(0.08), py(0.72));
      sg.moveTo(px(0.08), py(0.5));
      sg.lineTo(px(0.02), py(0.72));
      sg.stroke();
    }
    const wet = new THREE.Color('#0c0b10');
    const dried = new THREE.Color('#9a140e');
    sg.strokeStyle = '#' + wet.clone().lerp(dried, dry).getHexString();
    sg.lineWidth = 6.5;
    sg.lineCap = 'round';
    sg.lineJoin = 'round';
    if (own) {
      for (const line of strokes) smoothLine(line);
    } else {
      const upto = Math.floor(progress * (path.length - 1));
      if (upto >= 1) smoothLine(path.slice(0, upto + 1));
    }
    sTex.needsUpdate = true;
  }

  /** ponta da caneta no espaço da prancheta: fim do último traço do jogador, ou do rabisco automático */
  function nib(out: THREE.Vector3) {
    let px: number, py: number;
    const last = own ? strokes[strokes.length - 1] : null;
    if (last?.length) [px, py] = last[last.length - 1];
    else [px, py] = path[Math.min(path.length - 1, Math.floor(progress * (path.length - 1)))];
    return out.set(sigX - lineW / 2 + px * lineW, 0.008, sigZ - lineH / 2 + py * lineH);
  }

  return {
    group,
    /** 0..1: quanto da assinatura automática já foi escrito (ignorado se o jogador assinou) */
    setProgress(k: number) {
      const v = THREE.MathUtils.clamp(k, 0, 1);
      if (v === progress) return;
      progress = v;
      if (!own) drawSignature();
    },
    /** 0..1: a tinta secando (preto → vermelho-escuro) */
    setDry(k: number) {
      const v = THREE.MathUtils.clamp(k, 0, 1);
      if (Math.abs(v - dry) < 0.01) return;
      dry = v;
      drawSignature();
    },
    /** 0..1: destaque da linha onde assinar (some quando o jogador começa) */
    setHint(k: number) {
      const v = THREE.MathUtils.clamp(k, 0, 1);
      if (Math.abs(v - hint) < 0.02) return;
      hint = v;
      drawSignature();
    },
    /** ponto da prancheta (espaço local do grupo) em coordenadas da linha de assinatura */
    toLine(local: THREE.Vector3) {
      return { u: (local.x - (sigX - lineW / 2)) / lineW, v: (local.z - (sigZ - lineH / 2)) / lineH, h: local.y };
    },
    /** ponto da linha (u, v) no espaço local do grupo, 8 mm acima da folha */
    fromLine(u: number, v: number, out = new THREE.Vector3()) {
      return out.set(sigX - lineW / 2 + u * lineW, 0.008, sigZ - lineH / 2 + v * lineH);
    },
    /**
     * A caneta do jogador encosta (down) ou sai do papel. Devolve quanto andou de tinta, em
     * larguras da linha. Fora da faixa da assinatura a caneta não escreve.
     */
    ink(u: number, v: number, down: boolean) {
      if (!down || u < U0 + 0.02 || u > U1 - 0.02 || v < V0 + 0.04 || v > V1 - 0.04) {
        stroke = null;
        return 0;
      }
      own = true;
      if (!stroke) {
        stroke = [[u, v]];
        strokes.push(stroke);
        drawSignature();
        return 0;
      }
      const [lu, lv] = stroke[stroke.length - 1];
      const d = Math.hypot(u - lu, (v - lv) * aspect);
      if (d < 0.006) return 0;
      stroke.push([u, v]);
      inked += d;
      drawSignature();
      return d;
    },
    /** quanto o jogador já escreveu (larguras da linha) */
    get inked() {
      return inked;
    },
    nib,
  };
}

/** Caneta-tinteiro preta com pena dourada (a ponta fica na origem; o corpo sobe em +y). */
export function createPen() {
  const pen = new THREE.Group();
  pen.name = 'caneta';
  const body = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0055, 0.0065, 0.13, 16),
    new THREE.MeshStandardMaterial({ color: '#0b0a0c', roughness: 0.25, metalness: 0.2 }),
  );
  body.position.y = 0.022 + 0.065;
  const ring = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0068, 0.0068, 0.006, 16),
    new THREE.MeshStandardMaterial({ color: '#c49a4a', roughness: 0.3, metalness: 1 }),
  );
  ring.position.y = 0.03;
  const nibMesh = new THREE.Mesh(
    new THREE.ConeGeometry(0.0045, 0.024, 12),
    new THREE.MeshStandardMaterial({ color: '#c9a050', roughness: 0.25, metalness: 1 }),
  );
  nibMesh.rotation.x = Math.PI;
  nibMesh.position.y = 0.012;
  pen.add(body, ring, nibMesh);
  return pen;
}
