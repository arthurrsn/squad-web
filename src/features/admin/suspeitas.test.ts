import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ITENS_DO_MENU } from './menu.ts'
import { nomeDaTela, rotaDoAdmin } from './rotas.ts'
import { corpoDaSuspensao, errosDaDecisao, lerFila, tituloDaSuspeita } from './suspeitas.ts'

const JOGO = { id: 'j1', tipo: 'DESAFIO', quando: '2026-12-14T20:00:00Z', placar: '0-2' }
const PESSOA = { userId: 'u1', nome: 'Rafa Lima', arroba: 'rafalima', fotoUrl: 'https://x/f.png' }

test('fila: lê os três motivos, pessoa e par, jogos e cursor', () => {
  const fila = lerFila({
    itens: [
      { id: 's1', pessoa: PESSOA, par: [], motivo: 'TERCEIRA_VEZ', esporte: 'FUTEVOLEI', resumo: '3ª vez', jogos: [JOGO], criadaEm: '2026-12-16T10:00:00Z' },
      {
        id: 's2', pessoa: PESSOA, motivo: 'PAR_REPETIDO', resumo: 'par',
        par: [PESSOA, { userId: 'u2', nome: 'Caio', arroba: 'caio', fotoUrl: null }], jogos: [],
      },
      { id: 's3', pessoa: PESSOA, par: null, motivo: 'RECUSA_EM_SERIE', resumo: 'recusa', jogos: [JOGO] },
    ],
    proximo: 'abc',
  })
  assert.equal(fila.itens.length, 3)
  assert.equal(fila.proximo, 'abc')
  assert.deepEqual(fila.itens.map((s) => s.motivo), ['TERCEIRA_VEZ', 'PAR_REPETIDO', 'RECUSA_EM_SERIE'])
  assert.equal(fila.itens[0].ehPar, false)
  assert.equal(fila.itens[1].ehPar, true)
  assert.equal(tituloDaSuspeita(fila.itens[1]), '@rafalima e @caio')
  assert.equal(fila.itens[0].jogos[0].placar, '0-2')
})

test('fila: formato inesperado não quebra', () => {
  assert.deepEqual(lerFila(null), { itens: [], proximo: null })
  assert.deepEqual(lerFila({ itens: [null, 3, { id: 'x' }, { id: 'y', pessoa: { userId: '' } }] }), { itens: [], proximo: null })
  const so = lerFila({ itens: [{ id: 'a', pessoa: { userId: 'u' }, motivo: 'OUTRO', jogos: 'x' }] })
  assert.equal(so.itens[0].motivo, null)
  assert.deepEqual(so.itens[0].jogos, [])
  assert.equal(tituloDaSuspeita(so.itens[0]), 'Conta sem nome')
})

test('decisão: motivo obrigatório até 500 e dias de 1 a 365 só ao suspender', () => {
  assert.deepEqual(errosDaDecisao({ acao: 'dispensar', motivo: 'ok', dias: null }), {})
  assert.ok(errosDaDecisao({ acao: 'dispensar', motivo: '   ', dias: null }).motivo)
  assert.ok(errosDaDecisao({ acao: 'dispensar', motivo: 'a'.repeat(501), dias: null }).motivo)
  assert.deepEqual(errosDaDecisao({ acao: 'suspender', motivo: 'ok', dias: 90 }), {})
  for (const dias of [null, 0, 366, 1.5]) assert.ok(errosDaDecisao({ acao: 'suspender', motivo: 'ok', dias }).dias)
})

test('suspensão: `pessoas` só vai quando escolheu um lado do par', () => {
  assert.deepEqual(corpoDaSuspensao(90, ' m ', null), { dias: 90, motivo: 'm' })
  assert.deepEqual(corpoDaSuspensao(30, 'm', []), { dias: 30, motivo: 'm' })
  assert.deepEqual(corpoDaSuspensao(30, 'm', ['u2']), { dias: 30, motivo: 'm', pessoas: ['u2'] })
})

test('rota e menu das Contas suspeitas', () => {
  assert.deepEqual(rotaDoAdmin('/admin/liga/suspeitas'), { tela: 'liga-suspeitas' })
  assert.equal(nomeDaTela('/admin/liga/suspeitas'), 'Contas suspeitas')
  assert.equal(ITENS_DO_MENU.find((i) => i.chave === 'liga-suspeitas')?.para, '/admin/liga/suspeitas')
})
