// Fotos do corpo do bartender e dos efeitos no Quest simulado, para o Felipe aprovar.
// Uso: node scripts/fotos-corpo.mjs <pasta> [url]   (servidor do jogo rodando; padrão http://localhost:5173)
import { chromium } from 'playwright-core';
const D = process.argv[2];
const url = process.argv[3] ?? 'http://localhost:5173';
const b = await chromium.launch({ executablePath: '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
const p = await b.newPage({ viewport: { width: 900, height: 1000 } });
p.on('pageerror', (e) => console.log('ERR', e.message));
await p.goto(url + '/?xr-emulate&semintro&semui');
await p.waitForFunction(() => !document.querySelector('#start').disabled, {}, { timeout: 120000 });
await p.click('#start');
await p.click('#enter-vr');
await p.waitForFunction(() => window.__barman.station.ready === true, {}, { timeout: 120000 });
const pose = (head, left, right, lq = [-0.2, 0, 0, 0.98], rq = [-0.2, 0, 0, 0.98]) =>
  p.evaluate(([head, left, right, lq, rq]) => {
    const h = window.__questEmulator;
    h.position.set(0, 1.6, 0);
    h.quaternion.set(...head);
    h.controllers.left.position.set(...left);
    h.controllers.left.quaternion.set(...lq);
    h.controllers.right.position.set(...right);
    h.controllers.right.quaternion.set(...rq);
  }, [head, left, right, lq, rq]);
const effects = (fx) => p.evaluate((fx) => { const g = window.__barman.game; g.state.body.effects = fx; window.__barman.station.render(g.state); }, fx);
const shot = async (name, ms = 6000) => { await p.waitForTimeout(ms); await p.screenshot({ path: `${D}/${name}.png` }); console.log('foto', name); };
const DOWN = [-0.3, 0, 0, 0.954];
await pose(DOWN, [-0.2, 1.22, -0.38], [0.22, 1.2, -0.42]);
await shot('corpo_v1_olhando_para_baixo', 12000);
await pose([-0.12, 0, 0, 0.993], [-0.18, 1.3, -0.45], [0.2, 1.32, -0.47]);
await shot('corpo_v1_maos_a_frente');
await effects({ hand: 'left' });
await pose(DOWN, [-0.2, 1.22, -0.38], [0.22, 1.2, -0.42]);
await shot('corpo_v1_sem_mao_esquerda');
await effects({ hand: 'left', eye: 'left', blood: 'left' });
await shot('efeito_v1_olho_esquerdo_perdido_visor_esquerdo', 3000);
await effects({ hand: 'left', eye: 'right', blood: 'left' });
await shot('efeito_v1_olho_direito_perdido_visor_esquerdo', 3000);
await b.close();
