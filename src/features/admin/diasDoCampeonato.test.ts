import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  adicionarDia, cidadeDoEndereco, erroDosDias, ondeNoCartaz, quandoNoCartaz, tirarDia, trocarData, trocarLugar, trocarMarcacao, type Dia,
} from './diasDoCampeonato.ts'
import { corpoDosDados, FORM_NOVO, formDosDados, lerFicha, oQueMudou } from './fichaDoCampeonato.ts'

const ftm = { localNome: 'FTM Beach Sports', endereco: 'Rua Pedro Gusso, 1306', latitude: -25.4, longitude: -49.3 }
const quadra21 = { localNome: 'Quadra 21', endereco: 'Rua João Bettega, 21', latitude: -25.5, longitude: -49.3 }
const dia = (data: string, l = ftm): Dia => ({ ...l, inicio: `${data}T14:00` })
const tres = [dia('2027-01-09'), dia('2027-01-16'), dia('2027-01-23', quadra21)]
const agora = new Date('2026-12-24T12:00:00-03:00')
const inicios = (d: Dia[]) => d.map((x) => x.inicio)

test('o dia novo vem uma semana depois, na mesma hora e lugar; nunca sobra menos de dois', () => {
  assert.deepEqual(adicionarDia(tres)[3], dia('2027-01-30', quadra21))
  assert.equal(adicionarDia(Array.from({ length: 30 }, () => tres[0])).length, 30)
  assert.deepEqual(inicios(tirarDia(tres, 0)), ['2027-01-16T14:00', '2027-01-23T14:00'])
  assert.equal(tirarDia(tres.slice(1), 0).length, 2)
})

test('adiar um dia empurra os seguintes que ficaram para trás, e o anterior não se mexe', () => {
  assert.deepEqual(inicios(trocarData(tres, 1, '2027-01-25')), ['2027-01-09T14:00', '2027-01-25T14:00', '2027-02-01T14:00'])
  const antes = trocarData(tres, 1, '2027-01-08')
  assert.deepEqual(inicios(antes), ['2027-01-09T14:00', '2027-01-08T14:00', '2027-01-23T14:00'])
  assert.equal(erroDosDias(antes), 'O dia 2 tem que ser depois do dia 1.')
})

test('o primeiro lugar escolhido vale para os dias sem lugar, e só para eles', () => {
  const vazio = { localNome: '', endereco: '', latitude: null, longitude: null }
  const dias = [{ ...tres[0], ...vazio }, tres[2], { ...tres[1], ...vazio }]
  assert.equal(erroDosDias([{ ...tres[0], ...vazio }, tres[1]]), 'Escolha o lugar do dia 1.')
  assert.deepEqual(trocarLugar(dias, 0, ftm).map((d) => d.localNome), ['FTM Beach Sports', 'Quadra 21', 'FTM Beach Sports'])
  assert.equal(erroDosDias(tres), null)
  assert.match(erroDosDias([tres[0], dia('2027-12-01')]) ?? '', /180 dias/)
})

test('trocar de opção: o dia 1 leva e traz o dia e o lugar do um dia só', () => {
  const um = { ...FORM_NOVO, ...ftm, quadraId: 'q1', comecaEm: '2027-01-09T14:00', terminaEm: '2027-01-09' }
  const varios = { ...um, ...trocarMarcacao(um, 'VARIOS_DIAS', agora) }
  assert.deepEqual(varios.dias, [dia('2027-01-09'), dia('2027-01-16')])
  const volta = { ...varios, dias: tirarDia([...varios.dias, tres[2]], 0) }
  const denovo = { ...volta, ...trocarMarcacao(volta, 'UM_DIA', agora) }
  assert.deepEqual([denovo.comecaEm, denovo.terminaEm, denovo.localNome], ['2027-01-16T14:00', '2027-01-16', 'FTM Beach Sports'])
  assert.deepEqual(inicios(trocarMarcacao(FORM_NOVO, 'VARIOS_DIAS', agora).dias ?? []), ['2027-01-02T09:00', '2027-01-09T09:00'], 'sem data, começa num sábado')
  assert.equal(trocarMarcacao(FORM_NOVO, 'UM_DIA', agora).comecaEm, undefined)
  const jogo = { ...FORM_NOVO, marcacao: 'JOGO_A_JOGO' as const, comecaEm: '2027-01-09T00:00' }
  assert.equal(trocarMarcacao(jogo, 'UM_DIA', agora).comecaEm, '2027-01-09T09:00')
})

