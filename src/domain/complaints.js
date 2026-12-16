// Reclamações com personalidade (Felipe, 04/12/2026): "deve ter um feedback claro de o que veio
// errado no drink, mas de modo legal" / "adorei isso de ser do jeito dele e com personalidade".
//
// Cada cliente diz O QUE veio errado (o copo certo, o que faltou, o que sobrou, o preparo) do
// jeito dele, e fica mais irritado a cada erro no mesmo pedido (nível 1, 2 e 3+). A comanda
// devolvida recebe as mesmas informações em anotações curtas (ticketNotes).
import { GLASSES, INGREDIENTS } from './menu.js';

/** Como o cliente chama cada copo. */
export const SPOKEN_GLASS = { highball: 'copo alto', rocks: 'copo baixo', coupe: 'taça', mug: 'caneca' };
const FEM = { coupe: true, mug: true };
const art = (g, def) => (FEM[g] ? (def ? 'a ' : 'numa ') : def ? 'o ' : 'num ') + SPOKEN_GLASS[g];
const inGlass = (g) => (FEM[g] ? 'na ' : 'no ') + SPOKEN_GLASS[g];

/** Diagnóstico completo do drink (null = está certo). */
export function diagnose(glass, order) {
  if (glass.type !== order.glass) return { kind: 'glass', got: glass.type, want: order.glass };
  const missing = [];
  const extra = [];
  const ids = new Set([...Object.keys(order.ingredients), ...Object.keys(glass.ingredients)]);
  for (const id of ids) {
    const diff = (glass.ingredients[id] ?? 0) - (order.ingredients[id] ?? 0);
    if (diff < 0) missing.push([id, -diff]);
    if (diff > 0) extra.push([id, diff]);
  }
  if (missing.length || extra.length) return { kind: 'recipe', missing, extra };
  const t = order.technique;
  if (t === 'shake' && !glass.shaken) return { kind: 'technique', code: 'notShaken' };
  if (t !== 'shake' && glass.transferred) return { kind: 'technique', code: 'usedShaker' };
  if (t === 'stir' && !glass.stirred) return { kind: 'technique', code: 'notStirred' };
  if (t === 'build' && glass.stirred) return { kind: 'technique', code: 'stirredBuild' };
  if (t === 'muddle' && !glass.muddled) return { kind: 'technique', code: 'notMuddled' };
  if (t === 'build' && glass.muddled) return { kind: 'technique', code: 'muddledBuild' };
  return null;
}

const name = (id) => INGREDIENTS[id].name;
function units([id, n]) {
  const kind = INGREDIENTS[id].kind;
  if (n === 1) return (kind === 'liquid' ? 'a dose de ' : '') + name(id).toLowerCase().replace(/^gelo$/, 'o gelo');
  return n + (kind === 'liquid' ? ' doses de ' : ' porções de ') + name(id).toLowerCase();
}
function list(items) {
  const words = items.map(units);
  return words.length < 2 ? words[0] ?? '' : words.slice(0, -1).join(', ') + ' e ' + words.at(-1);
}
const TECH = {
  notShaken: 'não foi batido na coqueteleira',
  usedShaker: 'passou pela coqueteleira, e era pra montar direto no copo',
  notStirred: 'ninguém mexeu com a colher',
  stirredBuild: 'alguém mexeu, e era pra vir do jeito que se monta',
  notMuddled: 'o limão nem foi macerado',
  muddledBuild: 'foi macerado, e esse não leva pilão',
};

