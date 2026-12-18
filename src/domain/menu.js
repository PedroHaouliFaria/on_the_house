import { checkConversation } from './conversation.js';
import { DEMO, demoOrders } from './demo.js';
// Uma unidade corresponde a uma dose ou porção virtual.
export const INGREDIENTS = {
  rum: { name: 'Rum', kind: 'liquid' },
  cola: { name: 'Cola', kind: 'liquid' },
  lime: { name: 'Limão', kind: 'solid' },
  ice: { name: 'Gelo', kind: 'solid' },
  cachaca: { name: 'Cachaça', kind: 'liquid' },
  sugar: { name: 'Açúcar', kind: 'solid' },
  whisky: { name: 'Whisky', kind: 'liquid' },
  lemon_juice: { name: 'Suco de limão', kind: 'liquid' },
  sugar_syrup: { name: 'Xarope de açúcar', kind: 'liquid' },
  tequila: { name: 'Tequila', kind: 'liquid' },
  orange_liqueur: { name: 'Licor de laranja', kind: 'liquid' },
  gin: { name: 'Gin', kind: 'liquid' },
  campari: { name: 'Campari', kind: 'liquid' },
  sweet_vermouth: { name: 'Vermute tinto', kind: 'liquid' },
  cockroach: { name: 'Barata', kind: 'solid', special: true },
  mint: { name: 'Hortelã', kind: 'solid' },
  soda_water: { name: 'Água com gás', kind: 'liquid' },
  dry_vermouth: { name: 'Vermute seco', kind: 'liquid' },
  vodka: { name: 'Vodka', kind: 'liquid' },
  ginger_beer: { name: 'Ginger beer', kind: 'liquid' },
  slug_slime: { name: 'Gosma de lesma', kind: 'solid', special: true },
  spider: { name: 'Aranha', kind: 'solid', special: true },
  // Drinks corporais (protótipo do João Guilherme, 10/12/2026, src/corporais/):
  angostura: { name: 'Angostura', kind: 'liquid' },
  tonic_water: { name: 'Água tônica', kind: 'liquid' },
  licor_cafe: { name: 'Licor de café', kind: 'liquid' },
  /** Só no livro (Bloody Mary clássico): o bar está sem suco de tomate. */
  tomato_juice: { name: 'Suco de tomate', kind: 'liquid', outOfStock: true },
  // Partes do corpo do bartender: `body` marca o ingrediente que sai do próprio corpo,
  // `tool` é o utensílio que tira essa parte (src/domain/body.js).
  blood: { name: 'Sangue', kind: 'solid', special: true, body: true, tool: 'syringe' },
  eye: { name: 'Olho', kind: 'solid', special: true, body: true, tool: 'tweezers' },
  ear: { name: 'Orelha', kind: 'solid', special: true, body: true, tool: 'knife' },
  hand: { name: 'Mão inteira', kind: 'solid', special: true, body: true, tool: 'knife' },
  teeth: { name: 'Dentes', kind: 'solid', special: true, body: true, tool: 'pliers' },
  heart: { name: 'Coração', kind: 'solid', special: true, body: true, tool: 'knife' },
};

export const GLASSES = {
  highball: 'Highball',
  rocks: 'Rocks',
  coupe: 'Coupe',
  mug: 'Caneca',
};

