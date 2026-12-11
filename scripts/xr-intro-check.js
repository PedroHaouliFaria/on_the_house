// Ensaio da introdução no VR (Quest 3 simulado, perfil Quest): entra no óculos com o bar
// fechado, assiste a introdução inteira e confere que
//  - nada dá erro e o turno começa no fim (o Executivo entra, o bar volta ao lugar do jogo);
//  - nenhum material é compilado durante a cena (cada compilação é um engasgo no óculos);
//  - nenhum quadro passa de 100 ms;
//  - cada trecho desenha no máximo o que o próprio jogo desenha (desenhos por quadro).
// Usa a GPU do computador (o SwiftShader é lento demais para 80 s de cena).
// Uso: npm run test:xr-intro   (não substitui o teste no Quest físico)
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { chromium } from 'playwright-core';

const chrome =
  process.env.CHROME_BIN ||
  ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium'].find(existsSync);
let server, browser;
async function serve() {
  if (process.env.BAR_TEST_URL) return process.env.BAR_TEST_URL;
  server = spawn('npx', ['vite', '--port', '5199', '--strictPort', '--bypass-lock'], { stdio: ['ignore', 'pipe', 'pipe'] });
  await new Promise((resolve, reject) => {
    server.stdout.on('data', (d) => /ready|Local:/i.test(String(d)) && resolve());
    server.on('exit', () => reject(Error('Vite encerrou antes de iniciar.')));
  });
  return 'http://localhost:5199';
}

/** folga sobre o pico do jogo olhando para a frente (a porta vê o salão e a estante juntos) */
// 1,15 → 1,2 (11/12/2026): o jogo ficou mais leve (sem o casal falso da cabine, 540 → 526) e a
// introdução ganhou as mãos (+8 na porta, 620 → 628); a porta continua no mesmo custo de antes.
const SLACK = 1.2;

