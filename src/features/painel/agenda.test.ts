import assert from 'node:assert/strict'
import { test } from 'node:test'
import { intervaloDoBloqueio, quemReservou, textoDoCancelamento } from './agenda.ts'
import type { ReservaNaAgenda } from './api.ts'

const ana = { userId: 'u1', nome: 'Ana', sobrenome: 'Souza', arroba: 'ana.souza' }

function reserva(id: string, inicio: string, fim: string, extra: Partial<ReservaNaAgenda> = {}): ReservaNaAgenda {
  return {
    id,
    inicio,
    fim,
    origem: 'PARTIDA',
    partidaId: 'p1',
    jogoId: null,
    reservadoPor: ana,
    criadaEm: inicio,
    canceladaEm: null,
    canceladaPor: null,
    motivo: null,
    ...extra,
  }
}

test('quem reservou', () => {
  assert.equal(quemReservou(ana), 'Ana Souza (@ana.souza)')
  assert.equal(quemReservou({ userId: 'u2', nome: null, sobrenome: null, arroba: null }), 'Conta apagada')
})

test('quem cancelou a reserva', () => {
  const cancelada = (extra: Partial<ReservaNaAgenda>) =>
    textoDoCancelamento(
      reserva('r', '2026-11-14T22:00:00Z', '2026-11-14T23:00:00Z', { canceladaEm: '2026-11-13T21:40:00Z', ...extra }),
    )
  assert.equal(cancelada({ canceladaPor: 'ORGANIZADOR' }), 'pelo organizador em 13/11 às 18:40')
  assert.equal(
    cancelada({ canceladaPor: 'DONO', motivo: 'manutenção no piso' }),
    'pela quadra em 13/11 às 18:40: manutenção no piso',
  )
  assert.equal(cancelada({ canceladaPor: 'DONO' }), 'pela quadra em 13/11 às 18:40')
  assert.equal(cancelada({ canceladaPor: 'TROCA' }), 'remarcada pelo organizador em 13/11 às 18:40')
  assert.equal(textoDoCancelamento(reserva('r', '2026-11-14T22:00:00Z', '2026-11-14T23:00:00Z')), '')
})

test('intervalo do bloqueio', () => {
  const bloqueio = (inicio: string, fim: string) => intervaloDoBloqueio({ id: 'b', inicio, fim, motivo: null, cliente: null })
  assert.equal(bloqueio('2026-11-09T15:00:00Z', '2026-11-09T17:00:00Z'), '12:00 às 14:00')
  assert.equal(bloqueio('2026-11-15T11:00:00Z', '2026-11-16T03:00:00Z'), '08:00 às 24:00')
  assert.equal(bloqueio('2026-11-15T11:00:00Z', '2026-11-18T02:00:00Z'), '15/11 08:00 até 17/11 23:00')
})
