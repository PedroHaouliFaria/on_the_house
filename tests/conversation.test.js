// Conversas com escolhas (Felipe, 14/12/2026): Bloody Mary com sangue e o pedido do Cego.
import assert from 'node:assert/strict';
import test from 'node:test';
import { createGame } from '../src/domain/game.js';

const reply = (game, choice) => game.dispatch({ type: 'reply', choice });
const startAt = (number) => {
  const game = createGame(number - 1);
  game.dispatch({ type: 'start' });
  return game;
};

test('TALK-01 | Bloody Mary: o tomate acabou, aceitar o sangue libera o preparo com fala própria', () => {
  const game = startAt(9);
  assert.equal(game.talk.id, 'start');
  assert.equal(game.talk.choices.length, 1);
  assert.match(game.line.line, /Bloody Mary/);
  assert.ok(reply(game, 0).ok);
  assert.equal(game.talk.id, 'blood');
  assert.deepEqual(game.talk.choices.length, 2);
  assert.doesNotMatch(game.talk.choices[0], /^tudo bem/i, 'nada de "Tudo bem" seco');
  assert.ok(reply(game, 0).ok);
  assert.equal(game.state.replied, true);
  assert.equal(game.talk, null);
  assert.match(game.line.line, /casa cuida/);
});

test('TALK-02 | Bloody Mary: recusar faz o barman falar e as luzes piscarem até ele ceder', () => {
  const game = startAt(9);
  reply(game, 0);
  assert.ok(reply(game, 1).ok);
  assert.equal(game.talk.speaker, 'barman');
  assert.equal(game.talk.name, 'Você');
  assert.equal(game.talk.cue, 'flicker');
  assert.equal(game.talk.choices.length, 1, 'uma caixa só: ceder');
  assert.ok(game.talk.wait > 0);
  assert.equal(game.dispatch({ type: 'deliver' }).ok, false);
  reply(game, 0);
  assert.equal(game.state.replied, true);
  assert.match(game.line.line, /voltar a ser gentil/);
});

test('TALK-03 | Cego: aceitar o olho de primeira', () => {
  const game = startAt(12);
  assert.equal(game.order.customer, 'Cego');
  assert.match(game.talk.line, /um olho seu/);
  reply(game, 0);
  assert.equal(game.state.replied, true);
  assert.match(game.line.line, /provar a diferença/);
});

test('TALK-04 | Cego: recusar até o fim chama o Proprietário (cena do contrato) e depois libera o olho', () => {
  const game = startAt(12);
  assert.equal(game.dispatch({ type: 'extract', part: 'eye', side: 'left', hand: 'right', tool: 'tweezers' }).ok, false);
  reply(game, 1);
  assert.equal(game.talk.id, 'insist');
  assert.equal(game.talk.speaker, 'customer');
  reply(game, 0);
  assert.equal(game.talk.speaker, 'barman');
  assert.match(game.talk.choices[0], /ir embora/i);
  reply(game, 0);
  assert.equal(game.talk.speaker, 'owner');
  assert.equal(game.talk.name, 'Proprietário');
  assert.equal(game.talk.line, 'Você assinou o contrato. Foi com a mão direita, lembra?');
  assert.equal(game.talk.cue, 'owner');
  assert.equal(game.talk.choices.length, 1);
  reply(game, 0);
  assert.equal(game.state.replied, true);
  assert.ok(game.dispatch({ type: 'extract', part: 'eye', side: 'left', hand: 'right', tool: 'tweezers' }).ok);
});

test('TALK-05 | resposta que não existe é recusada; martini e gin-tônica não têm conversa', () => {
  const game = startAt(9);
  assert.equal(reply(game, 5).ok, false);
  for (const n of [10, 11]) assert.equal(startAt(n).talk, null);
});
