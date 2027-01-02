import { lista, numero, objeto, texto, url } from './ler.ts'

export type Ref = { id: string; nome: string }
export type Placar = { placarA: number; placarB: number; penaltisA: number | null; penaltisB: number | null; sets: string[] }
export type Situacao = 'ESPERANDO_OUTRO_LADO' | 'PARA_DECIDIR' | 'DECIDIDA'
export type Vale = 'LANCADO' | 'CONTESTADO'

export type ItemDaFila = {
  id: string
  campeonatoId: string | null
  campeonato: string
  timeA: string
  timeB: string
  lancado: Placar | null
  respostaAte: string | null
  decididaEm: string | null
  versoes: number
  situacao: Situacao
  vale: Vale | null
}

export type Versao = { lado: string; quem: Ref | null; placar: Placar | null; texto: string | null; fotos: string[]; em: string | null }
export type Castigado = { userId: string; nome: string | null; ate: string | null }
export type Decisao = { vale: Vale; porque: string; em: string | null; castigados: Castigado[] }
export type Historico = { userId: string; nome: string | null; contestou: number; respondeu: number; castigos: number }

export type Contestacao = {
  id: string
  campeonato: string
  campeonatoId: string | null
  timeA: string
  timeB: string
  lancado: Placar | null
  versoes: Versao[]
  respostaAte: string | null
  situacao: Situacao
  decisao: Decisao | null
  historico: Historico[]
}

export const PORQUE_MAX = 500
export const MOTIVO_MAX = 500

const SITUACOES: Situacao[] = ['ESPERANDO_OUTRO_LADO', 'PARA_DECIDIR', 'DECIDIDA']

function lerRef(v: unknown): Ref | null {
  const o = objeto(v)
  const id = texto(o?.id)
  return o && id ? { id, nome: texto(o.nome) ?? 'Sem nome' } : null
}

function lerPlacar(v: unknown): Placar | null {
  const o = objeto(v)
  const a = numero(o?.placarA)
  const b = numero(o?.placarB)
  if (!o || a === null || b === null) return null
  return {
    placarA: a,
    placarB: b,
    penaltisA: numero(o.penaltisA),
    penaltisB: numero(o.penaltisB),
    sets: lista(o.sets).filter((s): s is string => typeof s === 'string'),
  }
}

const lerSituacao = (v: unknown): Situacao => SITUACOES.find((s) => s === v) ?? 'PARA_DECIDIR'
const lerVale = (v: unknown): Vale | null => (v === 'LANCADO' || v === 'CONTESTADO' ? v : null)

function lerItem(v: unknown): ItemDaFila | null {
  const o = objeto(v)
  const id = texto(o?.id)
  if (!o || !id) return null
  return {
    id,
    campeonatoId: texto(objeto(o.campeonato)?.id),
    campeonato: lerRef(o.campeonato)?.nome ?? '',
    timeA: texto(o.timeA) ?? 'Time A',
    timeB: texto(o.timeB) ?? 'Time B',
    lancado: lerPlacar(o.lancado),
    respostaAte: texto(o.respostaAte),
    decididaEm: texto(o.decididaEm),
    versoes: numero(o.versoes) ?? 0,
    situacao: lerSituacao(o.situacao),
    vale: lerVale(o.vale),
  }
}

export function lerFilaDeContestacoes(corpo: unknown): { itens: ItemDaFila[]; proximo: string | null } {
  const o = objeto(corpo)
  return { itens: lista(o?.itens).map(lerItem).filter((i): i is ItemDaFila => i !== null), proximo: texto(o?.proximo) }
}

function lerVersao(v: unknown): Versao | null {
  const o = objeto(v)
  if (!o) return null
  return {
    lado: texto(o.lado) ?? '',
    quem: lerRef(o.quem),
    placar: lerPlacar(o.placar),
    texto: texto(o.texto),
    fotos: lista(o.fotos).map(url).filter((f): f is string => f !== null),
    em: texto(o.em),
  }
}

function lerDecisao(v: unknown): Decisao | null {
  const o = objeto(v)
  const vale = lerVale(o?.vale)
  if (!o || !vale) return null
  return {
    vale,
    porque: texto(o.porque) ?? '',
    em: texto(o.em),
    castigados: lista(o.castigados).flatMap((c) => {
      const x = objeto(c)
      const userId = texto(x?.userId)
      return x && userId ? [{ userId, nome: texto(x.nome), ate: texto(x.ate) }] : []
    }),
  }
}

export function lerContestacao(corpo: unknown): Contestacao | null {
  const o = objeto(corpo)
  const id = texto(o?.id)
  if (!o || !id) return null
  const campeonato = lerRef(o.campeonato)
  return {
    id,
    campeonato: campeonato?.nome ?? '',
    campeonatoId: campeonato?.id ?? null,
    timeA: lerRef(o.timeA)?.nome ?? 'Time A',
    timeB: lerRef(o.timeB)?.nome ?? 'Time B',
    lancado: lerPlacar(o.lancado),
    versoes: lista(o.versoes).map(lerVersao).filter((x): x is Versao => x !== null)
      .sort((a, b) => (a.em ?? '').localeCompare(b.em ?? '')),
    respostaAte: texto(o.respostaAte),
    situacao: lerSituacao(o.situacao),
    decisao: lerDecisao(o.decisao),
    historico: lista(o.historico).flatMap((h) => {
      const x = objeto(h)
      const userId = texto(x?.userId)
      return x && userId
        ? [{ userId, nome: texto(x.nome), contestou: numero(x.contestou) ?? 0, respondeu: numero(x.respondeu) ?? 0, castigos: numero(x.castigos) ?? 0 }]
        : []
    }),
  }
}

