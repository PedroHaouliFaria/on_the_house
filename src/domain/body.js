// Drinks corporais: o bartender tira partes do próprio corpo (fictício) com os utensílios.
// Porta das regras do protótipo do João Guilherme (src/corporais/rodada.js, 10/12/2026)
// para o jogo verdadeiro: as partes são ingredientes especiais (como a barata), com a
// diferença de que antes de coletar é preciso extrair, e a perda fica no corpo até o fim.
import { INGREDIENTS } from './menu.js';

export const SIDES = ['left', 'right'];
export const SIDE_NAME = { left: 'esquerdo', right: 'direito' };
export const SIDE_NAME_F = { left: 'esquerda', right: 'direita' };

/** Utensílio que tira cada parte (id do item na gaveta) e o nome dele. */
export const TOOL_NAME = { syringe: 'Seringa', tweezers: 'Pinça', knife: 'Faca', pliers: 'Alicate' };

export const isBodyPart = (id) => Boolean(INGREDIENTS[id]?.body);
export const toolFor = (part) => INGREDIENTS[part]?.tool ?? null;

export function emptyBody() {
  /** effects[parte] = lado perdido ('left' | 'right' | 'center'); persiste o turno inteiro. */
  return { effects: {} };
}

const ok = (message) => ({ ok: true, message });
const fail = (message) => ({ ok: false, message });

/**
 * Extrai a parte do pedido atual.
 * action: { part, side, tool, hand }
 * - `tool`: o utensílio usado (precisa ser o da parte);
 * - `hand`: a mão que segura o utensílio ('left' | 'right'); a mão perdida não age;
 * - `side`: o lado do corpo ('left' | 'right'); o coração não tem lado.
 * A mão inteira tem de ser a do lado oposto à que segura a faca.
 */
export function extract(state, { part, side, tool, hand }) {
  const { event, body } = state;
  if (!event || event.ingredient !== part || !isBodyPart(part)) return fail('Este pedido não pede essa parte do corpo.');
  if (!state.replied) return fail('Responda ao cliente antes.');
  if (event.extracted) return fail('Essa parte já foi tirada. Pegue-a na bancada.');
  if (!SIDES.includes(hand)) return fail('Segure o utensílio com uma das mãos.');
  if (body.effects.hand === hand) return fail('Essa mão não existe mais.');
  const needed = toolFor(part);
  if (tool !== needed) return fail('Use ' + TOOL_NAME[needed].toLowerCase() + ' para isso.');
  const where = part === 'heart' ? 'center' : side;
  if (where !== 'center' && !SIDES.includes(where)) return fail('Escolha um lado do corpo.');
  if (part === 'hand' && where === hand) return fail('A faca está nessa mão. Corte a outra.');
  if (part === 'hand' && body.effects.hand) return fail('Você só tem uma mão.');
  body.effects[part] = where;
  event.extracted = true;
  const name = INGREDIENTS[part].name;
  if (part === 'blood') {
    // O sangue já sai dentro da seringa, na mão.
    event.status = 'collected';
    return ok('Sangue na seringa. Leve-a até o recipiente.');
  }
  if (part === 'heart') return ok('O peito está aberto. Pegue o coração.');
  return ok(name + ' ' + (where === 'left' ? 'do lado esquerdo' : 'do lado direito') + ' na bancada.');
}
