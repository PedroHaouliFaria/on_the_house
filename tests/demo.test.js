// Rota /demo: seis clientes fixos, na ordem pedida pelo Felipe (17/12/2026).
import assert from 'node:assert/strict';
import test from 'node:test';
import { DEMO, DEMO_SEQUENCE, demoOrders, isDemoPath } from '../src/domain/demo.js';
import { ORDERS, ORDER_ORIGIN } from '../src/domain/menu.js';

test('só a rota /demo liga a demo', () => {
  assert.equal(DEMO, false, 'fora do navegador o jogo é o normal');
  assert.deepEqual(ORDER_ORIGIN, ORDERS.map((_, i) => i));
  for (const p of ['/demo', '/demo/', '/jogo/demo']) assert.ok(isDemoPath(p), p);
  for (const p of ['/', '/index.html', '/demonio', '/estilos.html', '']) assert.ok(!isDemoPath(p), p);
});

test('a demo tem os seis pedidos na ordem e o relógio só anda para a frente', () => {
  const picked = demoOrders(ORDERS);
  assert.deepEqual(picked.map((p) => p.order.name), [
    'Whiskey Sour',
    'Bloody Mary com sangue',
    'Dry Martini com olho',
    'Black Russian com mão inteira',
    'Old Fashioned com orelha',
    'Daiquiri com dentes',
  ]);
  assert.deepEqual(picked.map((p) => p.order.number), [1, 2, 3, 4, 5, 6]);
  const minutes = (t) => ((Number(t.slice(0, 2)) + 12) % 24) * 60 + Number(t.slice(3));
  const times = picked.map((p) => minutes(p.order.time));
  assert.deepEqual([...times].sort((a, b) => a - b), times);
  for (const p of picked) assert.equal(ORDERS[p.origin].id, p.order.id);
  assert.ok(picked.every((p) => !p.order.final), 'a demo termina sem a Última Batida');
  assert.equal(DEMO_SEQUENCE.length, 6);
});
