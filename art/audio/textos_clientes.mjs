// Textos das falas dos clientes (o que a legenda mostra), para o gibberish de art/audio/gerar_falas_clientes.py.
// Uso: node art/audio/textos_clientes.mjs > art/audio/falas_clientes.json
import { ORDERS } from '../../src/domain/menu.js';
import { complaintFor } from '../../src/domain/complaints.js';

const out = ORDERS.map((order) => ({
  id: order.id,
  customer: order.customer,
  pedido: order.dialogue,
  pergunta: order.conversation?.ask ?? null,
  // uma reclamação por nível de irritação (o texto muda com o erro; o tom e o tamanho, não)
  reclama: [1, 2, 3].map((n) => complaintFor(order, { kind: 'technique', code: 'notShaken' }, n)),
}));
console.log(JSON.stringify(out, null, 2));
