import type { Janela } from './api.ts'

export type Periodo = { abre: number; fecha: number }
export type GradeDaSemana = Periodo[][]

export const DIAS = ['Segunda', 'Terça', 'Quarta', 'Quinta', 'Sexta', 'Sábado', 'Domingo']
export const MAX_PERIODOS = 6
export const FIM_DO_DIA = 24 * 60
const PASSO = 30

export function minutos(hora: string): number {
  const [h, m] = hora.split(':').map(Number)
  return h * 60 + m
}

export function hora(minutosDoDia: number): string {
  const h = Math.floor(minutosDoDia / 60)
  const m = minutosDoDia % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`
}

export function daApi(janelas: Janela[]): GradeDaSemana {
  const grade: GradeDaSemana = DIAS.map(() => [])
  for (const janela of janelas) {
    grade[janela.diaDaSemana - 1]?.push({ abre: minutos(janela.abre), fecha: minutos(janela.fecha) })
  }
  return grade.map((dia) => dia.sort((a, b) => a.abre - b.abre))
}

export function paraApi(grade: GradeDaSemana): Janela[] {
  return grade.flatMap((dia, i) =>
    dia.map((periodo) => ({ diaDaSemana: i + 1, abre: hora(periodo.abre), fecha: hora(periodo.fecha) })),
  )
}

export function periodoNovo(dia: Periodo[]): Periodo {
  if (dia.length === 0) return { abre: 8 * 60, fecha: 22 * 60 }
  const ultimo = Math.max(...dia.map((p) => p.fecha))
  return { abre: Math.min(ultimo, FIM_DO_DIA - PASSO), fecha: FIM_DO_DIA }
}

export function opcoesDeHora(de: number, ate: number, atual: number): number[] {
  const opcoes: number[] = []
  for (let m = de; m <= ate; m += PASSO) opcoes.push(m)
  if (!opcoes.includes(atual)) opcoes.push(atual)
  return opcoes.sort((a, b) => a - b)
}

export function problemaDoDia(dia: Periodo[]): string | undefined {
  if (dia.some((p) => p.abre >= p.fecha)) return 'O horário de abrir vem antes do de fechar.'
  const ordenados = [...dia].sort((a, b) => a.abre - b.abre)
  for (let i = 1; i < ordenados.length; i++) {
    if (ordenados[i].abre < ordenados[i - 1].fecha) return 'Os horários de um mesmo dia não podem se sobrepor.'
  }
  return undefined
}

/** De quando a quando uma reserva pode começar em cada período. Os começos andam de meia em meia hora, no servidor. */
export function previaDoDia(dia: Periodo[], minimo: number): string[] {
  return [...dia]
    .sort((a, b) => a.abre - b.abre)
    .map(({ abre, fecha }) => {
      const ultimo = abre + Math.floor((fecha - minimo - abre) / PASSO) * PASSO
      if (ultimo < abre) return `O período das ${hora(abre)} às ${hora(fecha)} é menor que o tempo mínimo: ninguém consegue alugar.`
      if (ultimo === abre) return `Reservas começam às ${hora(abre)}.`
      return `Reservas começam das ${hora(abre)} às ${hora(ultimo)}, de meia em meia hora.`
    })
}