/** "2 × 1" com os pênaltis quando houve: "1 × 1 (4–3 nos pênaltis)". */
export function placarEmTexto(p: Placar | null): string {
  if (!p) return '—'
  const base = `${p.placarA} × ${p.placarB}`
  return p.penaltisA !== null && p.penaltisB !== null ? `${base} (${p.penaltisA}–${p.penaltisB} nos pênaltis)` : base
}

export const tituloDoJogo = (c: { timeA: string; timeB: string }): string => `${c.timeA} × ${c.timeB}`

/** Horas (ou dias) que faltam até o prazo; "" quando já passou ou sem data. */
export function faltaPara(iso: string | null, agora: Date): string {
  if (!iso) return ''
  const ms = new Date(iso).getTime() - agora.getTime()
  if (!Number.isFinite(ms) || ms <= 0) return ''
  const horas = Math.ceil(ms / 3_600_000)
  return horas >= 48 ? `${Math.ceil(horas / 24)} d` : `${horas} h`
}

/** Validação de conveniência; a regra de verdade é do servidor (400 `porque`). */
export function erroDoPorque(porque: string): string | null {
  const p = porque.trim()
  if (!p) return 'Explique a decisão: os dois times leem.'
  return p.length > PORQUE_MAX ? `Use até ${PORQUE_MAX} caracteres.` : null
}

export function erroDoMotivo(motivo: string): string | null {
  const m = motivo.trim()
  if (!m) return 'Escreva o motivo.'
  return m.length > MOTIVO_MAX ? `Use até ${MOTIVO_MAX} caracteres.` : null
}

export type Castigo = {
  id: string
  pessoa: { userId: string; nome: string | null; arroba: string | null; fotoUrl: string | null }
  esporte: string
  motivo: 'FAIR_PLAY' | 'CONTESTACAO' | 'SUSPENSAO'
  ate: string | null
  vez: number
  origem: { tipo: string | null; id: string | null }
}

function lerCastigo(v: unknown): Castigo | null {
  const o = objeto(v)
  const id = texto(o?.id)
  const p = objeto(o?.pessoa)
  const userId = texto(p?.userId)
  if (!o || !id || !p || !userId) return null
  const origem = objeto(o.origem)
  return {
    id,
    pessoa: { userId, nome: texto(p.nome), arroba: texto(p.arroba), fotoUrl: url(p.fotoUrl) },
    esporte: texto(o.esporte) ?? '',
    motivo: o.motivo === 'CONTESTACAO' || o.motivo === 'SUSPENSAO' ? o.motivo : 'FAIR_PLAY',
    ate: texto(o.ate),
    vez: Math.min(3, Math.max(1, numero(o.vez) ?? 1)),
    origem: { tipo: texto(origem?.tipo), id: texto(origem?.id) },
  }
}

export function lerCastigos(corpo: unknown): { itens: Castigo[]; proximo: string | null } {
  const o = objeto(corpo)
  return { itens: lista(o?.itens).map(lerCastigo).filter((c): c is Castigo => c !== null), proximo: texto(o?.proximo) }
}

export const nomeDaPessoa = (p: Castigo['pessoa']): string => p.nome ?? (p.arroba ? `@${p.arroba}` : 'Conta sem nome')

/** De onde veio o castigo. A suspensão é decisão da equipe: não tem vez. */
export const origemDoCastigo = (c: Castigo): string =>
  c.motivo === 'SUSPENSAO' ? 'Suspensão da equipe' : `${c.motivo === 'CONTESTACAO' ? 'Contestação' : 'Fair play'} · ${c.vez}ª vez`

/** A escada de cada motivo (os degraus do castigo). A suspensão não tem escada. */
export function escadaDoCastigo(motivo: Castigo['motivo']): { titulo: string; nota: string }[] {
  if (motivo === 'SUSPENSAO') return []
  return motivo === 'CONTESTACAO'
    ? [
        { titulo: '1ª vez: 7 dias', nota: 'sem ranqueada' },
        { titulo: '2ª vez em 180 dias: 90 dias', nota: 'se defender outro placar errado' },
        { titulo: '3ª vez: 90 dias e a equipe avalia suspensão', nota: 'o caso entra em Contas suspeitas' },
      ]
    : [
        { titulo: '1ª vez: 7 dias', nota: 'sem ranqueada' },
        { titulo: '2ª vez em 180 dias: 30 dias', nota: 'se cair no fair play de novo' },
        { titulo: '3ª vez: 90 dias', nota: 'o caso entra em Contas suspeitas' },
      ]
}

export async function esporteDoCampeonato(consulta: Promise<unknown>) {
  try {
    return texto(objeto(objeto(await consulta)?.dados)?.esporte)
  } catch {
    // A fila continua disponível mesmo quando a consulta do esporte falha.
    return null
  }
}
