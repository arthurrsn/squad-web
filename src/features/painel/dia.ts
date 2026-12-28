import type { AgendaDaQuadra, Bloqueio, Quadra, ReservaNaAgenda } from './api.ts'
import { FIM_DO_DIA, hora, minutos } from './grade.ts'

/** Um pedaço da coluna de uma quadra, em minutos desde a meia-noite do dia. */
export type Espaco = { inicio: number; fim: number } & (
  | { tipo: 'livre' }
  | { tipo: 'passou' }
  | { tipo: 'reserva'; reserva: ReservaNaAgenda }
  | { tipo: 'bloqueio'; bloqueio: Bloqueio }
)

const ABRE_PADRAO = 8 * 60
const FECHA_PADRAO = 22 * 60

/** São Paulo não tem horário de verão desde 2019: o fuso é sempre -03:00. */
export function minutoNoDia(instante: string | number, dia: string): number {
  const ms = typeof instante === 'number' ? instante : Date.parse(instante)
  return Math.round((ms - Date.parse(`${dia}T00:00:00-03:00`)) / 60_000)
}

export function instanteDoMinuto(dia: string, minuto: number): string {
  return new Date(Date.parse(`${dia}T00:00:00-03:00`) + minuto * 60_000).toISOString()
}

function diaDaSemana(dia: string): number {
  return new Date(`${dia}T12:00:00Z`).getUTCDay() || 7
}

function encosta(a: { inicio: number; fim: number }, b: { inicio: number; fim: number }): boolean {
  return a.inicio < b.fim && b.inicio < a.fim
}

/** O que está marcado e os horários da grade que sobraram, em ordem. Quadra desativada não mostra horário livre. */
export function colunaDoDia(quadra: Quadra, agenda: AgendaDaQuadra | undefined, dia: string, agora: number): Espaco[] {
  const noDia = (inicio: string, fim: string) => ({
    inicio: Math.max(0, minutoNoDia(inicio, dia)),
    fim: Math.min(FIM_DO_DIA, minutoNoDia(fim, dia)),
  })
  const marcados: Espaco[] = [
    ...(agenda?.reservas ?? [])
      .filter((r) => !r.canceladaEm)
      .map((reserva) => ({ tipo: 'reserva' as const, reserva, ...noDia(reserva.inicio, reserva.fim) })),
    ...(agenda?.bloqueios ?? []).map((bloqueio) => ({
      tipo: 'bloqueio' as const,
      bloqueio,
      ...noDia(bloqueio.inicio, bloqueio.fim),
    })),
  ]
  const minutoAtual = minutoNoDia(agora, dia)
  const vagos: Espaco[] = []
  for (const janela of quadra.ativa ? quadra.grade : []) {
    if (janela.diaDaSemana !== diaDaSemana(dia)) continue
    const fecha = minutos(janela.fecha)
    for (let m = minutos(janela.abre); m + quadra.duracaoMinutos <= fecha; m += quadra.duracaoMinutos) {
      const horario = { inicio: m, fim: m + quadra.duracaoMinutos }
      if (marcados.some((x) => encosta(x, horario))) continue
      vagos.push({ tipo: m > minutoAtual ? 'livre' : 'passou', ...horario })
    }
  }
  return [...marcados, ...vagos].sort((a, b) => a.inicio - b.inicio || a.fim - b.fim)
}

/** As horas cheias que cobrem todas as colunas. Sem nada no dia, das 8h às 22h. */
export function faixaDoDia(colunas: Espaco[][]): { abre: number; fecha: number } {
  const todos = colunas.flat()
  if (todos.length === 0) return { abre: ABRE_PADRAO, fecha: FECHA_PADRAO }
  // Bloqueio de dia inteiro não estica a agenda até a madrugada quando há horários no dia.
  const curtos = todos.filter((e) => e.fim - e.inicio < FIM_DO_DIA)
  const base = curtos.length > 0 ? curtos : [{ inicio: ABRE_PADRAO, fim: FECHA_PADRAO }]
  return {
    abre: Math.floor(Math.min(...base.map((e) => e.inicio)) / 60) * 60,
    fecha: Math.ceil(Math.max(...base.map((e) => e.fim)) / 60) * 60,
  }
}

/** O valor é o da hora de cada quadra, só estimado: o pagamento é combinado com a quadra. */
export function resumoDoDia(quadras: Quadra[], colunas: Espaco[][]): { reservas: number; livres: number; centavos: number } {
  let reservas = 0
  let livres = 0
  let centavos = 0
  colunas.forEach((coluna, i) => {
    for (const espaco of coluna) {
      if (espaco.tipo === 'livre') livres++
      if (espaco.tipo === 'reserva' || (espaco.tipo === 'bloqueio' && espaco.bloqueio.cliente)) {
        reservas++
        centavos += Math.round(((quadras[i].valorHoraCentavos ?? 0) * (espaco.fim - espaco.inicio)) / 60)
      }
    }
  })
  return { reservas, livres, centavos }
}

export function canceladasDoDia(agendas: AgendaDaQuadra[]): { quadraId: string; reserva: ReservaNaAgenda }[] {
  return agendas
    .flatMap((a) => a.reservas.filter((r) => r.canceladaEm).map((reserva) => ({ quadraId: a.quadraId, reserva })))
    .sort((a, b) => Date.parse(a.reserva.inicio) - Date.parse(b.reserva.inicio))
}

export function intervalo(espaco: { inicio: number; fim: number }): string {
  return `${hora(espaco.inicio)} às ${hora(espaco.fim)}`
}
