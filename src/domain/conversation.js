// Conversas com escolhas antes de alguns pedidos estranhos (Felipe, 14/12/2026: "ao inves de a
// gente so fazer, vamos ter esas interacao"; "nao gosto de so falarmos tudo bem").
//
// Cada pedido pode ter `conversation`: nós com uma fala e as respostas do bartender.
//   { line, speaker?: 'customer' | 'barman' | 'owner', voice?, cue?: 'flicker' | 'owner',
//     wait?: segundos até as respostas aparecerem (a cena toca antes),
//     then?: { line, voice? } — resposta do cliente logo depois de uma fala do bartender (a cena
//       mostra a fala dele, depois a do cliente falando em gibberish, e só então as respostas),
//     choices: [{ text, next?: id do próximo nó, closing?: última fala do cliente }] }
// O primeiro nó é `start`. Uma resposta sem `next` encerra a conversa e libera o preparo.
// Regras puras: o tempo de espera (`wait`) e os efeitos (`cue`) são da cena (station.ts).

export const SPEAKER_NAME = { barman: 'Você', owner: 'Proprietário' };

/** Confere a árvore de um pedido; lança erro se algum `next` não existe ou se ela não termina. */
export function checkConversation(order) {
  const tree = order.conversation;
  if (!tree) return;
  if (!tree.start) throw new Error('Conversa sem nó inicial: ' + order.id);
  for (const [id, node] of Object.entries(tree)) {
    if (!node.line || !node.choices?.length) throw new Error('Nó de conversa vazio: ' + order.id + '.' + id);
    for (const choice of node.choices) {
      if (!choice.text) throw new Error('Resposta sem texto: ' + order.id + '.' + id);
      if (choice.next && !tree[choice.next]) throw new Error('Resposta leva a nó inexistente: ' + order.id + '.' + choice.next);
    }
  }
  // Toda conversa precisa ter saída: seguindo a primeira resposta de cada nó chega-se ao fim.
  const seen = new Set();
  for (let id = 'start'; id; id = tree[id].choices[0].next) {
    if (seen.has(id)) throw new Error('Conversa sem fim: ' + order.id);
    seen.add(id);
  }
}

/** O que a conversa mostra agora: quem fala, a fala e as respostas (ou null se já acabou). */
export function talkView(order, talk) {
  const node = talk && order?.conversation?.[talk];
  if (!node) return null;
  const speaker = node.speaker ?? 'customer';
  return {
    id: talk,
    speaker,
    name: speaker === 'customer' ? order.customer : SPEAKER_NAME[speaker],
    line: node.line,
    voice: node.voice ?? null,
    cue: node.cue ?? null,
    wait: node.wait ?? 0,
    choices: node.choices.map((c) => c.text),
    then: node.then ? { name: order.customer, speaker: 'customer', line: node.then.line, voice: node.then.voice ?? 'pedido' } : null,
  };
}

/**
 * Escolhe a resposta `index` do nó atual. Muda state.talk / state.replied / state.closing.
 * Devolve { ok, message }.
 */
export function answer(state, order, index = 0) {
  const node = state.talk && order?.conversation?.[state.talk];
  if (!node) return { ok: false, message: 'Não há nada a responder agora.' };
  const choice = node.choices[index];
  if (!choice) return { ok: false, message: 'Essa resposta não existe.' };
  if (choice.next) {
    state.talk = choice.next;
    const next = order.conversation[choice.next];
    const speaker = next.speaker ?? 'customer';
    const name = speaker === 'customer' ? order.customer : SPEAKER_NAME[speaker];
    return { ok: true, message: name + ': “' + next.line + '”' };
  }
  state.talk = null;
  state.replied = true;
  state.closing = choice.closing ?? '';
  return { ok: true, message: order.customer + ': “' + (state.closing || order.dialogue) + '”' };
}
