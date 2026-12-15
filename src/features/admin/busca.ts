import { lista, numero, objeto, texto, url } from './ler.ts'

export type SituacaoDaConta = 'ATIVA' | 'SUSPENSA' | 'BANIDA'

export type Pessoa = { userId: string; nome: string | null; arroba: string | null; fotoUrl: string | null; situacao: SituacaoDaConta }

export type CampeonatoAchado = { id: string; nome: string; esporte: string | null; situacao: string | null; local: string | null }

export type ChamadoAchado = { id: string; numero: number; texto: string | null; arroba: string | null }

export type Achados = { campeonatos: CampeonatoAchado[]; pessoas: Pessoa[]; chamados: ChamadoAchado[]; total: number }

/** A busca só vai ao servidor com 2 letras ou mais (o backend recusa menos). */
export const MINIMO_DA_BUSCA = 2

export const buscaValida = (termo: string) => termo.trim().length >= MINIMO_DA_BUSCA

const SITUACOES: SituacaoDaConta[] = ['ATIVA', 'SUSPENSA', 'BANIDA']

export function lerPessoa(v: unknown): Pessoa | null {
  const p = objeto(v)
  const userId = texto(p?.userId)
  if (!p || !userId) return null
  const situacao = texto(p.situacao) as SituacaoDaConta | null
  return {
    userId,
    nome: texto(p.nome),
    arroba: texto(p.arroba),
    fotoUrl: url(p.fotoUrl),
    situacao: situacao && SITUACOES.includes(situacao) ? situacao : 'ATIVA',
  }
}

/** A lista de GET /admin/contas?busca=. */
export function lerPessoas(corpo: unknown): Pessoa[] {
  return lista(corpo).map(lerPessoa).filter((p): p is Pessoa => p !== null)
}

const sem = <T>(v: T | null): v is T => v !== null

/** A resposta de GET /admin/busca?q=. */
export function lerAchados(corpo: unknown): Achados {
  const b = objeto(corpo)
  const campeonatos = lista(b?.campeonatos)
    .map((v) => {
      const c = objeto(v)
      const id = texto(c?.id)
      const nome = texto(c?.nome)
      return id && nome
        ? { id, nome, esporte: texto(c?.esporte), situacao: texto(c?.situacao), local: texto(c?.localNome) }
        : null
    })
    .filter(sem)
  const chamados = lista(b?.chamados)
    .map((v) => {
      const c = objeto(v)
      const id = texto(c?.id)
      const n = numero(c?.numero)
      return id && n !== null ? { id, numero: n, texto: texto(c?.texto), arroba: texto(c?.arroba) } : null
    })
    .filter(sem)
  const pessoas = lerPessoas(b?.pessoas)
  const achados = campeonatos.length + pessoas.length + chamados.length
  return { campeonatos, pessoas, chamados, total: Math.max(numero(b?.total) ?? 0, achados) }
}

const ROTULO_DA_SITUACAO: Record<SituacaoDaConta, { texto: string; classe: string }> = {
  ATIVA: { texto: 'ATIVA', classe: 'ok' },
  SUSPENSA: { texto: 'SUSPENSA', classe: 'sus' },
  BANIDA: { texto: 'BANIDA', classe: 'ban' },
}

export const etiquetaDaSituacao = (s: SituacaoDaConta) => ROTULO_DA_SITUACAO[s]

/** Banida vem sem nome e sem @: a limpeza apagou. */
export const nomeDaPessoa = (p: { nome: string | null }) => p.nome ?? 'Conta banida'

/** "Ver os N resultados" abre a tela do grupo que tem mais, já buscando o mesmo termo. */
export function telaDeTodos(achados: Achados, termo: string): string {
  const q = encodeURIComponent(termo.trim())
  const grupos: [number, string][] = [
    [achados.pessoas.length, `/admin/contas?busca=${q}`],
    [achados.campeonatos.length, `/admin/campeonatos?busca=${q}`],
    [achados.chamados.length, `/admin/atendimento?busca=${q}`],
  ]
  return grupos.reduce((maior, g) => (g[0] > maior[0] ? g : maior))[1]
}
