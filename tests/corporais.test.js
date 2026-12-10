import test from 'node:test';
import assert from 'node:assert/strict';
import { novaRodada, pedidos, agir, bloodyMaryClassico } from '../src/corporais/rodada.js';

for (const [ativa, perdida] of [['esquerda','direita'],['direita','esquerda']]) {
  test('Servir os seis drinks com a mão '+ativa+' disponível no Daiquiri',()=>{
    const r = novaRodada();
    assert.equal(agir(r,ativa,'avisar-falta'),true);
    for (const p of pedidos) {
      assert.equal(agir(r,ativa,'servir'),false);
      if (p.parte === 'Coração') {
        assert.equal(agir(r,ativa,'abrir-peito'),false);
        assert.equal(agir(r,ativa,'pegar-ingrediente'),false);
        assert.equal(agir(r,ativa,'pegar','Faca'),true);
        assert.equal(agir(r,perdida,'abrir-peito'),false);
        assert.equal(agir(r,ativa,'selo',perdida),false);
        assert.equal(agir(r,ativa,'abrir-peito'),true);
        assert.equal(r.ingrediente,'peito');
        assert.equal(r.efeitos.Coração,undefined);
        assert.equal(agir(r,ativa,'abrir-peito'),false);
      } else {
        assert.equal(agir(r,ativa,'pegar',p.ferramenta),true);
        if (p.parte === 'Mão inteira') assert.equal(agir(r,ativa,'selo',ativa),false);
        assert.equal(agir(r,ativa,'selo',perdida),true);
        assert.equal(agir(r,ativa,'selo',perdida),false);
      }
      for (const b of p.bases) {
        if (r.efeitos['Mão inteira']) assert.equal(agir(r,perdida,'dose',b),false);
        assert.equal(agir(r,ativa,'dose',b),true);
      }
      assert.equal(r.doses.includes(p.parte),false);
      assert.equal(agir(r,ativa,'preparar'),false);
      if (p.parte === 'Sangue') {
        assert.equal(p.ferramenta,'Seringa');
        assert.equal(r.ingrediente,ativa);
        assert.equal(agir(r,ativa,'soltar-ingrediente'),true);
      }
      assert.equal(agir(r,ativa,'depositar-ingrediente'),false);
      assert.equal(agir(r,ativa,'pegar-ingrediente'),true);
      if (p.parte === 'Coração') assert.equal(r.efeitos.Coração,ativa);
      assert.equal(agir(r,perdida,'depositar-ingrediente'),false);
      assert.equal(agir(r,ativa,'depositar-ingrediente'),true);
      assert.equal(agir(r,ativa,'depositar-ingrediente'),false);
      assert.equal(agir(r,ativa,'preparar'),true);
      assert.equal(agir(r,ativa,'servir'),true);
    }
    assert.deepEqual(pedidos.slice(-4).map(p=>[p.numero,p.cliente]),[[13,'Sem-Rosto'],[14,'Colecionador'],[15,'Sorridente'],[16,'Proprietário']]);
    assert.equal(r.indice,6);
    assert.equal(agir(r,ativa,'servir'),false);
    assert.equal(Object.keys(r.efeitos).length,6);
    assert.deepEqual(novaRodada().efeitos,{});
  });
}

test('A conversa muda só o pedido da Dama Pálida',()=>{
  const r = novaRodada();
  assert.equal(agir(r,'direita','dose','Vodka'),false);
  assert.equal(agir(r,'direita','avisar-falta'),true);
  assert.equal(agir(r,'direita','avisar-falta'),false);
  assert.deepEqual(bloodyMaryClassico,['Vodka','Suco de tomate','Suco de limão','Gelo']);
  assert.equal(agir(r,'direita','dose','Suco de tomate'),false);
  assert.equal(pedidos[0].parte,'Sangue');
});
