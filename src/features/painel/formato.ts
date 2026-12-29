import type { Esporte } from './api.ts'

const ESPORTES: Record<Esporte, string> = { FUTEBOL: 'Futebol', VOLEI: 'Vôlei', FUTEVOLEI: 'Futevôlei', BEACH_TENNIS: 'Beach tennis' }

export function nomeDoEsporte(esporte: Esporte): string {
  return ESPORTES[esporte] ?? esporte
}

export function reais(centavos: number): string {
  const valor = (centavos / 100).toLocaleString('pt-BR', {
    minimumFractionDigits: centavos % 100 ? 2 : 0,
    maximumFractionDigits: 2,
  })
  return `R$ ${valor}`
}

export function valorPorHora(centavos: number): string {
  return `${reais(centavos)}/h`
}

/** "1h", "1h30", "30 min". */
export function tempo(minutos: number): string {
  const horas = Math.floor(minutos / 60)
  const resto = minutos % 60
  if (horas === 0) return `${resto} min`
  return resto === 0 ? `${horas}h` : `${horas}h${String(resto).padStart(2, '0')}`
}

/** O valor de um tempo de aluguel: a conta do valor por hora. */
export function valorDoTempo(centavosPorHora: number, minutos: number): string {
  return reais(Math.round((centavosPorHora * minutos) / 60))
}

const VALOR = /^(\d{1,3}(?:\.\d{3})+|\d+)(?:,(\d{1,2}))?$/

export function lerValor(texto: string): { centavos: number | null } | { erro: string } {
  const limpo = texto.trim().replace(/^R\$\s*/, '')
  if (!limpo) return { centavos: null }
  const achado = VALOR.exec(limpo)
  if (!achado) return { erro: 'Use o valor como 120,00.' }
  const centavos = Number(achado[1].replaceAll('.', '')) * 100 + Number((achado[2] ?? '').padEnd(2, '0'))
  if (centavos < 1 || centavos > 100_000) return { erro: 'O valor vai de R$ 0,01 a R$ 1.000,00.' }
  return { centavos }
}

export function textoDoValor(centavos: number): string {
  return (centavos / 100).toFixed(2).replace('.', ',')
}
