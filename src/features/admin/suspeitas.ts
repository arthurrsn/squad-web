import { lista, objeto, texto, url } from './ler.ts'

export type Pessoa = { userId: string; nome: string | null; arroba: string | null; fotoUrl: string | null }
export type Jogo = { id: string; tipo: string | null; quando: string | null; placar: string | null }
export type Motivo = 'TERCEIRA_VEZ' | 'PAR_REPETIDO' | 'RECUSA_EM_SERIE'

export type Suspeita = {
  id: string
  /** Uma pessoa, ou as duas do par. */
  pessoas: Pessoa[]
  ehPar: boolean
  motivo: Motivo | null
  esporte: string | null
  resumo: string
  jogos: Jogo[]
  criadaEm: string | null
}

export const MOTIVO_MAX = 500
export const DIAS_MAX = 365
export const DIAS_PRONTOS = [30, 90, 180]

export const ROTULO_DO_MOTIVO: Record<Motivo, string> = {
  TERCEIRA_VEZ: '3ª vez',
  PAR_REPETIDO: 'Mesmo par · mesmo vencedor',
  RECUSA_EM_SERIE: 'Recusa com muitos',
}

export const TITULO_DO_MOTIVO: Record<Motivo, string> = {
  TERCEIRA_VEZ: 'Chegou à 3ª vez no fair play ou na contestação',
  PAR_REPETIDO: 'O mesmo par joga sempre com o mesmo vencedor',
  RECUSA_EM_SERIE: 'Fica sem acordo com muitos responsáveis diferentes',
}

const ROTULO_DO_JOGO: Record<string, string> = { DESAFIO: 'Desafio', GALERA: 'Campeonato da galera', OFICIAL: 'Campeonato oficial' }

export const rotuloDoJogo = (tipo: string | null): string => (tipo && ROTULO_DO_JOGO[tipo]) || 'Jogo'

const MOTIVOS: Motivo[] = ['TERCEIRA_VEZ', 'PAR_REPETIDO', 'RECUSA_EM_SERIE']

function lerPessoa(v: unknown): Pessoa | null {
  const o = objeto(v)
  const userId = texto(o?.userId)
  if (!o || !userId) return null
  return { userId, nome: texto(o.nome), arroba: texto(o.arroba), fotoUrl: url(o.fotoUrl) }
}

function lerJogo(v: unknown): Jogo | null {
  const o = objeto(v)
  const id = texto(o?.id)
  if (!o || !id) return null
  return { id, tipo: texto(o.tipo), quando: texto(o.quando), placar: texto(o.placar) }
}

function lerSuspeita(v: unknown): Suspeita | null {
  const o = objeto(v)
  const id = texto(o?.id)
  if (!o || !id) return null
  const par = lista(o.par).map(lerPessoa).filter((p): p is Pessoa => p !== null)
  const unica = lerPessoa(o.pessoa)
  const pessoas = par.length > 0 ? par : unica ? [unica] : []
  if (pessoas.length === 0) return null
  const motivo = MOTIVOS.find((m) => m === o.motivo) ?? null
  return {
    id,
    pessoas,
    ehPar: par.length > 1,
    motivo,
    esporte: texto(o.esporte),
    resumo: texto(o.resumo) ?? '',
    jogos: lista(o.jogos).map(lerJogo).filter((j): j is Jogo => j !== null),
    criadaEm: texto(o.criadaEm),
  }
}

export function lerFila(corpo: unknown): { itens: Suspeita[]; proximo: string | null } {
  const o = objeto(corpo)
  return {
    itens: lista(o?.itens).map(lerSuspeita).filter((s): s is Suspeita => s !== null),
    proximo: texto(o?.proximo),
  }
}

/** "@caio" ou o nome, na falta do @. */
export const nomeDe = (p: Pessoa): string => (p.arroba ? `@${p.arroba}` : (p.nome ?? 'Conta sem nome'))

export const tituloDaSuspeita = (s: Suspeita): string => s.pessoas.map(nomeDe).join(' e ')

export type Decisao = { acao: 'dispensar' | 'suspender'; motivo: string; dias: number | null }

/** Validação de conveniência; a regra de verdade é do servidor (400 `dias` e `motivo`). */
export function errosDaDecisao(d: Decisao): { motivo?: string; dias?: string } {
  const erros: { motivo?: string; dias?: string } = {}
  const motivo = d.motivo.trim()
  if (!motivo) erros.motivo = 'Escreva o motivo.'
  else if (motivo.length > MOTIVO_MAX) erros.motivo = `O motivo tem no máximo ${MOTIVO_MAX} caracteres.`
  if (d.acao === 'suspender' && (d.dias === null || !Number.isInteger(d.dias) || d.dias < 1 || d.dias > DIAS_MAX)) {
    erros.dias = `Informe de 1 a ${DIAS_MAX} dias.`
  }
  return erros
}

/** `pessoas` só vai quando a equipe escolhe um lado do par; sem `pessoas` o servidor suspende os dois. */
export function corpoDaSuspensao(dias: number, motivo: string, escolhidos: string[] | null) {
  return { dias, motivo: motivo.trim(), ...(escolhidos && escolhidos.length > 0 && { pessoas: escolhidos }) }
}