// Fala por cliente: abertura e fecho pelo nível de irritação + o miolo por tipo de erro.
// {d} = drink · {got} = "num copo baixo" · {want} = "o copo alto" · {noWant} = "no copo alto"
// {miss}/{extra} = o que faltou/sobrou · {tech}/{Tech} = o erro de preparo
const PERSONAS = {
  Executivo: {
    open: ['Olha só...', 'De novo?', '...'],
    glass: 'Isso {got}? É {noWant}. Até eu sei disso.',
    missing: 'Cadê {miss}? Isso aqui é refrigerante caro.',
    extra: 'Veio {extra} sobrando. Eu pedi uma bebida, não uma salada.',
    both: 'Faltou {miss} e sobrou {extra}. Você leu a comanda?',
    technique: 'Sério? {Tech}. Eu tive um dia longo demais pra isso.',
    close: ['Faz de novo.', 'Última chance, garoto.', 'Eu vou ficar aqui. Até você acertar.'],
  },
  Turista: {
    open: ['Ai, que fofo, mas...', 'Hmm... desculpa, de novo...', 'Por que você não acerta?'],
    glass: 'no meu país a gente toma {d} {noWant}, não {got}!',
    missing: 'acho que esqueceram {miss}?',
    extra: 'tem {extra} a mais, ficou forte demais pra mim!',
    both: 'faltou {miss} e veio {extra} a mais...',
    technique: '{tech}! Eu vi no vídeo que não é assim!',
    close: ['Tenta de novo?', 'Eu tô tirando foto de tudo, viu.', 'Eu tô tirando foto de você.'],
  },
  Aposentado: {
    open: ['Com todo o respeito, meu jovem...', 'Meu jovem, de novo...', 'Meu jovem.'],
    glass: 'isso se serve {noWant}, não {got}.',
    missing: 'faltou {miss}. No meu tempo isso não passava.',
    extra: 'veio {extra} além da conta. Moderação, meu filho.',
    both: 'faltou {miss}, e veio {extra} além da conta.',
    technique: '{tech}. Eu tomo isso há quarenta anos.',
    close: ['Sem pressa.', 'Eu tenho todo o tempo do mundo.', 'Eu tenho todo o tempo do mundo. Literalmente.'],
  },
  Festeira: {
    open: ['Querido!', 'Querido, querido...', 'QUERIDO.'],
    glass: '{d} {got}? Ninguém me vê assim! É {noWant}!',
    missing: 'Cadê {miss}? A festa precisa de sabor!',
    extra: 'Tem {extra} a mais! Assim eu não chego na meia-noite!',
    both: 'Faltou {miss} e sobrou {extra}! Que bagunça!',
    technique: '{Tech}! Cadê o charme?',
    close: ['De novo, com estilo!', 'A noite está passando, querido.', 'A festa não acaba. Nunca acaba.'],
  },
  Cavalheiro: {
    open: ['Hm.', 'Lamentável.', 'Inaceitável.'],
    glass: '{d} exige {want}. Servir {got} é um insulto.',
    missing: 'Ausência de {miss}. Imperdoável.',
    extra: 'Excesso de {extra}. Elegância é precisão.',
    both: 'Ausência de {miss}. Excesso de {extra}.',
    technique: '{Tech}. Perfeição não é opcional.',
    close: ['Novamente.', 'Novamente. Corretamente.', 'Eu sei onde você mora.'],
  },
  'Universitário': {
    open: ['Ô, mano...', 'Pô, de novo, cara?', 'Cara... sério.'],
    glass: '{d} {got}? É {noWant}, todo mundo sabe!',
    missing: 'esqueceu {miss}, né? Tranquilo, tranquilo...',
    extra: 'veio {extra} a mais, vou ter prova amanhã!',
    both: 'faltou {miss} e veio {extra} a mais, véi.',
    technique: '{tech}, mano.',
    close: ['Relaxa, faz outro.', 'Tá ficando tarde, hein.', 'Por que tá ficando tão escuro aqui?'],
  },
  Detetive: {
    open: ['Interessante.', 'Suspeito.', 'Eu sabia.'],
    glass: 'Isso veio {got}. O correto é {want}. Anotado.',
    missing: 'Falta {miss}. Alguém escondeu, ou você esqueceu?',
    extra: 'Há {extra} a mais. Por quê? O que você está escondendo?',
    both: 'Falta {miss}. Sobra {extra}. Os números não fecham.',
    technique: '{Tech}. Eu reparo em tudo.',
    close: ['Tente de novo.', 'Eu estou de olho em você.', 'Eu sei o que aconteceu neste bar.'],
  },
  'Homem Encharcado': {
    open: ['...', '...ainda chovendo...', '...a água sobe...'],
    glass: '{got} não... {noWant}... sempre {noWant}...',
    missing: 'falta {miss}... falta tanta coisa...',
    extra: 'tem {extra} demais... como água demais...',
    both: 'falta {miss}... e sobra {extra}... como eu...',
    technique: '{tech}... eu lembro de como era...',
    close: ['de novo...', 'de novo... antes que suba...', 'você também está molhado.'],
  },
  // Falas do Felipe (16/12/2026, roteiro novo): da Dama Pálida ao Proprietário, cada um do seu jeito.
  'Dama Pálida': {
    open: ['Ora, querido…', 'Meu querido, olhe bem.', 'Olhe pra mim quando eu falo.'],
    glass: 'Pode tirar {esseGot} da minha frente. Eu prefiro {want}.',
    missing: 'Onde foi parar {miss}, querido?',
    extra: 'Quem pediu {extra}, querido?',
    both: 'Procurei {miss} e só encontrei {extra}.',
    technique: '{Tech}. Uma pena. Eu tava gostando de ver você trabalhar.',
    close: ['Faça outro pra mim, sim?', 'Refaça. Eu ainda tô com sede.', 'Se quiser, querido, eu mesma me sirvo.'],
  },
  'Homem Alongado': {
    open: ['Não.', 'Não. Não.', 'NÃO.'],
    glass: 'Quero {want}. Não {got}. Quero {want}.',
    missing: 'Falta {miss}.',
    extra: 'Sobra {extra}.',
    both: 'Falta {miss}. Sobra {extra}.',
    technique: '{Tech}.',
    close: ['Outra vez.', 'Outra vez. Outra vez.', 'Você vai ficar aqui comigo.'],
  },
  Desavisada: {
    open: ['Opa, moço?', 'Moço, desculpa chamar de novo.', 'Moço, olha aqui um instantinho.'],
    glass: 'Veio {noGot}. Pode servir {noWant}, por favor?',
    missing: 'Acho que faltou {miss}. Dá pra sentir a diferença.',
    extra: 'Tem {extra} aqui. Será que entrou por engano?',
    both: 'Veio {extra} e ficou faltando {miss}. Será que trocaram meu pedido?',
    technique: '{Tech}. Eu vi daqui. Fiquei sem jeito de falar na hora.',
    close: ['Dá pra refazer, por favor?', 'Eu espero, mas capricha nesse, tá?', 'Se a gin-tônica deu tanto trabalho, pode me trazer uma água.'],
  },
  Cego: {
    open: ['Espere.', 'Deixe o copo aí.', 'Tire a mão do copo.'],
    glass: 'Passei o dedo pela borda. Isso é {umGot}. Sirva {noWant}.',
    missing: 'Provei. Falta {miss}.',
    extra: 'Eu sei que tem {extra}. Deixou gosto.',
    both: 'Senti {extra} logo no primeiro gole. {Miss} eu procurei até o fim.',
    technique: '{Tech}. Eu estava escutando daqui.',
    close: ['Quero outro.', 'Refaça. Vou escutar de novo.', 'Faça outro. Eu quero ouvir só o gelo.'],
  },
  'Sem-Rosto': {
    open: ['Mais baixo.', 'Ainda ouço você.', 'Silêncio.'],
    glass: '{OGot} faz barulho quando encosta no balcão. Traga {want}.',
    missing: 'Faltou {miss}. Eu teria percebido.',
    extra: 'Tire {extra}. Já tem coisa demais nesse copo.',
    both: 'Tire {extra}. Ponha {miss}. Sem bater o copo.',
    technique: '{Tech}. Deu pra acompanhar daqui, ruído por ruído.',
    close: ['De novo. Baixinho.', 'Refaça. Sem dizer uma palavra.', 'Refaça. O próximo som que eu quero ouvir é o copo na mesa.'],
  },
  Colecionador: {
    open: ['Deixe-me ver de perto.', 'Fique aí enquanto eu examino.', 'Apoie as duas mãos no balcão.'],
    glass: 'Eu escolhi {want} pra esta peça. Tire {oGot} daqui.',
    missing: 'Falta {miss}. Eu confiro tudo antes de levar.',
    extra: 'Retire {extra}. Isso não faz parte da encomenda.',
    both: 'A encomenda pedia {miss}. Quem autorizou {extra}?',
    technique: '{Tech}. Vou ter de pedir que comece outra peça.',
    close: ['Faça outro. Posso esperar.', 'Refaça. Eu vou acompanhar daqui.', 'Refaça. Fazendo drinks assim, ninguém vai querer sua outra mão.'],
  },
  Sorridente: {
    open: ['Ai, que pena.', 'Vamos tentar de novo, com um sorriso?', 'Abre a boca. Quero ver se você ainda tá sorrindo.'],
    glass: '{NesseGot} mal dá pra ver o que tem dentro. Quero {want}.',
    missing: 'Cadê {miss}? Era a parte que eu mais queria mostrar.',
    extra: 'Tira {extra}, vai. Tá escondendo a parte bonita.',
    both: 'Pôs {extra} e esqueceu {miss}. Olha bem antes de me entregar.',
    technique: '{Tech}. Eu vi tudo. Continuei sorrindo pra você não ficar sem graça.',
    close: ['Faz outro pra mim?', 'Faz outro. Eu seguro o sorriso.', 'Faz outro. Pode fechar a boca quando eu terminar de contar.'],
  },
  'Proprietário': {
    open: ['Devolva esse copo à bancada.', 'Preste atenção. Seu turno ainda não acabou.', 'Olhe pra mim. Eu ainda não dispensei você.'],
    glass: 'Recolha {oGot}. Sirva {noWant}.',
    missing: 'Faltou {miss}. Confira o pedido antes de servir.',
    extra: 'Você acrescentou {extra} por conta própria. Retire.',
    both: 'Eu pedi {miss}. Você pôs {extra}. Corrija os dois.',
    technique: '{Tech}. Você conhece o procedimento. Comece de novo.',
    close: ['Refaça antes de fechar o caixa.', 'Refaça. Eu espero aqui no balcão.', 'Refaça. Não acredito que você estava tratando os clientes dessa maneira.'],
  },
};
const FALLBACK = PERSONAS.Executivo;

