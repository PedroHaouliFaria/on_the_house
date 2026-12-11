import { ORDERS, SAMPLE_END_TIME } from './menu.js';
import { complaintFor, diagnose, ticketNotes } from './complaints.js';
import { emptyGlass, emptyShaker, prepare, validateDrink } from './preparation.js';
import { emptyBody, extract, isBodyPart } from './body.js';

export { BOOK_RECIPES, GLASSES, INGREDIENTS, ORDERS } from './menu.js';

// As reclamações (com a personalidade de cada cliente e o erro de verdade) ficam em
// complaints.js. O diagnóstico do último erro fica em state.problem (comanda e rosto do cliente).

function initialState() {
  return {
    phase: 'menu',
    paused: false,
    completed: 0,
    tips: 0,
    orderMistakes: 0,
    complaint: '',
    /** último erro do pedido atual (diagnose) e as anotações da comanda */
    problem: null,
    notes: [],
    orderIndex: 0,
    event: null,
    /** partes do corpo já tiradas (persistem o turno todo) */
    body: emptyBody(),
    /** pedido com conversa (Dama Pálida): o bartender já respondeu? */
    replied: true,
    /** o coração foi servido: o bartender morreu no fim do turno */
    dead: false,
    glass: emptyGlass(null),
    shaker: emptyShaker(),
    feedback: 'Inicie o atendimento.',
  };
}

function eventFor(order) {
  if (!order?.event) return null;
  // Parte do corpo: só pode ser coletada depois de extraída (body.js).
  return isBodyPart(order.event)
    ? { ingredient: order.event, status: 'available', body: true, extracted: false }
    : { ingredient: order.event, status: 'available' };
}

/**
 * `startAt`: índice do primeiro pedido (0 = Executivo). Para testar direto um cliente
 * (Felipe, 11/12/2026: "quero testar logo as estranhezas"): `?pedido=5` na URL.
 */
export function createGame(startAt = 0) {
  let state = initialState();
  const first = Math.max(0, Math.min(ORDERS.length - 1, Math.floor(startAt) || 0));

  function report(ok, message) {
    state.feedback = message;
    return { ok, message };
  }

  function deliver() {
    const order = ORDERS[state.orderIndex];
    if (!state.glass.type) return report(false, 'Pegue um copo na estante.');
    if (!state.replied) return report(false, order.customer + ' ainda espera a sua resposta.');
    const problem = diagnose(state.glass, order);
    if (problem) {
      state.orderMistakes++;
      state.problem = problem;
      state.notes = ticketNotes(problem);
      state.complaint = complaintFor(order, problem, state.orderMistakes);
      state.glass.returned = Object.keys(state.glass.ingredients).length > 0;
      return report(state.glass.returned,
        order.customer + ' devolveu o copo. “' + state.complaint + '”');
    }
    state.complaint = '';
    state.problem = null;
    state.notes = [];

    const tip = [10, 3][state.orderMistakes] ?? 0;
    state.tips += tip;
    state.orderMistakes = 0;
    state.completed++;
    state.orderIndex++;
    const next = ORDERS[state.orderIndex];
    state.event = eventFor(next);
    state.replied = !next?.conversation;
    state.glass = emptyGlass(null);
    state.shaker = emptyShaker();
    if (order.final) {
      // A Última Batida: o Proprietário bebe o coração e o turno acaba com o bartender morto.
      state.phase = 'finished';
      state.dead = true;
      return report(true, 'O Proprietário bebe. Seu coração dá a última batida. Você morreu.');
    }
    if (!next) {
      state.phase = 'finished';
      return report(true, order.name + ' aprovado. Você concluiu os ' + state.completed + ' pedidos deste protótipo.');
    }
    return report(true, order.name + ' aprovado. Próximo cliente: ' + next.customer + '.');
  }

  return {
    get state() {
      return state;
    },
    get time() {
      return ORDERS[state.orderIndex]?.time ?? SAMPLE_END_TIME;
    },
    get order() {
      return state.phase === 'playing' ? ORDERS[state.orderIndex] : null;
    },
    dispatch(action) {
      if (action.type === 'restart' || (action.type === 'start' && state.phase === 'menu')) {
        state = initialState();
        state.phase = 'playing';
        state.orderIndex = first;
        state.completed = first;
        state.event = eventFor(ORDERS[first]);
        state.replied = !ORDERS[first].conversation;
        return report(true, ORDERS[first].customer + ' aguarda atendimento.');
      }
      if (state.phase !== 'playing')
        return report(false, 'O atendimento está encerrado ou ainda não começou.');
      if (action.type === 'togglePause') {
        state.paused = !state.paused;
        return report(true, state.paused ? 'Atendimento pausado.' : 'Atendimento retomado.');
      }
      if (state.paused) return report(false, 'Retome o atendimento para continuar.');
      if (action.type === 'deliver') return deliver();
      if (action.type === 'reply') {
        const order = ORDERS[state.orderIndex];
        if (!order.conversation || state.replied) return report(false, 'Não há nada a responder agora.');
        state.replied = true;
        return report(true, order.customer + ': “' + order.dialogue + '”');
      }
      if (action.type === 'extract') {
        const result = extract(state, action);
        return report(result.ok, result.message);
      }
      const result = prepare(state, action);
      return report(result.ok, result.message);
    },
  };
}
