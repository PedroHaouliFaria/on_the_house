// Ensaio de navegador da v2 (React Three Fiber): serve o jogo com Vite, joga os
// 16 pedidos pelos objetos 3D (os drinks corporais tiram a parte do corpo pelo Caderno,
// porque o gesto no corpo é do VR), testa o arremesso com Rapier, reinicia e joga os
// 15 de novo pelo Caderno. Uso: npm run test:browser
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { mkdir } from 'node:fs/promises';
import { chromium } from 'playwright-core';

const evidence = process.env.BAR_EVIDENCE_DIR;
const chrome =
  process.env.CHROME_BIN ||
  ['/Applications/Google Chrome.app/Contents/MacOS/Google Chrome', '/usr/bin/google-chrome', '/usr/bin/chromium', '/usr/bin/chromium-browser'].find(
    existsSync,
  );
let server, browser;

async function serve() {
  if (process.env.BAR_TEST_URL) return process.env.BAR_TEST_URL;
  const port = 5199;
  server = spawn('npx', ['vite', '--port', String(port), '--strictPort', '--bypass-lock'], { stdio: ['ignore', 'pipe', 'pipe'] });
  await new Promise((resolve, reject) => {
    server.stdout.on('data', (d) => /ready|Local:/i.test(String(d)) && resolve());
    server.on('exit', () => reject(Error('Vite encerrou antes de iniciar.')));
  });
  return 'http://localhost:' + port;
}

