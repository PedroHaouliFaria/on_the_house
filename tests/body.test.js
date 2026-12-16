// Drinks corporais no jogo verdadeiro (regras de src/domain/body.js), com os mesmos casos da
// bancada de testes do João Guilherme (tests/corporais.test.js, 10/12/2026).
import assert from 'node:assert/strict';
import test from 'node:test';
import { createGame, INGREDIENTS, ORDERS } from '../src/domain/game.js';

const run = (game, type, fields = {}) => game.dispatch({ type, ...fields });
function ok(game, type, fields) {
  const r = run(game, type, fields);
  assert.ok(r.ok, type + ': ' + r.message);
  return r;
}

/** Serve o pedido atual por inteiro; `hand` segura o utensílio e `side` é o lado do corpo. */
function serve(game, hand = 'right', side = hand === 'right' ? 'left' : 'right') {
  const order = game.order;
  while (!game.state.replied) ok(game, 'reply');
  ok(game, 'selectGlass', { glass: order.glass });
  const part = order.event;
  if (part && INGREDIENTS[part].body) {
    ok(game, 'extract', { part, side, hand, tool: INGREDIENTS[part].tool });
    if (game.state.event.status !== 'collected') ok(game, 'collect', { ingredient: part });
  } else if (part) ok(game, 'collect', { ingredient: part });
  const target = order.technique === 'shake' ? 'shaker' : 'glass';
  for (const id of Object.keys(order.ingredients)) ok(game, 'add', { ingredient: id, target });
  if (order.technique === 'shake') {
    ok(game, 'toggleLid');
    ok(game, 'shake');
    ok(game, 'toggleLid');
    ok(game, 'transfer');
  }
  if (order.technique === 'stir' || order.technique === 'muddle') ok(game, order.technique);
  return ok(game, 'deliver');
}

function reach(number) {
  const game = createGame();
  ok(game, 'start');
  while (game.order.number < number) serve(game);
  return game;
}

test('BODY-01 | a Dama Pálida pede o clássico; só depois da resposta o sangue entra no lugar do tomate', () => {
  const game = reach(9);
  const order = game.order;
  assert.equal(order.customer, 'Dama Pálida');
  assert.equal(game.state.replied, false);
  assert.deepEqual(game.state.event, { ingredient: 'blood', status: 'available', body: true, extracted: false });
  ok(game, 'selectGlass', { glass: 'highball' });
  for (const id of ['vodka', 'lemon_juice', 'ice']) ok(game, 'add', { ingredient: id, target: 'glass' });
  assert.equal(run(game, 'extract', { part: 'blood', side: 'left', hand: 'right', tool: 'syringe' }).ok, false);
  assert.match(run(game, 'deliver').message, /resposta/);
  assert.equal(game.state.orderMistakes, 0);
  assert.match(ok(game, 'reply').message, /fazer com sangue/);
  assert.equal(game.state.replied, false, 'ainda falta aceitar ou recusar');
  ok(game, 'reply', { choice: 0 });
  assert.equal(game.state.replied, true);
  assert.equal(run(game, 'reply').ok, false);
  // O livro mostra o Bloody Mary clássico, com o suco de tomate que acabou.
  assert.equal(INGREDIENTS.tomato_juice.outOfStock, true);
});

test('BODY-02 | cada parte exige o utensílio certo e sai do lado escolhido', () => {
  const cases = [[9, 'blood', 'syringe'], [12, 'eye', 'tweezers'], [13, 'ear', 'knife'], [14, 'hand', 'knife'], [15, 'teeth', 'pliers'], [16, 'heart', 'knife']];
  for (const [number, part, tool] of cases) {
    const game = reach(number);
    while (!game.state.replied) ok(game, 'reply');
    assert.equal(INGREDIENTS[part].tool, tool);
    assert.equal(run(game, 'collect', { ingredient: part }).ok, false, part + ' não se coleta antes de extrair');
    const wrong = tool === 'knife' ? 'pliers' : 'knife';
    assert.equal(run(game, 'extract', { part, side: 'left', hand: 'right', tool: wrong }).ok, false);
    assert.equal(run(game, 'extract', { part: 'eye', side: 'left', hand: 'right', tool: 'tweezers' }).ok, part === 'eye');
    if (part !== 'eye') ok(game, 'extract', { part, side: 'left', hand: 'right', tool });
    assert.equal(game.state.body.effects[part], part === 'heart' ? 'center' : 'left');
    assert.equal(game.state.event.extracted, true);
    assert.equal(run(game, 'extract', { part, side: 'right', hand: 'right', tool }).ok, false, 'uma vez só');
    assert.equal(game.state.event.status, part === 'blood' ? 'collected' : 'available');
  }
});

