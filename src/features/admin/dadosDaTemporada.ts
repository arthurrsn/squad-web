import { ESPORTES, type Esporte } from './liga.ts'
import { lista, numero, objeto, texto, url } from './ler.ts'
import { diaEMes } from './tempo.ts'

export type Situacao = 'AGENDADA' | 'ABERTA' | 'FECHADA'

export type Temporada = {
  id: string
  numero: number | null
  nome: string
  sigla: string
  comecaEm: string
  terminaEm: string
  finalistas: number
  premio: string
  situacao: Situacao
}

export type Linha = { posicao: number; userId: string; nome: string | null; fotoUrl: string | null; elo: number | null; pontos: number; ganho: number; jogos: number }
export type Tabela = { temporadaId: string; minimoDeJogos: number; jogadores: Linha[] }

export const NOME_MAX = 40
export const SIGLA_MAX = 8
export const PREMIO_MAX = 500
export const FINALISTAS_MAX = 200
export const POR_PAGINA = 10

const SITUACOES: Situacao[] = ['AGENDADA', 'ABERTA', 'FECHADA']

/** Os seis elos, na ordem do backend (0..5). As cores são as do desenho (`--elo-N` no index.css). */
export const NOMES_DOS_ELOS = ['Base', 'Titular', 'Destaque', 'Craque', 'Fenômeno', 'Ídolo']

export const nomeDoElo = (elo: number | null): string | null => (elo !== null && NOMES_DOS_ELOS[elo]) || null

function lerTemporada(v: unknown): Temporada | null {
  const o = objeto(v)
  const id = texto(o?.id)
  const nome = texto(o?.nome)
  const comecaEm = texto(o?.comecaEm)
  const terminaEm = texto(o?.terminaEm)
  const situacao = SITUACOES.find((s) => s === o?.situacao)
  const finalistas = numero(o?.finalistas)
  if (!o || !id || !nome || !comecaEm || !terminaEm || !situacao || finalistas === null) return null
  return {
    id, nome, comecaEm, terminaEm, situacao, finalistas,
    numero: numero(o.numero),
    sigla: texto(o.sigla) ?? '',
    premio: typeof o.premio === 'string' ? o.premio : '',
  }
}

export const lerUma = (corpo: unknown): Temporada | null => lerTemporada(corpo)

export function lerListaDeTemporadas(corpo: unknown): { itens: Temporada[]; proximo: string | null } {
  const o = objeto(corpo)
  return {
    itens: lista(o?.itens).map(lerTemporada).filter((t): t is Temporada => t !== null),
    proximo: texto(o?.proximo),
  }
}

function lerLinha(v: unknown): Linha | null {
  const o = objeto(v)
  const userId = texto(o?.userId)
  const posicao = numero(o?.posicao)
  if (!o || !userId || posicao === null) return null
  const elo = numero(o.elo)
  return { posicao, userId, nome: texto(o.nome), fotoUrl: url(o.fotoUrl), elo: elo !== null && elo >= 0 && elo <= 5 ? elo : null, pontos: numero(o.pontos) ?? 0, ganho: numero(o.ganho) ?? 0, jogos: numero(o.jogos) ?? 0 }
}

/** Corpo de `GET /temporadas/atual`; sem temporada aberta o servidor responde 204 e o corpo chega nulo. */
export function lerTabela(corpo: unknown): Tabela | null {
  const o = objeto(corpo)
  const temporadaId = texto(o?.id)
  if (!o || !temporadaId) return null
  return {
    temporadaId,
    minimoDeJogos: numero(o.minimoDeJogos) ?? 0,
    jogadores: lista(o.jogadores).map(lerLinha).filter((l): l is Linha => l !== null),
  }
}

export type Finalista = { posicao: number; userId: string; nome: string | null; arroba: string | null; fotoUrl: string | null }
export type FinalDoEsporte = { esporte: Esporte; campeonatoId: string | null; finalistas: Finalista[] }

function lerFinalista(v: unknown): Finalista | null {
  const o = objeto(v)
  const userId = texto(o?.userId)
  const posicao = numero(o?.posicao)
  if (!o || !userId || posicao === null) return null
  return { posicao, userId, nome: texto(o.nome), arroba: texto(o.arroba), fotoUrl: url(o.fotoUrl) }
}

/** Sempre um por esporte da Liga, na ordem das abas. */
export function lerFinais(corpo: unknown): FinalDoEsporte[] {
  const vindos = lista(objeto(corpo)?.esportes).map(objeto)
  return ESPORTES.map(({ valor }) => {
    const o = vindos.find((x) => x?.esporte === valor)
    return {
      esporte: valor,
      campeonatoId: texto(o?.campeonatoId),
      finalistas: lista(o?.finalistas).map(lerFinalista).filter((f): f is Finalista => f !== null),
    }
  })
}

export type Fechada = { convidados: number; marcas: number }

export function lerFechada(corpo: unknown): Fechada {
  const o = objeto(corpo)
  return { convidados: lista(o?.convidados).length, marcas: numero(o?.marcas) ?? 0 }
}

/** Os pontos do último finalista: a linha da final. Nula se a tabela carregada (até 50) não chega nela. */
export function linhaDaFinal(t: Tabela, finalistas: number): number | null {
  return t.jogadores.find((l) => l.posicao === finalistas)?.pontos ?? null
}

export const ganhoEmTexto = (ganho: number): string => (ganho > 0 ? `+${ganho}` : `${ganho}`)

/* Datas: o servidor guarda UTC; o painel mostra e pede em Brasília (UTC−3, sem horário de verão). */
const BRASILIA_MS = 3 * 3600_000
const DIA_MS = 24 * 3600_000

