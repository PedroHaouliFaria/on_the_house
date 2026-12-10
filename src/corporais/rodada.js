export const bloodyMaryClassico = ['Vodka', 'Suco de tomate', 'Suco de limão', 'Gelo'];
/** @type {Array<[number,string,string,string,string,string[],string]>} */
const receitas = [
  [9, 'Dama Pálida', 'Bloody Mary', 'Sangue', 'Seringa', bloodyMaryClassico.filter(base => base !== 'Suco de tomate'), 'Montar'],
  [12, 'Cego', 'Dry Martini', 'Olho', 'Pinça', ['Gin', 'Vermute seco', 'Gelo'], 'Mexer'],
  [13, 'Sem-Rosto', 'Old Fashioned', 'Orelha', 'Faca', ['Whisky', 'Açúcar', 'Angostura', 'Gelo'], 'Mexer'],
  [14, 'Colecionador', 'Black Russian', 'Mão inteira', 'Faca', ['Vodka', 'Licor de café', 'Gelo'], 'Montar'],
  [15, 'Sorridente', 'Daiquiri', 'Dentes', 'Alicate', ['Rum', 'Suco de limão', 'Xarope de açúcar', 'Gelo'], 'Agitar'],
  [16, 'Proprietário', 'Última Batida', 'Coração', 'Faca', ['Rum', 'Licor de café', 'Gelo'], 'Montar'],
];
export const pedidos = receitas.map(([numero, cliente, nome, parte, ferramenta, bases, preparo]) => ({ numero, cliente, nome, parte, ferramenta, bases, preparo }));

/** @returns {{indice:number, substituicaoPedida:boolean, efeitos:Record<string,string>, ferramentas:Record<string,string>, doses:string[], ingrediente:string, preparado:boolean}} */
export function novaRodada() {
  return { indice: 0, substituicaoPedida: false, efeitos: {}, ferramentas: { esquerda: '', direita: '' }, doses: [], ingrediente: '', preparado: false };
}

export function agir(r, mao, acao, valor) {
  const p = pedidos[r.indice];
  if (!p || r.efeitos['Mão inteira'] === mao) return false;
  if (r.indice === 0 && !r.substituicaoPedida) {
    if (acao !== 'avisar-falta') return false;
    r.substituicaoPedida = true;
    return true;
  }
  switch (acao) {
    case 'pegar':
      if (r.ingrediente === mao || !['Faca', 'Pinça', 'Alicate', 'Seringa'].includes(valor)) return false;
      if (Object.entries(r.ferramentas).some(([lado, f]) => lado !== mao && f === valor)) return false;
      r.ferramentas[mao] = valor;
      break;
    case 'guardar':
      r.ferramentas[mao] = '';
      break;
    case 'abrir-peito':
      if (p.parte !== 'Coração' || r.efeitos.Coração || r.ingrediente || r.ferramentas[mao] !== 'Faca') return false;
      r.ferramentas[mao] = '';
      r.ingrediente = 'peito';
      break;
    case 'selo':
      if (!p.ferramenta || p.parte === 'Coração') return false;
      if (r.efeitos[p.parte] || r.ferramentas[mao] !== p.ferramenta) return false;
      if (p.parte === 'Mão inteira' && mao === valor) return false;
      r.efeitos[p.parte] = valor;
      if (p.parte === 'Mão inteira') r.ferramentas[valor] = '';
      r.ferramentas[mao] = '';
      r.ingrediente = p.parte === 'Sangue' ? mao : 'bancada';
      break;
    case 'pegar-ingrediente':
      if ((r.ingrediente !== 'bancada' && r.ingrediente !== 'peito') || r.ferramentas[mao]) return false;
      if (r.ingrediente === 'peito') r.efeitos.Coração = mao;
      r.ingrediente = mao;
      break;
    case 'soltar-ingrediente':
      if (r.ingrediente !== mao) return false;
      r.ingrediente = 'bancada';
      break;
    case 'depositar-ingrediente':
      if (r.ingrediente !== mao) return false;
      r.doses.push(p.parte);
      r.ingrediente = '';
      break;
    case 'dose':
      if (!p.bases.includes(valor) || r.doses.includes(valor)) return false;
      r.doses.push(valor);
      break;
    case 'preparar':
      if (!r.doses.includes(p.parte) || !p.bases.every(b => r.doses.includes(b))) return false;
      r.preparado = true;
      break;
    case 'servir':
      if (!r.preparado) return false;
      r.indice++;
      r.preparado = false;
      r.doses = [];
      break;
    default: return false;
  }
  return true;
}
