import { NOME_DA_RODADA } from './fichaDoCampeonato.ts'

/**
 * A prévia do formato com times de mentira (Time 1, Time 2…), montada com as mesmas regras do sorteio no servidor
 * (Grupos.java e MataMata.java): rodízio nos grupos, cruzamento fixo 1ºA x 2ºB, e a chave em que no máximo 1 passa
 * direto por fase. `centro` é a altura do meio do jogo, em vagas da primeira fase; `seguinte`, a do jogo para onde leva.
 */
export type JogoDaPrevia = { n: number; a: string; b: string; centro: number; seguinte: number | null }
export type RodadaDaPrevia = { nome: string; jogos: JogoDaPrevia[] }
export type PreviaDoFormato =
  | { tipo: 'grupos'; grupos: { letra: string; times: string[] }[]; passam: number; chave: RodadaDaPrevia[] }
  | { tipo: 'mata'; chave: RodadaDaPrevia[] }
  | { tipo: 'pontos'; times: string[]; rodadas: number; jogos: number }

const MAX_NA_PREVIA = 64
const time = (i: number) => `Time ${i}`
const letra = (i: number) => String.fromCharCode(65 + i)

/** O nome pela distância até a final: com folga, a fase tem menos jogos do que o nome dela diz. */
function nomeDaRodada(indice: number, rodadas: number): string {
  const nome = NOME_DA_RODADA[2 ** (rodadas - indice)]
  return nome ? nome[0].toUpperCase() + nome.slice(1) : `${indice + 1}ª rodada`
}

/** Um lugar da chave: um time (sem lados), um jogo (os dois lados) ou uma folga (só o lado `a`). */
type No = { rotulo: string; a?: No; b?: No; folgas: number; centro: number; seguinte: number | null }

const no = (campos: Partial<No>): No => ({ rotulo: '', folgas: 0, centro: 0, seguinte: null, ...campos })

/** Cada fase joga em pares; com número ímpar passa direto o primeiro da chave entre os que menos folgaram. */
function chave(participantes: string[]): RodadaDaPrevia[] {
  let atual = participantes.map((rotulo) => no({ rotulo }))
  let rodadas = 0
  while (atual.length > 1) {
    const folga = atual.length % 2 === 0 ? null : atual.reduce((x, y) => (y.folgas < x.folgas ? y : x))
    const seguinte: No[] = []
    let espera: No | null = null
    for (const x of atual) {
      if (x === folga) seguinte.push(no({ a: x, folgas: x.folgas + 1 }))
      else if (!espera) espera = x
      else {
        seguinte.push(no({ a: espera, b: x, folgas: Math.max(espera.folgas, x.folgas) }))
        espera = null
      }
    }
    atual = seguinte
    rodadas++
  }

  const fases: No[][] = Array.from({ length: rodadas }, () => [])
  let vagas = 0
  const colocar = (x: No, rodada: number): number => {
    if (rodada === 1) x.centro = vagas++ + 0.5
    else {
      const a = colocar(x.a!, rodada - 1)
      x.centro = x.b ? (a + colocar(x.b, rodada - 1)) / 2 : a
      x.a!.seguinte = x.centro
      if (x.b) x.b.seguinte = x.centro
    }
    fases[rodada - 1].push(x)
    return x.centro
  }
  colocar(atual[0], rodadas)

  let n = 0
  return fases.map((fase, i) => ({
    nome: nomeDaRodada(i, rodadas),
    jogos: fase.map((x) => {
      if (x.b) n++
      x.rotulo = x.b ? `Venc. jogo ${n}` : x.a!.rotulo
      return { n: x.b ? n : 0, a: x.a!.rotulo, b: x.b?.rotulo ?? 'folga', centro: x.centro, seguinte: x.seguinte }
    }),
  }))
}

/** A ordem das posições na chave clássica (com 8: 1x8, 4x5, 2x7, 3x6). */
function posicoes(tamanho: number): number[] {
  let p = [1]
  while (p.length < tamanho) {
    const dobro = p.length * 2
    p = p.flatMap((x) => [x, dobro + 1 - x])
  }
  return p
}

/** Null quando os números ainda não fecham (o formulário já mostra o erro). */
export function previaDoFormato(formato: string, times: number | null, tamanho: number | null, passam: number | null): PreviaDoFormato | null {
  if (times === null || times < 2 || times > MAX_NA_PREVIA) return null
  if (formato === 'PONTOS_CORRIDOS') {
    return { tipo: 'pontos', times: Array.from({ length: times }, (_, i) => time(i + 1)), rodadas: times % 2 === 0 ? times - 1 : times, jogos: (times * (times - 1)) / 2 }
  }
  if (formato === 'MATA_MATA') {
    let tamanhoDaChave = 2
    while (tamanhoDaChave < times) tamanhoDaChave *= 2
    return { tipo: 'mata', chave: chave(posicoes(tamanhoDaChave).filter((p) => p <= times).map(time)) }
  }
  if (tamanho === null || passam === null || tamanho < 2 || times % tamanho !== 0) return null
  const quantos = times / tamanho
  // Só desenha quando a conta fecha (a mesma regra do servidor): grupos em par e uma chave sem folga.
  if (quantos < 2 || quantos > 8 || passam < 1 || passam > 2 || passam >= tamanho || ![2, 4, 8, 16].includes(quantos * passam)) return null
  const grupos = Array.from({ length: quantos }, (_, g) => ({ letra: letra(g), times: [] as string[] }))
  for (let i = 0; i < times; i++) grupos[i % quantos].times.push(time(i + 1))
  const classificados: string[] = []
  for (let g = 0; g < quantos; g += 2) classificados.push(`1º ${letra(g)}`, `${passam}º ${letra(g + 1)}`)
  if (passam === 2) for (let g = 0; g < quantos; g += 2) classificados.push(`1º ${letra(g + 1)}`, `2º ${letra(g)}`)
  return { tipo: 'grupos', grupos, passam, chave: chave(classificados) }
}