const dataValida = (iso: string | null): Date | null => {
  const d = iso ? new Date(iso) : null
  return d && !Number.isNaN(d.getTime()) ? d : null
}

/** UTC → valor do `<input type="datetime-local">` em Brasília. */
export function paraCampo(iso: string | null): string {
  const d = dataValida(iso)
  return d ? new Date(d.getTime() - BRASILIA_MS).toISOString().slice(0, 16) : ''
}

/** Valor do campo em Brasília → UTC; nulo se vazio ou fora do formato. */
export function doCampo(valor: string): string | null {
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(valor)) return null
  const d = new Date(`${valor}:00-03:00`)
  return Number.isNaN(d.getTime()) ? null : d.toISOString()
}

const comoCampo = (ms: number) => new Date(ms).toISOString().slice(0, 16)

/** Começa amanhã às 0h; termina três meses depois, às 23h59 (como no desenho). */
export function datasPadrao(agora: Date): { comecaEm: string; terminaEm: string } {
  const l = new Date(agora.getTime() - BRASILIA_MS)
  const a = l.getUTCFullYear()
  const m = l.getUTCMonth()
  const d = l.getUTCDate()
  return { comecaEm: comoCampo(Date.UTC(a, m, d + 1)), terminaEm: comoCampo(Date.UTC(a, m + 3, d + 1) - 60_000) }
}

export function duracaoEmDias(comecaEm: string, terminaEm: string): number | null {
  const a = dataValida(comecaEm)
  const b = dataValida(terminaEm)
  return a && b && b > a ? Math.ceil((b.getTime() - a.getTime()) / DIA_MS) : null
}

export const diasPara = (iso: string, agora: Date): number => {
  const d = dataValida(iso)
  return d ? Math.max(0, Math.ceil((d.getTime() - agora.getTime()) / DIA_MS)) : 0
}

const anoDe = (iso: string): string => {
  const d = dataValida(iso)
  return d ? String(new Date(d.getTime() - BRASILIA_MS).getUTCFullYear()) : ''
}

export const periodoEmTexto = (t: Pick<Temporada, 'comecaEm' | 'terminaEm'>): string =>
  `${diaEMes(t.comecaEm)} a ${diaEMes(t.terminaEm)} ${anoDe(t.terminaEm)}`

/** O fechamento só vale depois do fim (o servidor recusa antes com 409 `ANTES_DO_FIM`). */
export const podeFechar = (t: Temporada, agora: Date): boolean =>
  t.situacao === 'ABERTA' && (dataValida(t.terminaEm)?.getTime() ?? Infinity) <= agora.getTime()

export function situacaoEmTexto(t: Temporada, agora: Date): string {
  if (t.situacao === 'FECHADA') return 'FECHADA'
  if (t.situacao === 'AGENDADA') return `ABRE EM ${diaEMes(t.comecaEm).toUpperCase()}`
  if (podeFechar(t, agora)) return `TERMINOU ${diaEMes(t.terminaEm).toUpperCase()}`
  const dias = diasPara(t.terminaEm, agora)
  return `ABERTA · FALTAM ${dias} ${dias === 1 ? 'DIA' : 'DIAS'}`
}

/** `aberta`: depois de abrir só finalistas, prêmio e fim mudam (o servidor recusa o resto com 409 `JA_ABRIU`). */
export type Modo = 'nova' | 'agendada' | 'aberta'
export type Digitado = { nome: string; sigla: string; comecaEm: string; terminaEm: string; finalistas: string; premio: string }
export type Erros = Partial<Record<keyof Digitado, string>>

export const digitadoDe = (t: Temporada): Digitado => ({
  nome: t.nome, sigla: t.sigla, comecaEm: paraCampo(t.comecaEm), terminaEm: paraCampo(t.terminaEm),
  finalistas: String(t.finalistas), premio: t.premio,
})

/** Conveniência de UX; a regra de verdade é do servidor, que responde 400 por campo. */
export function errosDaTemporada(d: Digitado, modo: Modo): Erros {
  const e: Erros = {}
  if (modo !== 'aberta') {
    const nome = d.nome.trim()
    if (nome.length < 3 || nome.length > NOME_MAX) e.nome = `O nome tem de 3 a ${NOME_MAX} caracteres.`
    if (!new RegExp(`^[\\p{L}\\p{N}]{1,${SIGLA_MAX}}$`, 'u').test(d.sigla.trim())) e.sigla = `A sigla tem de 1 a ${SIGLA_MAX} letras ou números.`
    if (!doCampo(d.comecaEm)) e.comecaEm = 'Informe o início.'
  }
  const fim = doCampo(d.terminaEm)
  const inicio = doCampo(d.comecaEm)
  if (!fim) e.terminaEm = 'Informe o fim.'
  else if (inicio && fim <= inicio) e.terminaEm = 'O fim tem de ser depois do início.'
  const n = Number(d.finalistas)
  if (d.finalistas.trim() === '' || !Number.isInteger(n) || n < 1 || n > FINALISTAS_MAX) e.finalistas = `Os finalistas vão de 1 a ${FINALISTAS_MAX}.`
  if (d.premio.length > PREMIO_MAX) e.premio = `O prêmio tem até ${PREMIO_MAX} caracteres.`
  return e
}

export function corpoDaTemporada(d: Digitado, modo: Modo) {
  const comum = { terminaEm: doCampo(d.terminaEm), finalistas: Number(d.finalistas), premio: d.premio.trim() }
  if (modo === 'aberta') return comum
  return { nome: d.nome.trim(), sigla: d.sigla.trim(), comecaEm: doCampo(d.comecaEm), ...comum }
}

export const CAMPOS_DA_TEMPORADA: (keyof Digitado)[] = ['nome', 'sigla', 'comecaEm', 'terminaEm', 'finalistas', 'premio']