const cap = (t) => t.charAt(0).toUpperCase() + t.slice(1);

/** "esse copo baixo" / "essa taça" (o artigo concorda com o copo). */
const said = (g, m, f) => (FEM[g] ? f : m) + ' ' + SPOKEN_GLASS[g];
function fill(text, order, p) {
  const g = p.got;
  return text
    .replaceAll('{noGot}', g ? inGlass(g) : '')
    .replaceAll('{oGot}', g ? said(g, 'o', 'a') : '')
    .replaceAll('{OGot}', g ? said(g, 'O', 'A') : '')
    .replaceAll('{umGot}', g ? said(g, 'um', 'uma') : '')
    .replaceAll('{esseGot}', g ? said(g, 'esse', 'essa') : '')
    .replaceAll('{NesseGot}', g ? said(g, 'Nesse', 'Nessa') : '')
    .replaceAll('{Miss}', cap(list(p.missing ?? [])))
    .replaceAll('{d}', order.recipeName ?? order.name)
    .replaceAll('{noWant}', p.want ? inGlass(p.want) : '')
    .replaceAll('{got}', p.got ? art(p.got, false) : '')
    .replaceAll('{want}', p.want ? art(p.want, true) : '')
    .replaceAll('{miss}', list(p.missing ?? []))
    .replaceAll('{extra}', list(p.extra ?? []))
    .replaceAll('{Tech}', cap(TECH[p.code] ?? ''))
    .replaceAll('{tech}', TECH[p.code] ?? '');
}

