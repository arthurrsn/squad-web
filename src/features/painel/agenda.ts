import type { Bloqueio, Pessoa, ReservaNaAgenda } from './api.ts'
import { dataHoraCurta, diaEMes, diaEmSaoPaulo, horaEmSaoPaulo, somarDias } from './datas.ts'

export function quemReservou(pessoa: Pessoa): string {
  const nome = [pessoa.nome, pessoa.sobrenome].filter(Boolean).join(' ')
  if (!nome) return 'Conta apagada'
  return pessoa.arroba ? `${nome} (@${pessoa.arroba})` : nome
}

export function textoDoCancelamento(reserva: ReservaNaAgenda): string {
  if (!reserva.canceladaEm) return ''
  const quando = dataHoraCurta(reserva.canceladaEm)
  if (reserva.canceladaPor === 'DONO') return `pela quadra em ${quando}${reserva.motivo ? `: ${reserva.motivo}` : ''}`
  if (reserva.canceladaPor === 'TROCA') return `remarcada pelo organizador em ${quando}`
  return `pelo organizador em ${quando}`
}

export function intervaloDoBloqueio(bloqueio: Bloqueio): string {
  const { inicio, fim } = bloqueio
  const final = horaFinal(inicio, fim)
  if (diaEmSaoPaulo(inicio) === diaEmSaoPaulo(fim) || final === '24:00') {
    return `${horaEmSaoPaulo(inicio)} às ${final}`
  }
  return `${diaEMes(inicio)} ${horaEmSaoPaulo(inicio)} até ${diaEMes(fim)} ${horaEmSaoPaulo(fim)}`
}

function horaFinal(inicio: string, fim: string): string {
  const meiaNoiteSeguinte = diaEmSaoPaulo(fim) === somarDias(diaEmSaoPaulo(inicio), 1) && horaEmSaoPaulo(fim) === '00:00'
  return meiaNoiteSeguinte ? '24:00' : horaEmSaoPaulo(fim)
}
