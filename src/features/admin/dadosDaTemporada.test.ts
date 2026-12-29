import assert from 'node:assert/strict'
import { test } from 'node:test'
import { rotaDoAdmin } from './rotas.ts'
import {
  corpoDaTemporada, datasPadrao, doCampo, duracaoEmDias, errosDaTemporada, lerFechada, lerFinais, lerListaDeTemporadas, lerTabela,
  linhaDaFinal, paraCampo, podeFechar, type Digitado, type Temporada,
} from './dadosDaTemporada.ts'

const completo: Digitado = {
  nome: 'Temporada 1', sigla: 'T1', comecaEm: '2027-01-05T00:00', terminaEm: '2027-04-04T23:59', finalistas: '8', premio: 'Kit',
}

const temporada = (extra: Partial<Temporada> = {}): Temporada => ({
  id: 't1', numero: 1, nome: 'Temporada 1', sigla: 'T1', comecaEm: '2027-01-05T03:00:00Z', terminaEm: '2027-04-05T02:59:00Z',
  finalistas: 8, premio: '', situacao: 'ABERTA', ...extra,
})

test('datas: o campo é Brasília (UTC−3) e volta igual para o servidor em UTC', () => {
  assert.equal(doCampo('2027-01-05T00:00'), '2027-01-05T03:00:00.000Z')
  assert.equal(paraCampo('2027-01-05T03:00:00Z'), '2027-01-05T00:00')
  assert.equal(paraCampo(doCampo('2027-04-04T23:59')), '2027-04-04T23:59')
  assert.equal(doCampo(''), null)
  assert.equal(doCampo('amanhã'), null)
})

test('datas padrão: começa amanhã às 0h e termina 3 meses depois, às 23h59', () => {
  // 2027-01-04 12:00 em Brasília
  const padrao = datasPadrao(new Date('2027-01-04T15:00:00Z'))
  assert.equal(padrao.comecaEm, '2027-01-05T00:00')
  assert.equal(padrao.terminaEm, '2027-04-04T23:59')
  assert.equal(duracaoEmDias(doCampo(padrao.comecaEm) ?? '', doCampo(padrao.terminaEm) ?? ''), 90)
})

test('validação: nome, sigla, fim depois do início e finalistas de 1 a 200', () => {
  assert.deepEqual(errosDaTemporada(completo, 'nova'), {})
  assert.ok(errosDaTemporada({ ...completo, nome: 'ab' }, 'nova').nome)
  assert.ok(errosDaTemporada({ ...completo, sigla: 'T 1' }, 'nova').sigla)
  assert.ok(errosDaTemporada({ ...completo, sigla: '' }, 'nova').sigla)
  assert.ok(errosDaTemporada({ ...completo, terminaEm: '2027-01-04T00:00' }, 'nova').terminaEm)
  assert.ok(errosDaTemporada({ ...completo, finalistas: '0' }, 'nova').finalistas)
  assert.ok(errosDaTemporada({ ...completo, finalistas: '201' }, 'nova').finalistas)
  assert.ok(errosDaTemporada({ ...completo, finalistas: '2,5' }, 'nova').finalistas)
  assert.ok(errosDaTemporada({ ...completo, premio: 'x'.repeat(501) }, 'nova').premio)
})

test('validação da aberta: só fim, finalistas e prêmio contam', () => {
  assert.deepEqual(errosDaTemporada({ ...completo, nome: '', sigla: '' }, 'aberta'), {})
  assert.ok(errosDaTemporada({ ...completo, finalistas: '' }, 'aberta').finalistas)
})

test('corpo: criar manda tudo e a aberta só manda fim, finalistas e prêmio, em UTC', () => {
  assert.deepEqual(corpoDaTemporada(completo, 'nova'), {
    nome: 'Temporada 1', sigla: 'T1', comecaEm: '2027-01-05T03:00:00.000Z', terminaEm: '2027-04-05T02:59:00.000Z', finalistas: 8, premio: 'Kit',
  })
  assert.deepEqual(corpoDaTemporada({ ...completo, finalistas: '15' }, 'aberta'), {
    terminaEm: '2027-04-05T02:59:00.000Z', finalistas: 15, premio: 'Kit',
  })
})

test('fechar só depois do fim, e só a temporada aberta', () => {
  assert.equal(podeFechar(temporada(), new Date('2027-04-04T12:00:00Z')), false)
  assert.equal(podeFechar(temporada(), new Date('2027-04-05T03:00:00Z')), true)
  assert.equal(podeFechar(temporada({ situacao: 'FECHADA' }), new Date('2027-05-01T00:00:00Z')), false)
})