/** A fala do cliente para o erro, no nível de irritação `mistakes` (1, 2, 3+). */
export function complaintFor(order, problem, mistakes) {
  const persona = PERSONAS[order.customer] ?? FALLBACK;
  const level = Math.min(3, Math.max(1, mistakes)) - 1;
  const core =
    problem.kind === 'glass' ? persona.glass
    : problem.kind === 'technique' ? persona.technique
    : problem.missing.length && problem.extra.length ? persona.both
    : problem.missing.length ? persona.missing
    : persona.extra;
  const open = persona.open[level];
  let body = fill(core, order, problem);
  // depois de frase fechada (". ! ?", mas não reticências) a fala começa com maiúscula
  if (/[.!?]$/.test(open) && !open.endsWith('...')) body = cap(body);
  const text = [open, body, persona.close[level]].join(' ');
  return cap(text.replace(/\s+/g, ' ').trim());
}

/** Anotações curtas para a comanda devolvida (tinta vermelha). */
export function ticketNotes(problem) {
  if (!problem) return [];
  if (problem.kind === 'glass') return ['copo errado → ' + GLASSES[problem.want]];
  if (problem.kind === 'technique') return [TECH[problem.code].replace(/,.*$/, '')];
  return [
    ...problem.missing.map(([id, n]) => 'faltou ' + (n > 1 ? n + '× ' : '') + name(id)),
    ...problem.extra.map(([id, n]) => 'sobrou ' + (n > 1 ? n + '× ' : '') + name(id)),
  ];
}