export const ORDERS = [
  {
    id: 'cuba_libre', number: 1, act: 1, event: null,
    time: '22h00',
    customer: 'Executivo',
    dialogue: 'Que dia desgraçado... Me vê um Cuba Libre, por favor.',
    name: 'Cuba Libre',
    ingredients: { rum: 1, cola: 1, lime: 1, ice: 1 },
    technique: 'build',
    glass: 'highball',
    instructions: 'Monte diretamente no copo Highball, com uma unidade de cada ingrediente.',
  },
  {
    id: 'caipirinha', number: 2, act: 1, event: null,
    time: '22h15',
    customer: 'Turista',
    dialogue: 'Me disseram que aqui fazem uma ótima caipirinha!',
    name: 'Caipirinha',
    ingredients: { cachaca: 1, lime: 1, sugar: 1, ice: 1 },
    technique: 'muddle',
    glass: 'rocks',
    instructions: 'No copo Rocks, macere o limão com o açúcar. Junte a cachaça e o gelo.',
  },
  {
    id: 'whiskey_sour', number: 3, act: 1, event: null,
    time: '22h30',
    customer: 'Aposentado',
    dialogue: 'Um Whiskey Sour, meu jovem. Sem pressa.',
    name: 'Whiskey Sour',
    ingredients: { whisky: 1, lemon_juice: 1, sugar_syrup: 1, ice: 1 },
    technique: 'shake',
    glass: 'coupe',
    instructions: 'Coloque tudo na coqueteleira. Chacoalhe a coqueteleira e despeje na taça Coupe.',
  },
  {
    id: 'margarita', number: 4, act: 1, event: null,
    time: '22h45', customer: 'Festeira', name: 'Margarita',
    dialogue: 'Uma Margarita! A noite está só começando.',
    ingredients: { tequila: 1, orange_liqueur: 1, lemon_juice: 1, ice: 1 },
    technique: 'shake', glass: 'coupe',
    instructions: 'Coloque tudo na coqueteleira. Chacoalhe a coqueteleira e despeje na taça Coupe.',
  },
  {
    id: 'negroni_cockroach', number: 5, act: 2, event: 'cockroach',
    time: '23h00', customer: 'Cavalheiro', name: 'Negroni com barata', recipeName: 'Negroni',
    dialogue: 'Um Negroni, por gentileza. Com uma barata. Aquela no balcão servirá perfeitamente.',
    ingredients: { gin: 1, campari: 1, sweet_vermouth: 1, ice: 1, cockroach: 1 },
    technique: 'stir', glass: 'rocks',
    instructions: 'Junte gin, Campari, vermute tinto e gelo no Rocks e mexa com a colher.',
  },
  {
    id: 'mojito', number: 6, act: 2, event: null,
    time: '23h15', customer: 'Universitário', name: 'Mojito',
    dialogue: 'E aí, chefe! Consegue fazer um Mojito?',
    ingredients: { rum: 1, mint: 1, lime: 1, sugar: 1, soda_water: 1, ice: 1 },
    technique: 'muddle', glass: 'highball',
    instructions: 'Macere limão e açúcar no Highball. Junte hortelã, rum, água com gás e gelo.',
  },
  {
    id: 'dry_martini', number: 7, act: 2, event: null,
    time: '23h30', customer: 'Detetive', name: 'Dry Martini',
    dialogue: 'Um Dry Martini. Você começou a trabalhar aqui recentemente?',
    ingredients: { gin: 1, dry_vermouth: 1, ice: 1 },
    technique: 'stir', glass: 'coupe',
    instructions: 'Coloque gin, vermute seco e gelo na taça Coupe. Mexa com a colher.',
  },
  {
    id: 'moscow_mule_slime', number: 8, act: 2, event: 'slug_slime',
    time: '23h45', customer: 'Homem Encharcado', name: 'Moscow Mule com gosma', recipeName: 'Moscow Mule',
    dialogue: 'Um Moscow Mule. Com aquela gosma... Não seja econômico.',
    ingredients: { vodka: 1, ginger_beer: 1, lemon_juice: 1, ice: 1, slug_slime: 1 },
    technique: 'build', glass: 'mug',
    instructions: 'Monte a bebida diretamente na caneca com vodka, ginger beer, suco de limão e gelo.',
  },
  {
    id: 'bloody_mary_blood', number: 9, act: 3, event: 'blood',
    time: '00h00', customer: 'Dama Pálida', name: 'Bloody Mary com sangue', recipeName: 'Bloody Mary',
    // Conversa com escolhas (Felipe, 14/12/2026: "ao inves de a gente so fazer, vamos ter esas
    // interacao"). Ela pede o clássico, o bartender avisa que o tomate acabou e ela pede sangue.
    // Recusar faz as luzes do bar piscarem (cue 'flicker') até ele ceder. Ver conversation.js.
    conversation: {
      start: {
        line: 'Um Bloody Mary, querido. Daqueles que mancham a boca.',
        voice: 'pergunta',
        choices: [{ text: 'O suco de tomate acabou. Posso oferecer outro drink?', next: 'blood' }],
      },
      blood: {
        line: 'Não precisa. Pode fazer com sangue. O seu ainda tá quentinho.',
        voice: 'pedido',
        choices: [
          { text: 'Se a senhora insiste… sai um Bloody Mary da casa.', closing: 'Que cavalheiro. Do braço, querido. A casa cuida do resto.' },
          { text: 'Com o meu sangue? Nem pensar.', next: 'refuse' },
        ],
      },
      refuse: {
        speaker: 'barman',
        line: 'A senhora ouviu o que acabou de pedir?',
        // ela responde (as luzes já falhando) antes de ele poder dizer qualquer coisa
        then: { line: 'Ouvi, querido. E todo mundo ouviu a sua resposta.', voice: 'reclama3' },
        cue: 'flicker',
        wait: 2.6,
        choices: [{ text: 'Tá bom. Eu faço.', closing: 'Pronto. Viu como é fácil voltar a ser gentil?' }],
      },
    },
    dialogue: 'Pode fazer com sangue. O seu ainda tá quentinho.',
    ingredients: { vodka: 1, lemon_juice: 1, ice: 1, blood: 1 },
    bookIngredients: { vodka: 1, tomato_juice: 1, lemon_juice: 1, ice: 1 },
    technique: 'build', glass: 'highball',
    instructions: 'Monte diretamente no copo Highball com vodka, suco de tomate, suco de limão e gelo.',
  },
  {
    id: 'martini_spider', number: 10, act: 3, event: 'spider',
    time: '00h15', customer: 'Homem Alongado', name: 'Martini com aranha', recipeName: 'Martini',
    dialogue: 'Um Martini. Tá vendo a aranha no teto? Ela já desceu um pouco desde que eu cheguei. Ponha no copo.',
    ingredients: { gin: 1, dry_vermouth: 1, ice: 1, spider: 1 },
    technique: 'stir', glass: 'coupe',
    instructions: 'Coloque gin, vermute seco e gelo na taça Coupe. Mexa com a colher.',
  },
  {
    // Cliente 11 do roteiro (personagens-e-curva.md): pedido comum de quem não percebe nada.
    id: 'gin_tonic', number: 11, act: 3, event: null,
    time: '00h30', customer: 'Desavisada', name: 'Gin-tônica',
    dialogue: 'Oi! Ainda dá tempo de pedir? Uma gin-tônica com bastante gelo, por favor. Gostei daqui. Da rua eu nem percebi que tinha um bar.',
    ingredients: { gin: 1, tonic_water: 1, lime: 1, ice: 1 },
    technique: 'build', glass: 'highball',
    instructions: 'Monte no copo Highball: gin, água tônica, limão e gelo.',
  },
  {
    id: 'dry_martini_eye', number: 12, act: 3, event: 'eye',
    time: '00h45', customer: 'Cego', name: 'Dry Martini com olho', recipeName: 'Dry Martini',
    dialogue: 'Um Dry Martini. Bem seco. Bastante gelo. E um olho seu.',
    // Felipe (14/12/2026): ele pede o olho "no mesmo tom com que pediria gelo". Recusar até o fim
    // faz o barman tentar ir embora: o Proprietário aparece, o piano e o salão se calam, as luzes
    // piscam e todos encaram com o rosto quebrado (cue 'owner') até ele aceitar.
    conversation: {
      start: {
        line: 'Um Dry Martini. Bem seco. Bastante gelo. E um olho seu.',
        voice: 'pedido',
        choices: [
          { text: 'O esquerdo ou o direito?', closing: 'O que você usa pra mirar. Quero provar a diferença.' },
          { text: 'Meu olho? Você perdeu o juízo.', next: 'insist' },
        ],
      },
      insist: {
        line: 'Eu pedi um só. Você ouviu muito bem.',
        voice: 'reclama2',
        choices: [{ text: 'Não vou fazer isso.', next: 'firm' }],
      },
      firm: {
        speaker: 'barman',
        line: 'Procura outro bar. Pra mim já deu.',
        then: { line: 'A porta fica atrás de você. Vai lá. Quero ouvir você abrir.', voice: 'reclama3' },
        choices: [{ text: 'Tirar o avental e ir embora', next: 'owner' }],
      },
      owner: {
        speaker: 'owner',
        line: 'Você assinou o contrato. Foi com a mão direita, lembra?',
        voice: 'intro_v4/dono_assina4',
        cue: 'owner',
        wait: 7,
        choices: [{ text: 'Tá. Eu faço. Deixa o avental aqui.', closing: 'Ouvi você pôr o avental de volta. Agora o meu Martini.' }],
      },
    },
    ingredients: { gin: 1, dry_vermouth: 1, ice: 1, eye: 1 },
    technique: 'stir', glass: 'coupe',
    instructions: 'Coloque gin, vermute seco e gelo na taça Coupe. Mexa com a colher.',
  },
  {
    id: 'old_fashioned_ear', number: 13, act: 4, event: 'ear',
    time: '01h00', customer: 'Sem-Rosto', name: 'Old Fashioned com orelha', recipeName: 'Old Fashioned',
    dialogue: 'Um Old Fashioned. Com a sua orelha. A que estiver virada pro piano.',
    ingredients: { whisky: 1, sugar: 1, angostura: 1, ice: 1, ear: 1 },
    technique: 'stir', glass: 'rocks',
    instructions: 'No copo Rocks, junte whisky, açúcar, Angostura e gelo. Mexa com a colher.',
  },
  {
    id: 'black_russian_hand', number: 14, act: 4, event: 'hand',
    time: '01h15', customer: 'Colecionador', name: 'Black Russian com mão inteira', recipeName: 'Black Russian',
    dialogue: 'Um Black Russian. Com a mão que você usa pra servir. Inteira, por favor. Eu gosto de ver onde o trabalho deixou calo.',
    ingredients: { vodka: 1, licor_cafe: 1, ice: 1, hand: 1 },
    technique: 'build', glass: 'rocks',
    instructions: 'Monte diretamente no copo Rocks com vodka, licor de café e gelo.',
  },
  {
    id: 'daiquiri_teeth', number: 15, act: 4, event: 'teeth',
    time: '01h30', customer: 'Sorridente', name: 'Daiquiri com dentes', recipeName: 'Daiquiri',
    dialogue: 'Abre um pouquinho mais esse sorriso… Isso. Quero um Daiquiri com os da frente. Na foto, foram os que mais apareceram.',
    ingredients: { rum: 1, lemon_juice: 1, sugar_syrup: 1, ice: 1, teeth: 1 },
    technique: 'shake', glass: 'coupe',
    instructions: 'Coloque rum, suco de limão, xarope de açúcar e gelo na coqueteleira. Chacoalhe a coqueteleira e despeje na taça Coupe.',
  },
  {
    id: 'last_beat_heart', number: 16, act: 4, event: 'heart',
    time: '01h45', customer: 'Proprietário', name: 'Última Batida com coração', recipeName: 'Última Batida',
    dialogue: 'Pode fechar a conta dos outros. O último pedido é meu. Uma Última Batida, com o seu coração. Quando eu terminar, você pode bater o ponto.',
    ingredients: { rum: 1, licor_cafe: 1, ice: 1, heart: 1 },
    technique: 'build', glass: 'rocks',
    instructions: 'Monte diretamente no copo Rocks com rum, licor de café e gelo.',
    final: true,
  },
];