try {
  const url = await serve();
  browser = await chromium.launch({ executablePath: chrome, args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  const errors = [];
  page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
  page.on('pageerror', (e) => errors.push(e.message));
  const click = (id) => page.locator('#' + id).click();
  const feedback = () => page.locator('#feedback').innerText();
  /** Caderno: escolhe a primeira resposta `steps` vezes (o botão aparece quando a cena acaba). */
  const notebookTalk = async (steps) => {
    for (let i = 0; i < steps; i++) {
      await page.locator('#reply-0').waitFor({ timeout: 240000 });
      await click('reply-0');
      await page.waitForTimeout(150);
    }
  };
  const shot = async (name) => {
    if (!evidence) return;
    await mkdir(evidence, { recursive: true });
    await page.screenshot({ path: evidence + '/' + name + '.png' });
  };

  // ?leve: sem sombras e pós-processamento (o Chrome do ensaio não tem GPU); a mecânica é a mesma.
  await page.goto(url + '/?leve');
  await page.waitForFunction(() => !document.querySelector('#start').disabled, {}, { timeout: 30000 });
  const layout = await page.evaluate(() => {
    const canvas = document.querySelector('.stage canvas').getBoundingClientRect();
    return { full: Math.abs(canvas.width - innerWidth) < 1 && Math.abs(canvas.top) < 1 && Math.abs(canvas.bottom - innerHeight) < 1 };
  });
  assert.ok(layout.full, 'A cena ocupa a janela inteira');
  await shot('entrada');

  // ---- Os 9 pedidos pelos objetos 3D (mouse e tecla E) ----
  const clickItem = async (id, look = id) => {
    await page.evaluate((key) => window.__barman.station.lookAt(key), look);
    await page.waitForTimeout(120);
    const p = await page.evaluate((key) => window.__barman.station.locate(key), id);
    assert.ok(p, 'Objeto visível na tela: ' + id);
    await page.mouse.move(p.x, p.y);
    await page.mouse.click(p.x, p.y);
    await page.waitForTimeout(120);
  };
  const expect = async (pattern, what) => assert.match(await feedback(), pattern, what);
  // Olha para o teto e clica: nenhum objeto sob o mouse.
  const clickEmpty = async () => {
    await page.evaluate(() => window.__barman.station.lookAt([0, 3.2, -1.2]));
    await page.waitForTimeout(100);
    await page.mouse.move(720, 470);
    await page.mouse.click(720, 470);
    await page.waitForTimeout(120);
  };
  const state = () => page.evaluate(() => JSON.parse(JSON.stringify(window.__barman.game.state)));
  const chooseGlass = async (type) => {
    await clickItem('choose-' + type);
    assert.equal((await state()).glass.type, type, 'copo escolhido na estante');
  };
  const pour = async (bottle, into) => {
    await clickItem(bottle);
    await expect(/em mãos/);
    await clickItem(into);
    await expect(into === 'glass' ? /no copo/ : /na coqueteleira/, bottle + ' em ' + into);
    await clickItem('slot-' + bottle);
    await expect(/no seu lugar/);
  };
  const portion = async (id, into) => {
    await clickItem('bin-' + id);
    await clickItem(into);
    await expect(into === 'glass' ? /no copo/ : /na coqueteleira/, id + ' em ' + into);
  };
  const sugar = async (into) => {
    await clickItem('spoon');
    await clickItem('sugar');
    await expect(/porção de açúcar/);
    await clickItem(into);
    await expect(/Açúcar/);
  };
  const muddle = async () => {
    await clickItem('pestle');
    await clickItem('glass');
    await expect(/macerados/);
  };
  const stir = async () => {
    await clickItem('spoon');
    await clickItem('glass');
    await expect(/mexidos/);
  };
  const special = async (id, into = 'glass') => {
    await clickItem('event-' + id);
    await expect(/em mãos/, 'coletou ' + id);
    await clickItem(into);
    await expect(/no copo|na coqueteleira/, id + ' depositado');
  };
  const shakeAndTransfer = async () => {
    await clickItem('lid');
    await clickItem('shaker');
    await expect(/fechada/);
    await clickItem('shaker');
    await page.evaluate(() => window.__barman.station.lookAt([0, 3.2, -1.2]));
    await page.mouse.move(720, 470);
    await page.keyboard.press('KeyE');
    await page.waitForTimeout(120);
    await expect(/Batido/);
    await clickEmpty();
    await clickItem('lid', 'shaker');
    await expect(/aberta|em mãos/);
    await clickEmpty();
    assert.equal((await state()).shaker.closed, false, 'tampa aberta');
    await clickItem('shaker');
    await clickItem('glass');
    await expect(/transferido/);
    await clickEmpty();
  };
  // Drinks corporais no computador: o gesto no corpo é do VR; aqui a parte sai pelo Caderno.
  const extractByNotebook = async () => {
    await click('open-notebook');
    await page.locator('[data-page="bench"]').click();
    await click('event-left');
    await expect(/na bancada|na seringa|peito está aberto/, 'parte tirada do corpo');
    await page.keyboard.press('Escape');
    await page.waitForTimeout(150);
  };
  const bodyPart = async (id, into = 'glass') => {
    await extractByNotebook();
    await page.waitForFunction((key) => window.__barman.station.locate('event-' + key), id, { timeout: 5000 });
    await special(id, into);
  };
  // Conversas com escolhas (conversation.js): `path` é a resposta escolhida em cada fala.
  // Sem GPU o cliente demora a atravessar o salão; as plaquetas só aparecem quando ele chega ao
  // balcão e a cena da vez acaba (luzes, Proprietário).
  const talkThrough = async (path, closing) => {
    for (const choice of path) {
      await page.waitForFunction((id) => window.__barman.station.isShown(id), 'reply-' + choice, { timeout: 240000, polling: 500 });
      await clickItem('reply-' + choice);
    }
    assert.equal((await state()).replied, true, 'conversa encerrada');
    await expect(closing, 'última fala do cliente');
  };
  const serve3d = async (name) => {
    await clickItem('glass');
    await clickItem('receiving-hand');
    await expect(new RegExp(name + ' aprovado'), 'entrega de ' + name);
    await shot('3d-' + name.toLowerCase().replace(/\W+/g, '-'));
  };

  await click('start');
  assert.ok(await page.locator('#title-card').isHidden(), 'A tela de abertura some ao abrir o bar');
  // 1 Cuba Libre
  await chooseGlass('highball');
  for (const bottle of ['rum', 'cola']) await pour(bottle, 'glass');
  await portion('lime', 'glass');
  await portion('ice', 'glass');
  await serve3d('Cuba Libre');
  // 2 Caipirinha
  await chooseGlass('rocks');
  await portion('lime', 'glass');
  await sugar('glass');
  await muddle();
  await pour('cachaca', 'glass');
  await portion('ice', 'glass');
  await serve3d('Caipirinha');
  // 3 Whiskey Sour
  await chooseGlass('coupe');
  for (const bottle of ['whisky', 'lemon_juice', 'sugar_syrup']) await pour(bottle, 'shaker');
  await portion('ice', 'shaker');
  await shakeAndTransfer();
  await serve3d('Whiskey Sour');
  // 4 Margarita
  await chooseGlass('coupe');
  for (const bottle of ['tequila', 'orange_liqueur', 'lemon_juice']) await pour(bottle, 'shaker');
  await portion('ice', 'shaker');
  await shakeAndTransfer();
  await serve3d('Margarita');
  // 5 Negroni com barata
  await chooseGlass('rocks');
  for (const bottle of ['gin', 'campari', 'sweet_vermouth']) await pour(bottle, 'glass');
  await portion('ice', 'glass');
  await special('cockroach');
  await stir();
  await serve3d('Negroni com barata');
  // 6 Mojito
  await chooseGlass('highball');
  await portion('lime', 'glass');
  await sugar('glass');
  await muddle();
  await pour('rum', 'glass');
  await portion('mint', 'glass');
  await pour('soda_water', 'glass');
  await portion('ice', 'glass');
  await serve3d('Mojito');
  // 7 Dry Martini
  await chooseGlass('coupe');
  for (const bottle of ['gin', 'dry_vermouth']) await pour(bottle, 'glass');
  await portion('ice', 'glass');
  await stir();
  await serve3d('Dry Martini');
  // 8 Moscow Mule com gosma
  await chooseGlass('mug');
  for (const bottle of ['vodka', 'ginger_beer', 'lemon_juice']) await pour(bottle, 'glass');
  await portion('ice', 'glass');
  await special('slug_slime');
  await serve3d('Moscow Mule com gosma');
  // 9 Bloody Mary com sangue (conversa, seringa): recusa, as luzes piscam e ele cede
  await talkThrough([0, 1, 0], /voltar a ser gentil/);
  await chooseGlass('highball');
  for (const bottle of ['vodka', 'lemon_juice']) await pour(bottle, 'glass');
  await portion('ice', 'glass');
  await extractByNotebook();
  assert.equal((await state()).event.status, 'collected', 'sangue na seringa');
  await click('open-notebook');
  await page.selectOption('#target', 'glass');
  await click('event-action');
  await expect(/Sangue no copo/);
  await page.keyboard.press('Escape');
  await serve3d('Bloody Mary com sangue');
  // 10 Martini com aranha
  await chooseGlass('coupe');
  for (const bottle of ['gin', 'dry_vermouth']) await pour(bottle, 'glass');
  await portion('ice', 'glass');
  await special('spider');
  await stir();
  await serve3d('Martini com aranha');
  // 11 Gin-tônica (Desavisada)
  await chooseGlass('highball');
  for (const bottle of ['gin', 'tonic_water']) await pour(bottle, 'glass');
  await portion('lime', 'glass');
  await portion('ice', 'glass');
  await serve3d('Gin-tônica');
  // 12 Dry Martini com olho: recusa até tentar ir embora; o Proprietário aparece e o salão encara
  await talkThrough([1, 0, 0, 0], /avental de volta/);
  await chooseGlass('coupe');
  for (const bottle of ['gin', 'dry_vermouth']) await pour(bottle, 'glass');
  await portion('ice', 'glass');
  await bodyPart('eye');
  await stir();
  await serve3d('Dry Martini com olho');
  // 13 Old Fashioned com orelha
  await chooseGlass('rocks');
  await pour('whisky', 'glass');
  await sugar('glass');
  await pour('angostura', 'glass');
  await portion('ice', 'glass');
  await bodyPart('ear');
  await stir();
  await serve3d('Old Fashioned com orelha');
  // 14 Black Russian com mão inteira
  await chooseGlass('rocks');
  for (const bottle of ['vodka', 'licor_cafe']) await pour(bottle, 'glass');
  await portion('ice', 'glass');
  await bodyPart('hand');
  await serve3d('Black Russian com mão inteira');
  // 15 Daiquiri com dentes
  await chooseGlass('coupe');
  for (const bottle of ['rum', 'lemon_juice', 'sugar_syrup']) await pour(bottle, 'shaker');
  await portion('ice', 'shaker');
  await bodyPart('teeth', 'shaker');
  await shakeAndTransfer();
  await serve3d('Daiquiri com dentes');
  // 16 Última Batida com coração: o bartender morre
  await chooseGlass('rocks');
  for (const bottle of ['rum', 'licor_cafe']) await pour(bottle, 'glass');
  await portion('ice', 'glass');
  await bodyPart('heart');
  await clickItem('glass');
  await clickItem('receiving-hand');
  await expect(/Você morreu/, 'a Última Batida encerra o turno');
  await shot('3d-ultima-batida');
  const end = await state();
  assert.equal(end.phase, 'finished');
  assert.equal(end.dead, true);
  assert.deepEqual(Object.keys(end.body.effects).sort(), ['blood', 'ear', 'eye', 'hand', 'heart', 'teeth']);
  console.log('Os 16 pedidos pelos objetos 3D: ok');
  await click('turn-control');
  assert.equal((await state()).phase, 'playing');
  await chooseGlass('highball');

  // ---- Arremesso (Q) com física Rapier ----
  await clickItem('spoon');
  await page.evaluate(() => window.__barman.station.lookAt([0, 1.75, -3]));
  const before = await page.evaluate(() => window.__barman.game.state.phase);
  assert.equal(before, 'playing');
  const held = await page.evaluate(() => window.__barman.station.where('spoon'));
  await page.keyboard.press('KeyQ');
  const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
  const spoonAt = () => page.evaluate(() => window.__barman.station.where('spoon'));
  // Sem GPU a física anda em câmera lenta: espera pelo movimento, não por um tempo fixo.
  let flying = held;
  for (let i = 0; i < 40 && dist(held, flying) <= 0.3; i++) {
    await page.waitForTimeout(250);
    flying = await spoonAt();
  }
  assert.ok(dist(held, flying) > 0.3, 'A colher voou: ' + JSON.stringify([held, flying]));
  let rest = await spoonAt(),
    still = rest;
  for (let i = 0; i < 60; i++) {
    await page.waitForTimeout(700);
    still = await spoonAt();
    if (dist(rest, still) < 0.005) break;
    rest = still;
  }
  assert.ok(rest.y > -0.05 && rest.y < 1.3, 'A colher caiu sobre uma superfície: ' + JSON.stringify(rest));
  assert.ok(dist(rest, still) < 0.01, 'A colher repousou');
  console.log('Arremesso: ok');

  // ---- Pedidos 1 a 16 pelo Caderno (preparo assistido), depois de reiniciar ----
  await click('open-notebook');
  const tab = (name) => page.locator('[data-page="' + name + '"]').click();
  const command = (name) => page.locator('[data-command="' + name + '"]').click();
  const add = async (target, ...ids) => {
    await page.selectOption('#target', target);
    for (const id of ids) {
      if (id === 'special') {
        await click('event-action');
        await click('event-action');
        continue;
      }
      if (id === 'body') {
        // tira a parte do corpo e põe no recipiente (o sangue já sai na seringa)
        await click('event-left');
        if ((await state()).event.status !== 'collected') await click('event-action');
        await click('event-action');
        continue;
      }
      await page.selectOption('#ingredient', id);
      if (id === 'sugar') await click('add');
      await click('add');
    }
  };
  const deliver = async (name) => {
    await tab('order');
    await command('deliver');
    assert.match(await feedback(), new RegExp(name + ' aprovado'));
  };
  const glass = (type) => page.selectOption('#glass-type', type);
  // Pedido 1 já vem com o copo do reinício; volta a ele antes de seguir pelo Caderno.
  await tab('bench');
  await add('glass', 'rum', 'cola', 'lime', 'ice');
  await deliver('Cuba Libre');
  const shake = async () => {
    await command('toggleLid');
    await command('shake');
    await command('toggleLid');
    await command('transfer');
  };
  // 2 Caipirinha
  await tab('bench');
  await glass('rocks');
  await add('glass', 'lime', 'sugar');
  await command('muddle');
  await add('glass', 'cachaca', 'ice');
  await deliver('Caipirinha');
  // 3 Whiskey Sour
  await tab('bench');
  await glass('coupe');
  await add('shaker', 'whisky', 'lemon_juice', 'sugar_syrup', 'ice');
  await shake();
  await deliver('Whiskey Sour');
  // 4 Margarita
  await tab('bench');
  await glass('coupe');
  await add('shaker', 'tequila', 'orange_liqueur', 'lemon_juice', 'ice');
  await shake();
  await deliver('Margarita');
  // 5 Negroni com barata
  await tab('bench');
  await glass('rocks');
  await add('glass', 'gin', 'campari', 'sweet_vermouth', 'ice', 'special');
  await command('stir');
  await deliver('Negroni com barata');
  // 6 Mojito
  await tab('bench');
  await glass('highball');
  await add('glass', 'lime', 'sugar');
  await command('muddle');
  await add('glass', 'rum', 'mint', 'soda_water', 'ice');
  await deliver('Mojito');
  // 7 Dry Martini
  await tab('bench');
  await glass('coupe');
  await add('glass', 'gin', 'dry_vermouth', 'ice');
  await command('stir');
  await deliver('Dry Martini');
  // 8 Moscow Mule com gosma
  await tab('bench');
  await glass('mug');
  await add('glass', 'vodka', 'ginger_beer', 'lemon_juice', 'ice', 'special');
  await deliver('Moscow Mule com gosma');
  // 9 Bloody Mary com sangue: aceita de primeira (caderno)
  await tab('order');
  await notebookTalk(2);
  await tab('bench');
  await glass('highball');
  await add('glass', 'vodka', 'lemon_juice', 'ice', 'body');
  await deliver('Bloody Mary com sangue');
  // 10 Martini com aranha
  await tab('bench');
  await glass('coupe');
  await add('glass', 'gin', 'dry_vermouth', 'ice', 'special');
  await command('stir');
  await deliver('Martini com aranha');
  // 11 Gin-tônica
  await tab('bench');
  await glass('highball');
  await add('glass', 'gin', 'tonic_water', 'lime', 'ice');
  await deliver('Gin-tônica');
  // 12 Dry Martini com olho: aceita de primeira (caderno)
  await tab('order');
  await notebookTalk(1);
  await tab('bench');
  await glass('coupe');
  await add('glass', 'gin', 'dry_vermouth', 'ice', 'body');
  await command('stir');
  await deliver('Dry Martini com olho');
  // 13 Old Fashioned com orelha
  await tab('bench');
  await glass('rocks');
  await add('glass', 'whisky', 'sugar', 'angostura', 'ice', 'body');
  await command('stir');
  await deliver('Old Fashioned com orelha');
  // 14 Black Russian com mão inteira
  await tab('bench');
  await glass('rocks');
  await add('glass', 'vodka', 'licor_cafe', 'ice', 'body');
  await deliver('Black Russian com mão inteira');
  // 15 Daiquiri com dentes
  await tab('bench');
  await glass('coupe');
  await add('shaker', 'rum', 'lemon_juice', 'sugar_syrup', 'ice', 'body');
  await shake();
  await deliver('Daiquiri com dentes');
  // 16 Última Batida com coração
  await tab('bench');
  await glass('rocks');
  await add('glass', 'rum', 'licor_cafe', 'ice', 'body');
  await tab('order');
  await command('deliver');
  assert.match(await feedback(), /Você morreu/);
  assert.equal(await page.evaluate(() => window.__barman.game.state.phase), 'finished');
  assert.ok(await page.locator('#end').isVisible());
  console.log('Os 16 pedidos pelo Caderno: ok');
  await command('restart');
  assert.equal(await page.evaluate(() => window.__barman.game.state.orderIndex), 0);
  console.log('Reinício: ok');

  assert.deepEqual(errors, [], 'Sem erros no console');
  console.log('Ensaio de navegador aprovado.');
} finally {
  await browser?.close();
  server?.kill();
}
