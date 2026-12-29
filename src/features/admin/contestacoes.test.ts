import assert from 'node:assert/strict'
import test from 'node:test'
import {
  esporteDoCampeonato, erroDoMotivo, erroDoPorque, escadaDoCastigo, faltaPara, origemDoCastigo, lerCastigos, lerContestacao, lerFilaDeContestacoes, placarEmTexto,
} from './contestacoes.ts'
import { ITENS_DO_MENU } from './menu.ts'
import { nomeDaTela, rotaDoAdmin } from './rotas.ts'

test('fila: lê itens, ignora o que vem sem id e devolve o cursor', () => {
  const lida = lerFilaDeContestacoes({
    itens: [
      { id: 'c1', campeonato: { id: 'k', nome: 'Maré Alta' }, timeA: 'Os Brabos', timeB: 'Maré Cheia', lancado: { placarA: 1, placarB: 2, sets: ['15-12'] }, situacao: 'PARA_DECIDIR', versoes: 2 },
      { campeonato: null },
    ],
    proximo: 'abc',
  })
  assert.equal(lida.itens.length, 1)
  assert.equal(lida.itens[0].campeonatoId, 'k')
  assert.equal(lida.itens[0].campeonato, 'Maré Alta')
  assert.equal(placarEmTexto(lida.itens[0].lancado), '1 × 2')
  assert.equal(lida.proximo, 'abc')
  assert.deepEqual(lerFilaDeContestacoes(null), { itens: [], proximo: null })
})

test('caso: versões ordenadas por hora, decisão e histórico', () => {
  const c = lerContestacao({
    id: 'c1', campeonato: { id: 'k', nome: 'Maré Alta' }, timeA: { id: 'a', nome: 'Brabos' }, timeB: { id: 'b', nome: 'Cheia' },
    lancado: { placarA: 1, placarB: 2, penaltisA: 4, penaltisB: 3 }, situacao: 'DECIDIDA',
    versoes: [
      { lado: 'B', quem: { id: 'u2', nome: 'Bia' }, placar: { placarA: 1, placarB: 2 }, fotos: ['https://x/1.jpg'], em: '2026-12-14T16:05:00Z' },
      { lado: 'A', quem: { id: 'u1', nome: 'Gui' }, placar: { placarA: 2, placarB: 1 }, texto: 'foi nosso', fotos: [], em: '2026-12-14T11:20:00Z' },
    ],
    decisao: { vale: 'CONTESTADO', porque: 'súmula', castigados: [{ userId: 'u2', nome: 'Bia', ate: '2026-12-24T15:40:00Z' }] },
    historico: [{ userId: 'u1', nome: 'Gui', contestou: 1, respondeu: 0, castigos: 0 }],
  })
  assert.ok(c)
  assert.equal(c.versoes[0].quem?.nome, 'Gui')
  assert.equal(c.decisao?.vale, 'CONTESTADO')
  assert.equal(c.decisao?.castigados[0].nome, 'Bia')
  assert.equal(c.historico[0].contestou, 1)
  assert.equal(placarEmTexto(c.lancado), '1 × 2 (4–3 nos pênaltis)')
  assert.equal(lerContestacao({}), null)
})

test('porquê e motivo: obrigatórios e até 500', () => {
  assert.ok(erroDoPorque('  '))
  assert.ok(erroDoPorque('x'.repeat(501)))
  assert.equal(erroDoPorque('A súmula mostra 15–11.'), null)
  assert.ok(erroDoMotivo(''))
  assert.equal(erroDoMotivo('Foi engano.'), null)
})

test('prazo: horas, dias e vencido', () => {
  const agora = new Date('2026-12-17T10:00:00Z')
  assert.equal(faltaPara('2026-12-17T16:00:00Z', agora), '6 h')
  assert.equal(faltaPara('2026-12-20T10:00:00Z', agora), '3 d')
  assert.equal(faltaPara('2026-12-17T09:00:00Z', agora), '')
  assert.equal(faltaPara(null, agora), '')
})

test('castigos: lê a escada e prende a vez entre 1 e 3', () => {
  const lida = lerCastigos({
    itens: [{ id: 'k1', pessoa: { userId: 'u1', nome: 'Gui Souza', arroba: 'guisouza' }, esporte: 'FUTEVOLEI', motivo: 'CONTESTACAO', ate: '2026-12-24T15:40:00Z', vez: 9, origem: { tipo: 'CONTESTACAO', id: 'c1' } }, { id: 'sem-pessoa' }],
    proximo: null,
  })
  assert.equal(lida.itens.length, 1)
  assert.equal(lida.itens[0].vez, 3)
  assert.equal(escadaDoCastigo('CONTESTACAO').length, 3)
  assert.match(escadaDoCastigo('FAIR_PLAY')[1].titulo, /30 dias/)
  assert.equal(origemDoCastigo(lida.itens[0]), 'Contestação · 3ª vez')
})

test('castigos: a suspensão da equipe não vira fair play nem ganha vez', () => {
  const { itens } = lerCastigos({ itens: [{ id: 'k2', pessoa: { userId: 'u2' }, esporte: 'FUTEBOL', motivo: 'SUSPENSAO', vez: 1 }] })
  assert.equal(origemDoCastigo(itens[0]), 'Suspensão da equipe')
  assert.deepEqual(escadaDoCastigo('SUSPENSAO'), [])
})

test('rota e menu do Placar contestado', () => {
  assert.deepEqual(rotaDoAdmin('/admin/liga/contestacoes'), { tela: 'liga-contestacoes' })
  assert.equal(nomeDaTela('/admin/liga/contestacoes'), 'Placar contestado')
  assert.equal(ITENS_DO_MENU.find((i) => i.chave === 'liga-contestacoes')?.para, '/admin/liga/contestacoes')
})

test('fila: omite apenas o esporte quando a consulta do campeonato falha', async () => {
  const falha = Promise.reject(new Error('Falha de rede'))
  assert.equal(await esporteDoCampeonato(falha), null)
  const campeonato = Promise.resolve({ dados: { esporte: 'BEACH_TENNIS' } })
  assert.equal(await esporteDoCampeonato(campeonato), 'BEACH_TENNIS')
})