function checkMenu() {
  for (const order of ORDERS) checkConversation(order);
  const ids = new Set();
  for (const order of ORDERS) {
    if (
      ids.has(order.id) ||
      !Object.hasOwn(GLASSES, order.glass) ||
      !['build', 'muddle', 'shake', 'stir'].includes(order.technique)
    ) {
      throw new Error('Dados de pedido inválidos: ' + order.id);
    }
    ids.add(order.id);
    const specials = Object.keys(order.ingredients).filter((id) => INGREDIENTS[id]?.special);
    if (specials.length !== Number(Boolean(order.event)) || (order.event && !specials.includes(order.event))) {
      throw new Error('Evento incompatível com os ingredientes: ' + order.id);
    }
    const entries = Object.entries(order.ingredients);
    if (
      !entries.length ||
      entries.some(
        ([id, units]) => !Object.hasOwn(INGREDIENTS, id) || !Number.isInteger(units) || units < 1,
      )
    ) {
      throw new Error('Ingredientes inválidos: ' + order.id);
    }
  }
}

checkMenu();

// O livro traz a receita clássica (o Bloody Mary com suco de tomate, que acabou) e uma página
// por receita: o Dry Martini do Detetive e o do Cego são a mesma página.
export const BOOK_RECIPES = ORDERS.map(order => ({
  name: order.recipeName ?? order.name,
  glass: order.glass,
  ingredients: Object.fromEntries(
    Object.entries(order.bookIngredients ?? order.ingredients).filter(([id]) => !INGREDIENTS[id].special),
  ),
  instructions: order.instructions,
})).filter((recipe, index, all) => all.findIndex(other => other.name === recipe.name) === index);

/** Hora em que o turno acaba (depois da Última Batida). */
export const SAMPLE_END_TIME = '02h00';

/**
 * Índice de cada pedido no jogo completo (as listas paralelas, como os modelos dos clientes em
 * art-bar.ts, usam esse índice). No jogo normal é 0, 1, 2...; na rota /demo (demo.js) ORDERS
 * passa a ter só os seis pedidos da demo, na ordem dela, e este mapa aponta de volta.
 * O livro de receitas (BOOK_RECIPES) fica completo, como no jogo.
 */
export const ORDER_ORIGIN = ORDERS.map((_, index) => index);
if (DEMO) {
  const picked = demoOrders(ORDERS);
  ORDERS.splice(0, ORDERS.length, ...picked.map((p) => p.order));
  ORDER_ORIGIN.splice(0, ORDER_ORIGIN.length, ...picked.map((p) => p.origin));
}
