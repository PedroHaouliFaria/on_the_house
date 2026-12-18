// Rota /demo (Felipe, 17/12/2026): o jogo é exatamente o mesmo (introdução, tutorial, preparo,
// conversas, corpo), só que o turno tem seis clientes, nesta ordem, um atrás do outro como no
// jogo normal (um levanta, o próximo senta). Sem /demo nada muda.
//
// v2 da ordem (Felipe, 17/12/2026, mesma noite): sai o Negroni com barata e a orelha vem antes
// dos dentes: Whiskey Sour, Bloody Mary com sangue, olho, mão, orelha e dentes.
//
// Cada entrada é o `id` de um pedido de ORDERS (menu.js). O horário é o da demo, para o relógio
// andar sempre para a frente (no jogo normal a Audição vem antes do Black Russian).

export const DEMO_SEQUENCE = [
  { id: 'whiskey_sour', time: '22h30' }, // 1 Whiskey Sour (Aposentado)
  { id: 'bloody_mary_blood', time: '00h00' }, // 2 Bloody Mary com sangue (Dama Pálida)
  { id: 'dry_martini_eye', time: '00h45' }, // 3 Dry Martini com olho (Cego)
  { id: 'black_russian_hand', time: '01h00' }, // 4 Black Russian com mão inteira (Colecionador)
  { id: 'old_fashioned_ear', time: '01h15' }, // 5 A Audição: Old Fashioned com orelha (Sem-Rosto)
  { id: 'daiquiri_teeth', time: '01h30' }, // 6 Daiquiri com dentes (Sorridente)
];

/** `/demo` ou `/demo/` (também sob um caminho base, como `/jogo/demo`). */
export function isDemoPath(path) {
  return /(^|\/)demo\/?$/.test(path ?? '');
}

/** Estamos na rota /demo? (fora do navegador, nos testes, nunca.) */
export const DEMO = isDemoPath(globalThis.location?.pathname);

/**
 * Os pedidos da demo, na ordem dela. `origin` é o índice do pedido no jogo completo: as listas
 * paralelas a ORDERS (os modelos dos clientes em art-bar.ts) usam o mesmo índice.
 */
export function demoOrders(all) {
  return DEMO_SEQUENCE.map((step, index) => {
    const origin = all.findIndex((order) => order.id === step.id);
    if (origin < 0) throw new Error('Pedido da demo não existe: ' + step.id);
    return { origin, order: { ...all[origin], number: index + 1, time: step.time } };
  });
}