test('BODY-03 | a mão inteira é a do lado oposto à faca e, perdida, não age mais', () => {
  const game = reach(14);
  assert.match(run(game, 'extract', { part: 'hand', side: 'right', hand: 'right', tool: 'knife' }).message, /outra/);
  ok(game, 'extract', { part: 'hand', side: 'left', hand: 'right', tool: 'knife' });
  assert.equal(game.state.body.effects.hand, 'left');
  ok(game, 'collect', { ingredient: 'hand' });
  serveRest(game);
  // Sorridente: a mão esquerda não existe; a direita segura o alicate.
  assert.equal(game.order.customer, 'Sorridente');
  assert.match(run(game, 'extract', { part: 'teeth', side: 'left', hand: 'left', tool: 'pliers' }).message, /não existe/);
  ok(game, 'extract', { part: 'teeth', side: 'left', hand: 'right', tool: 'pliers' });
});

/** Termina o pedido atual (a parte já está coletada). */
function serveRest(game) {
  const order = game.order;
  ok(game, 'selectGlass', { glass: order.glass });
  const target = order.technique === 'shake' ? 'shaker' : 'glass';
  for (const id of Object.keys(order.ingredients)) ok(game, 'add', { ingredient: id, target });
  if (order.technique === 'stir') ok(game, 'stir');
  ok(game, 'deliver');
}

test('BODY-04 | lavar o copo não pede outra parte do corpo: a mesma volta para a bancada', () => {
  const game = reach(12);
  while (!game.state.replied) ok(game, 'reply');
  ok(game, 'selectGlass', { glass: 'coupe' });
  ok(game, 'extract', { part: 'eye', side: 'right', hand: 'left', tool: 'tweezers' });
  ok(game, 'collect', { ingredient: 'eye' });
  ok(game, 'add', { ingredient: 'eye', target: 'glass' });
  assert.equal(game.state.event.status, 'used');
  ok(game, 'rinse', { target: 'glass' });
  assert.deepEqual(game.state.event, { ingredient: 'eye', status: 'available', body: true, extracted: true });
  assert.equal(run(game, 'extract', { part: 'eye', side: 'left', hand: 'left', tool: 'tweezers' }).ok, false);
  ok(game, 'collect', { ingredient: 'eye' });
  ok(game, 'discardSpecial');
  ok(game, 'collect', { ingredient: 'eye' });
  assert.equal(game.state.body.effects.eye, 'right');
});

test('BODY-05 | as perdas ficam até o fim; a Última Batida mata o bartender e o reinício devolve o corpo', () => {
  const game = createGame();
  ok(game, 'start');
  while (game.state.phase === 'playing') serve(game);
  assert.equal(game.state.dead, true);
  assert.equal(game.state.completed, ORDERS.length);
  assert.deepEqual(Object.keys(game.state.body.effects).sort(), ['blood', 'ear', 'eye', 'hand', 'heart', 'teeth']);
  ok(game, 'restart');
  assert.deepEqual(game.state.body.effects, {});
  assert.equal(game.state.dead, false);
});

test('BODY-06 | ingredientes corporais não aparecem como garrafa nem como porção do bar', () => {
  for (const [id, info] of Object.entries(INGREDIENTS)) {
    if (info.body) assert.ok(info.special && info.tool, id);
  }
  assert.equal(INGREDIENTS.angostura.kind, 'liquid');
  assert.equal(INGREDIENTS.licor_cafe.kind, 'liquid');
});
