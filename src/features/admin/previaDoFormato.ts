import { NOME_DA_RODADA } from './fichaDoCampeonato.ts'

/**
 * A prévia do formato com times de mentira (Time 1, Time 2…), montada com as mesmas regras do sorteio no servidor
 * (Grupos.java e MataMata.java): rodízio nos grupos, cruzamento fixo 1ºA x 2ºB, e a chave clássica com folgas.
 */
export type JogoDaPrevia = { n: number; a: string; b: string }
export type RodadaDaPrevia = { nome: string; jogos: JogoDaPrevia[] }
export type PreviaDoFormato =
  | { tipo: 'grupos'; grupos: { letra: string; times: string[] }[]; passam: number; chave: RodadaDaPrevia[] }
  | { tipo: 'mata'; chave: RodadaDaPrevia[] }
  | { tipo: 'pontos'; times: string[]; rodadas: number; jogos: number }

const MAX_NA_PREVIA = 64
const time = (i: number) => `Time ${i}`
const letra = (i: number) => String.fromCharCode(65 + i)

function nomeDaRodada(jogos: number, indice: number): string {
  const nome = NOME_DA_RODADA[jogos * 2]
  return nome ? nome[0].toUpperCase() + nome.slice(1) : `${indice + 1}ª rodada`
}

/** Monta da primeira rodada até a final: o vencedor do jogo k entra no jogo (k + 1) / 2 da rodada seguinte. */
function chave(primeira: { a: string; b: string }[]): RodadaDaPrevia[] {
  let n = 0
  const vencedor = (j: JogoDaPrevia) => (j.b === 'folga' ? j.a : `Venc. jogo ${j.n}`)
  const rodadas: RodadaDaPrevia[] = []
  let atual: JogoDaPrevia[] = primeira.map((j) => ({ n: j.b === 'folga' ? 0 : ++n, ...j }))
  while (atual.length >= 1) {
    rodadas.push({ nome: nomeDaRodada(atual.length, rodadas.length), jogos: atual })
    if (atual.length === 1) break
    const anterior = atual
    atual = []
    for (let i = 0; i < anterior.length; i += 2) atual.push({ n: ++n, a: vencedor(anterior[i]), b: vencedor(anterior[i + 1]) })
  }
  return rodadas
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
    const p = posicoes(tamanhoDaChave)
    const primeira = []
    for (let i = 0; i < p.length; i += 2) {
      const [a, b] = [p[i], p[i + 1]].map((x) => (x <= times ? time(x) : 'folga'))
      primeira.push(a === 'folga' ? { a: b, b: a } : { a, b })
    }
    return { tipo: 'mata', chave: chave(primeira) }
  }
  if (tamanho === null || passam === null || tamanho < 2 || times % tamanho !== 0) return null
  const quantos = times / tamanho
  // Só desenha quando a conta fecha (a mesma regra do servidor): grupos em par e uma chave sem folga.
  if (quantos < 2 || quantos > 8 || passam < 1 || passam > 2 || passam >= tamanho || ![2, 4, 8, 16].includes(quantos * passam)) return null
  const grupos = Array.from({ length: quantos }, (_, g) => ({ letra: letra(g), times: [] as string[] }))
  for (let i = 0; i < times; i++) grupos[i % quantos].times.push(time(i + 1))
  const primeira = []
  for (let g = 0; g < quantos; g += 2) primeira.push({ a: `1º ${letra(g)}`, b: passam === 1 ? `1º ${letra(g + 1)}` : `2º ${letra(g + 1)}` })
  if (passam === 2) for (let g = 0; g < quantos; g += 2) primeira.push({ a: `1º ${letra(g + 1)}`, b: `2º ${letra(g)}` })
  return { tipo: 'grupos', grupos, passam, chave: chave(primeira) }
}