try {
  const url = await serve();
  const gpu = process.platform === 'darwin' ? ['--use-angle=metal'] : ['--use-gl=angle'];
  browser = await chromium.launch({ executablePath: chrome, args: [...gpu, '--enable-gpu', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } });
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  await page.addInitScript(() => {
    const fillText = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (text, ...args) {
      if (text === 'Sim' && window.__intro?.playing) window.__yesAt = window.__intro.t;
      return fillText.call(this, text, ...args);
    };
  });
  await page.goto(url + '/?xr-emulate&comintro&semui&quest');
  await page.waitForFunction(() => !document.querySelector('#enter-vr').disabled && window.__intro, {}, { timeout: 180000 });
  await page.evaluate(() => {
    const intro = window.__intro;
    const r = intro.renderer;
    const render = r.render.bind(r);
    window.__xrStartViews = [];
    r.render = (scene, camera) => {
      if (r.xr.isPresenting && !intro.playing && !intro.done) {
        if (scene.name === 'introBackdrop') window.__xrStartViews.push('oculto');
        if (scene === intro.root.parent && intro.root.visible && r.getRenderTarget()?.width !== 4)
          window.__xrStartViews.push('bar');
      }
      render(scene, camera);
    };
  });
  await page.click('#enter-vr');
  await page.waitForFunction(() => Boolean(window.__barman.xr.getState().session), {}, { timeout: 20000 });
  await page.waitForFunction(() => window.__intro.playing, {}, { timeout: 60000 });
  assert.equal(await page.evaluate(() => window.__intro.xr), true, 'a introdução deveria rodar no modo VR');
  await page.evaluate(() => {
    const r = window.__intro.renderer;
    const main = window.__intro.root.parent;
    const s = window.__barman.xr.getState().session;
    const log = (window.__log = []);
    let drawn = { calls: 0 };
    const render = r.render.bind(r);
    // o pós-processamento desenha depois e zera o contador: guarda o desenho da cena
    r.render = (scene, camera) => {
      render(scene, camera);
      if (scene === main) drawn = { calls: r.info.render.calls };
    };
    let last = performance.now();
    const tick = () => {
      const now = performance.now();
      const intro = window.__intro;
      log.push({
        t: intro.t, dt: now - last, calls: drawn.calls, programs: r.info.programs.length, done: intro.done,
        handsVisible: window.__barman.station.debugHands().some((hand) => hand.visible),
        barPose: [...intro.root.position.toArray(), ...intro.root.quaternion.toArray()],
      });
      last = now;
      if (!window.__stop) s.requestAnimationFrame(tick);
    };
    s.requestAnimationFrame(tick);
  });
  // A assinatura é de verdade (11/12/2026): a caneta já escreve assim que pousa na folha (26,3 s; Felipe: "logo quando aparece a caneta, o player ja deve conseguir pega-la e assinar")
  // e, se ninguém assinar, o tempo para no último "Assina." (38,4 s).
  await page.waitForFunction(() => window.__intro.signing.active, {}, { timeout: 150000 });
  const signAt = await page.evaluate(() => window.__intro.t);
  assert.ok(signAt >= 26.3 && signAt < 28, 'a caneta deveria valer assim que pousa na folha (26,3 s): ' + signAt);
  // Um quadro por pose: o simulador sem GPU roda a ~1 quadro por segundo.
  const frameDone = async () => {
    const w = await page.evaluate(() => window.__intro.signing.waited);
    await page.waitForFunction((w) => window.__intro.signing.waited > w || !window.__intro.signing.active, w, { timeout: 20000 });
  };
  const moveRight = async (p) => {
    await page.evaluate((p) => {
      const c = window.__questEmulator.controllers.right;
      c.position.set(p[0], p[1], p[2]);
      c.quaternion.set(0, 0, 0, 1);
    }, p);
    await frameDone();
  };
  // aproxima a mão da caneta (ela passa para a mão) e escreve pela linha
  const pen = await page.evaluate(() => window.__intro.penWorld());
  await moveRight([pen[0], pen[1] + 0.05, pen[2]]);
  await moveRight([pen[0], pen[1] + 0.05, pen[2]]);
  assert.equal((await page.evaluate(() => window.__intro.signing.debug)).hand, 'right', 'a caneta deveria ir para a mão direita');
  // a ponta fica a um deslocamento fixo do controle (a pegada do simulador tem desvio próprio):
  // mede uma vez e leva a ponta pelos pontos da linha
  const ctrl = await page.evaluate(() => Array.from(window.__questEmulator.controllers.right.position.vec3));
  const nib = (await page.evaluate(() => window.__intro.signing.debug)).nib;
  const off = [nib[0] - ctrl[0], nib[1] - ctrl[1], nib[2] - ctrl[2]];
  const grip = (p) => [p[0] - off[0], p[1] - off[1], p[2] - off[2]];
  const path = await page.evaluate(() => window.__intro.signPath(24, 0.004));
  for (const p of path) await moveRight(grip(p));
  // levanta a caneta: com tinta suficiente, a assinatura vale
  const up = grip(path.at(-1));
  up[1] += 0.12;
  await moveRight(up);
  await moveRight(up);
  await page.waitForFunction(() => !window.__intro.signing.active, {}, { timeout: 20000 });
  const signed = await page.evaluate(() => ({ ...window.__intro.signing, t: window.__intro.t }));
  assert.equal(signed.mode, 'own', 'o jogador deveria ter assinado com a própria mão: ' + JSON.stringify(signed));
  assert.ok(signed.t >= 41.4, 'assinado, a cena segue do fim da assinatura (41,4 s): ' + signed.t);
  console.log(`Assinatura de verdade: ok (${signed.inked.toFixed(2)} larguras de tinta, ${signed.waited.toFixed(1)} s depois de a caneta pousar)`);
  await page.waitForFunction(() => window.__intro.done, {}, { timeout: 150000 });
  await page.waitForTimeout(2500);
  const log = await page.evaluate(() => ((window.__stop = true), window.__log));
  const after = await page.evaluate(() => ({
    phase: window.__barman.game.state.phase,
    rotation: window.__intro.root.rotation.y,
    handsVisible: window.__barman.station.debugHands().some((hand) => hand.visible),
    startViews: [...new Set(window.__xrStartViews)],
    yesAt: window.__yesAt,
  }));
  assert.deepEqual(errors, [], 'erros na página: ' + errors.join(' | '));
  assert.ok(after.yesAt >= 21.2 && after.yesAt < 22, 'a resposta Sim deve aparecer automaticamente');
  assert.deepEqual(after.startViews, ['oculto'], 'o bar não deve piscar antes da introdução');
  assert.equal(after.handsVisible, true, 'as mãos devem voltar depois da introdução');
  // Felipe (11/12/2026): "a mao nao ta aparecendo e os bracos nao estao respondendo as movimentacoes
  // do controle": na introdução as mãos seguem os controles (só os botões ficam bloqueados).
  assert.ok(log.filter((e) => !e.done).some((e) => e.handsVisible), 'mãos visíveis seguindo os controles na introdução');
  assert.equal(after.phase, 'playing', 'o turno deveria ter começado no fim da introdução');
  assert.equal(after.rotation, 0, 'o bar deveria voltar sem giro (o posto do jogo)');

  const scene = log.filter((e) => !e.done).slice(4);
  for (const [from, to] of [[18, 23], [25, 47], [49, 71]]) {
    const shot = scene.filter((e) => e.t > from && e.t < to);
    assert.ok(shot.length > 0, 'o ensaio deve passar por cada plano');
    assert.equal(new Set(shot.map((e) => e.barPose.join(','))).size, 1, 'o bar deve ficar parado entre as piscadas');
  }
  const programs = new Set(scene.map((e) => e.programs));
  assert.equal(programs.size, 1, 'materiais compilados durante a cena (engasgo): ' + [...programs].join(' → '));
  const spikes = scene.filter((e) => e.dt > 100);
  assert.equal(spikes.length, 0, 'quadros lentos: ' + spikes.map((e) => `${e.t.toFixed(1)}s ${e.dt.toFixed(0)}ms`).join(', '));

  const game = log.filter((e) => e.done).slice(4);
  const median = (xs) => xs.map((e) => e.calls).sort((a, b) => a - b)[Math.floor(xs.length / 2)] ?? 0;
  const gameCalls = Math.max(...game.map((e) => e.calls));
  console.log(`Jogo (olhando para a frente): até ${gameCalls} desenhos por quadro`);
  const parts = [['rua', 0, 17.5], ['porta', 17.5, 23.9], ['contrato', 23.9, 47.9], ['posto', 47.9, 71.8], ['salão cheio', 71.8, 99]];
  for (const [name, a, b] of parts) {
    const xs = scene.filter((e) => e.t >= a + 0.3 && e.t < b);
    const m = median(xs);
    console.log(`Introdução · ${name}: ${m} desenhos por quadro (mediana)`);
    assert.ok(m <= gameCalls * SLACK, `${name} desenha ${m} por quadro; o jogo, ${gameCalls}`);
  }
  console.log('Introdução no VR: ok');
} finally {
  await browser?.close();
  server?.kill();
}