test('lista: ignora item quebrado e guarda o cursor', () => {
  const lida = lerListaDeTemporadas({
    itens: [
      { id: 't1', numero: 1, nome: 'Temporada 1', sigla: 'T1', comecaEm: '2027-01-05T03:00:00Z', terminaEm: '2027-04-05T02:59:00Z', finalistas: 8, premio: null, situacao: 'FECHADA' },
      { id: 't2', nome: 'Sem datas' },
      { id: 't3', nome: 'Situação estranha', comecaEm: 'a', terminaEm: 'b', finalistas: 1, situacao: 'X' },
    ],
    proximo: 'abc',
  })
  assert.equal(lida.itens.length, 1)
  assert.equal(lida.itens[0].premio, '')
  assert.equal(lida.proximo, 'abc')
  assert.deepEqual(lerListaDeTemporadas(null), { itens: [], proximo: null })
})

test('tabela: 204 (corpo nulo) é sem tabela; a linha da final são os pontos do N-ésimo', () => {
  assert.equal(lerTabela(null), null)
  const t = lerTabela({
    id: 't1',
    minimoDeJogos: 12,
    jogadores: [
      { posicao: 1, userId: 'a', nome: 'Gui', fotoUrl: null, elo: 4, pontos: 1212, ganho: 12, jogos: 14 },
      { posicao: 2, userId: 'b', nome: 'Bia', fotoUrl: null, elo: 9, pontos: 1198, ganho: 98, jogos: 3 },
      { posicao: 3, nome: 'sem id', ganho: 1 },
    ],
  })
  assert.ok(t)
  assert.equal(t.jogadores.length, 2)
  assert.equal(t.jogadores[1].elo, null)
  assert.equal(linhaDaFinal(t, 2), 1198)
  assert.equal(t.minimoDeJogos, 12)
  assert.equal(t.jogadores[1].jogos, 3)
  assert.equal(linhaDaFinal(t, 8), null)
})

test('fechamento: conta convidados e marcas', () => {
  assert.deepEqual(lerFechada({ convidados: ['a', 'b'], marcas: 5, novasFaixas: [] }), { convidados: 2, marcas: 5 })
  assert.deepEqual(lerFechada(null), { convidados: 0, marcas: 0 })
})

test('finais: um por esporte, ignora finalista quebrado e guarda o campeonato ligado', () => {
  const f = lerFinais({ esportes: [
    { esporte: 'FUTEVOLEI', campeonatoId: 'c1', finalistas: [{ posicao: 1, userId: 'u1', nome: 'Lucas', arroba: 'lucas', fotoUrl: 'javascript:1' }, { posicao: 2 }] },
    { esporte: 'TENIS', finalistas: [] },
    { esporte: 'BEACH_TENNIS', campeonatoId: 'c2', finalistas: [{ posicao: 1, userId: 'u2' }] },
  ] })
  assert.deepEqual(f.map((x) => x.esporte), ['FUTEBOL', 'VOLEI', 'FUTEVOLEI', 'BEACH_TENNIS'])
  assert.deepEqual(f[3], {
    esporte: 'BEACH_TENNIS', campeonatoId: 'c2',
    finalistas: [{ posicao: 1, userId: 'u2', nome: null, arroba: null, fotoUrl: null }],
  })
  assert.deepEqual(lerFinais(null)[3], { esporte: 'BEACH_TENNIS', campeonatoId: null, finalistas: [] })
  assert.deepEqual(f[2], { esporte: 'FUTEVOLEI', campeonatoId: 'c1', finalistas: [{ posicao: 1, userId: 'u1', nome: 'Lucas', arroba: 'lucas', fotoUrl: null }] })
  assert.deepEqual(lerFinais(null)[0], { esporte: 'FUTEBOL', campeonatoId: null, finalistas: [] })
})

test('rotas: lista, nova e uma temporada', () => {
  assert.deepEqual(rotaDoAdmin('/admin/liga/temporadas'), { tela: 'liga-temporadas', sub: 'lista', id: null })
  assert.deepEqual(rotaDoAdmin('/admin/liga/temporadas/nova'), { tela: 'liga-temporadas', sub: 'nova', id: null })
  assert.deepEqual(rotaDoAdmin('/admin/liga/temporadas/abc'), { tela: 'liga-temporadas', sub: 'detalhe', id: 'abc' })
})
