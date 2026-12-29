import assert from 'node:assert/strict'
import { test } from 'node:test'
import type { AgendaDaQuadra, Quadra } from './api.ts'
import { canceladasDoDia, colunaDoDia, faixaDoDia, instanteDoMinuto, minutoNoDia, resumoDoDia } from './dia.ts'

const DIA = '2027-01-04' // segunda
const ONTEM = Date.parse('2027-01-03T12:00:00-03:00')
const quadra: Quadra = {
  id: 'q1', localId: 'l1', nome: 'Quadra 1', esportes: ['FUTEBOL'], duracaoMinutos: 60, valorHoraCentavos: 12000, ativa: true,
  grade: [{ diaDaSemana: 1, abre: '18:00', fecha: '22:00' }, { diaDaSemana: 2, abre: '08:00', fecha: '09:00' }],
}
const pessoa = { userId: 'u', nome: 'Ana', sobrenome: null, arroba: null }
const reserva = (de: string, ate: string, canceladaEm: string | null = null) => ({
  id: de, inicio: `${DIA}T${de}:00-03:00`, fim: `${DIA}T${ate}:00-03:00`, origem: 'PARTIDA' as const, partidaId: 'p',
  jogoId: null, reservadoPor: pessoa, criadaEm: '', canceladaEm, canceladaPor: null, motivo: null,
})
const agenda = (parcial: Partial<AgendaDaQuadra>): AgendaDaQuadra => ({ quadraId: 'q1', reservas: [], bloqueios: [], ...parcial })
const tipos = (c: ReturnType<typeof colunaDoDia>) => c.map((e) => `${e.inicio / 60}:${e.tipo}`)

test('a coluna junta o que está marcado com o que sobrou da grade do dia', () => {
  const coluna = colunaDoDia(quadra, agenda({ reservas: [reserva('19:00', '20:00'), reserva('20:00', '21:00', 'x')] }), DIA, ONTEM)
  assert.deepEqual(tipos(coluna), ['18:livre', '19:reserva', '20:livre', '21:livre'])
})

test('horário que já começou não fica livre', () => {
  const coluna = colunaDoDia(quadra, undefined, DIA, Date.parse(`${DIA}T19:00:00-03:00`))
  assert.deepEqual(tipos(coluna), ['18:passou', '19:passou', '20:livre', '21:livre'])
})

test('vão menor que o mínimo é sobra, e o último pedaço livre fica com o resto', () => {
  const bloqueio = { id: 'b', inicio: `${DIA}T18:30:00-03:00`, fim: `${DIA}T19:30:00-03:00`, motivo: null, cliente: 'Rui' }
  assert.deepEqual(tipos(colunaDoDia(quadra, agenda({ bloqueios: [bloqueio] }), DIA, ONTEM)), ['18:sobra', '18.5:bloqueio', '19.5:livre', '20.5:livre'])
})

test('o vão é cortado no mínimo da quadra', () => {
  const pedacos = (minimo: number, agendaDoDia?: AgendaDaQuadra) =>
    colunaDoDia({ ...quadra, duracaoMinutos: minimo }, agendaDoDia, DIA, ONTEM).map((e) => `${e.tipo} ${e.inicio / 60}-${e.fim / 60}`)
  assert.deepEqual(pedacos(90), ['livre 18-19.5', 'livre 19.5-22'])
  assert.deepEqual(pedacos(120), ['livre 18-20', 'livre 20-22'])
  assert.deepEqual(pedacos(90, agenda({ reservas: [reserva('19:00', '20:30')] })), ['sobra 18-19', 'reserva 19-20.5', 'livre 20.5-22'])
  assert.deepEqual(pedacos(60, agenda({ reservas: [reserva('18:00', '22:00')] })), ['reserva 18-22'])
})

test('marcados que se cruzam ou saem da janela não criam vão falso', () => {
  const bloqueio = { id: 'b', inicio: `${DIA}T17:00:00-03:00`, fim: `${DIA}T20:00:00-03:00`, motivo: null, cliente: null }
  const coluna = colunaDoDia(quadra, agenda({ reservas: [reserva('19:00', '19:30'), reserva('21:30', '23:00')], bloqueios: [bloqueio] }), DIA, ONTEM)
  assert.deepEqual(coluna.filter((e) => e.tipo === 'livre' || e.tipo === 'sobra').map((e) => [e.inicio / 60, e.fim / 60]), [[20, 21.5]])
})

test('bloqueio de vários dias é cortado no dia e não estica a agenda', () => {
  const bloqueio = { id: 'b', inicio: '2027-01-02T10:00:00-03:00', fim: '2027-01-09T10:00:00-03:00', motivo: 'Obra', cliente: null }
  const coluna = colunaDoDia(quadra, agenda({ bloqueios: [bloqueio] }), DIA, ONTEM)
  assert.deepEqual(coluna.map((e) => [e.inicio, e.fim]), [[0, 1440]])
  assert.deepEqual(faixaDoDia([coluna, colunaDoDia(quadra, undefined, DIA, ONTEM)]), { abre: 18 * 60, fecha: 22 * 60 })
  assert.deepEqual(faixaDoDia([coluna]), { abre: 8 * 60, fecha: 22 * 60 })
})

test('quadra desativada só mostra o que já estava marcado', () => {
  const coluna = colunaDoDia({ ...quadra, ativa: false }, agenda({ reservas: [reserva('19:00', '20:00')] }), DIA, ONTEM)
  assert.deepEqual(tipos(coluna), ['19:reserva'])
})

test('o resumo conta app e telefone, e estima pelo valor da hora', () => {
  const bloqueios = [
    { id: 'b', inicio: `${DIA}T20:00:00-03:00`, fim: `${DIA}T21:30:00-03:00`, motivo: null, cliente: 'Rui' },
    { id: 'c', inicio: `${DIA}T18:00:00-03:00`, fim: `${DIA}T19:00:00-03:00`, motivo: 'Chuva', cliente: null },
  ]
  const coluna = colunaDoDia(quadra, agenda({ reservas: [reserva('19:00', '20:00')], bloqueios }), DIA, ONTEM)
  assert.deepEqual(resumoDoDia([quadra], [coluna]), { reservas: 2, minutosLivres: 0, centavos: 30000 })
})

test('canceladas saem à parte, e o minuto vai e volta', () => {
  assert.equal(canceladasDoDia([agenda({ reservas: [reserva('19:00', '20:00'), reserva('20:00', '21:00', 'x')] })]).length, 1)
  assert.equal(minutoNoDia(instanteDoMinuto(DIA, 1170), DIA), 1170)
})