test('vários dias: o corpo leva os dias, o começo do primeiro e o fim do último', () => {
  const c = corpoDosDados({ ...FORM_NOVO, marcacao: 'VARIOS_DIAS', dias: tres, quadraId: 'q1' }, null)
  assert.deepEqual([c.marcacao, c.comecaEm, c.terminaEm, c.localNome, c.quadraId], ['VARIOS_DIAS', '2027-01-09T14:00:00-03:00', '2027-01-23T23:59:00-03:00', 'FTM Beach Sports', null])
  assert.deepEqual(c.dias[2], { ...quadra21, inicio: '2027-01-23T14:00:00-03:00' })
  assert.deepEqual(corpoDosDados({ ...FORM_NOVO, dias: tres }, null).dias, [], 'fora de vários dias não vai nenhum')
})

test('jogo a jogo: vai a cidade, o começo à meia-noite e nenhum dia', () => {
  const cidade = { localNome: 'Curitiba', endereco: 'Curitiba - PR', latitude: -25.4, longitude: -49.2 }
  const c = corpoDosDados({ ...FORM_NOVO, ...ftm, marcacao: 'JOGO_A_JOGO', cidade, comecaEm: '2027-01-09T14:00', terminaEm: '2027-02-28' }, null)
  assert.deepEqual([c.localNome, c.comecaEm, c.terminaEm], ['Curitiba', '2027-01-09T00:00:00-03:00', '2027-02-28T23:59:00-03:00'])
  assert.deepEqual(c.dias, [])
  assert.equal(cidadeDoEndereco('Rua Pedro Gusso, 1306 - Capão Raso, Curitiba - PR'), 'Curitiba')
  assert.equal(cidadeDoEndereco('Curitiba'), 'Curitiba')
})

test('a ficha abre na opção salva, sem nada mudado, e volta igual', () => {
  const dados = {
    nome: 'Copa', localNome: ftm.localNome, endereco: ftm.endereco, latitude: ftm.latitude, longitude: ftm.longitude, marcacao: 'VARIOS_DIAS',
    comecaEm: '2027-01-09T17:00:00Z', terminaEm: '2027-01-24T02:59:00Z', dias: tres.map((d) => ({ ...d, inicio: new Date(`${d.inicio}:00-03:00`).toISOString() })),
  }
  const f = lerFicha({ id: 'k1', situacao: 'RASCUNHO', dados })
  assert.ok(f)
  const form = formDosDados(f.dados)
  assert.deepEqual(form.dias, tres)
  assert.deepEqual(oQueMudou(form, formDosDados(f.dados)), [])
  assert.deepEqual(oQueMudou(form, { ...form, dias: adicionarDia(form.dias) }), ['as datas'])
  const c = corpoDosDados(form, f.dados)
  assert.deepEqual([c.comecaEm, c.terminaEm], [dados.comecaEm, dados.terminaEm], 'a data intacta volta como veio')
  const antiga = lerFicha({ id: 'k1', situacao: 'RASCUNHO', dados: { nome: 'Copa' } })
  assert.equal(antiga?.dados.marcacao, 'UM_DIA')
})

test('o cartaz diz o mesmo que o app em cada opção', () => {
  const iso = tres.map((d) => ({ ...d, inicio: `${d.inicio}:00-03:00` }))
  const base = { comecaEm: iso[0].inicio, localNome: ftm.localNome, dias: iso }
  assert.equal(quandoNoCartaz({ ...base, marcacao: 'VARIOS_DIAS' }), '9 jan a 23 jan · 3 dias')
  assert.equal(ondeNoCartaz({ ...base, marcacao: 'VARIOS_DIAS' }), 'FTM Beach Sports e mais 1 lugar')
  assert.equal(quandoNoCartaz({ ...base, dias: [], marcacao: 'JOGO_A_JOGO' }), 'Começa em 9 jan')
  assert.equal(ondeNoCartaz({ ...base, localNome: 'Curitiba', dias: [], marcacao: 'JOGO_A_JOGO' }), 'Curitiba · dia e lugar de cada jogo a combinar')
  assert.equal(quandoNoCartaz({ ...base, dias: [], marcacao: 'UM_DIA' }), 'Sáb 9 jan · 14h')
})
