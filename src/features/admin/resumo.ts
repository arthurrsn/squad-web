import { cor, linkDoPainel, lista, numero, objeto, texto, type Objeto } from './ler.ts'

export type Contador = { quantos: number; ontem: number | null; quando: string | null; detalhe: string | null }

export type TipoDoItem = 'DENUNCIA' | 'CHAMADO' | 'RESULTADO' | 'CONTESTACAO' | 'RASCUNHO' | 'PRAZO' | 'NO_FEED'

export type Item = { tipo: TipoDoItem; titulo: string; texto: string | null; desde: string | null; link: string | null }

export type TimeDoJogo = { nome: string; cor: string | null } | null

export type Jogo = {
  jogoId: string
  quando: string | null
  fase: string | null
  quadra: string | null
  timeA: TimeDoJogo
  timeB: TimeDoJogo
  temResultado: boolean
}

export type Trava = { tipo: 'JOGO_SEM_HORA' | 'SORTEIO_LIBERADO'; texto: string; jogoId: string | null }

export type CampeonatoDoDia = { id: string; nome: string; jogos: Jogo[]; travas: Trava[]; premioPronto: boolean | null }

export type ProximoJogo = Jogo & { campeonatoId: string; campeonatoNome: string }

export type Resumo = {
  contadores: {
    denunciasAbertas: Contador
    chamadosEsperando: Contador
    campeonatosNoAr: Contador
    rascunhos: Contador
    postsNoAr: Contador
  }
  precisaDeVoce: { total: number; itens: Item[] }
  campeonatoDoDia: CampeonatoDoDia | null
  proximoJogo: ProximoJogo | null
}

const TIPOS: TipoDoItem[] = ['DENUNCIA', 'CHAMADO', 'RESULTADO', 'CONTESTACAO', 'RASCUNHO', 'PRAZO', 'NO_FEED']

function lerContador(v: unknown): Contador {
  const c = objeto(v)
  return {
    quantos: Math.max(0, numero(c?.quantos) ?? 0),
    ontem: numero(c?.ontem),
    quando: texto(c?.quando),
    detalhe: texto(c?.detalhe),
  }
}

function lerItem(v: unknown): Item | null {
  const i = objeto(v)
  const tipo = texto(i?.tipo) as TipoDoItem | null
  const titulo = texto(i?.titulo)
  if (!i || !tipo || !TIPOS.includes(tipo) || !titulo) return null
  return { tipo, titulo, texto: texto(i.texto), desde: texto(i.desde), link: linkDoPainel(i.link) }
}

function lerTime(v: unknown): TimeDoJogo {
  const t = objeto(v)
  const nome = texto(t?.nome)
  return nome ? { nome, cor: cor(t?.cor) } : null
}

function lerJogo(j: Objeto): Jogo | null {
  const jogoId = texto(j.jogoId)
  if (!jogoId) return null
  return {
    jogoId,
    quando: texto(j.quando),
    fase: texto(j.fase),
    quadra: texto(j.quadra),
    timeA: lerTime(j.timeA),
    timeB: lerTime(j.timeB),
    temResultado: j.temResultado === true,
  }
}

function lerTrava(v: unknown): Trava | null {
  const t = objeto(v)
  const tipo = texto(t?.tipo)
  const frase = texto(t?.texto)
  if (!frase || (tipo !== 'JOGO_SEM_HORA' && tipo !== 'SORTEIO_LIBERADO')) return null
  return { tipo, texto: frase, jogoId: texto(t?.jogoId) }
}

const sem = <T>(v: T | null): v is T => v !== null

function lerDoDia(v: unknown): CampeonatoDoDia | null {
  const c = objeto(v)
  const id = texto(c?.id)
  const nome = texto(c?.nome)
  if (!c || !id || !nome) return null
  return {
    id,
    nome,
    jogos: lista(c.jogos).map((j) => (objeto(j) ? lerJogo(objeto(j) as Objeto) : null)).filter(sem),
    travas: lista(c.travas).map(lerTrava).filter(sem),
    premioPronto: typeof c.premioPronto === 'boolean' ? c.premioPronto : null,
  }
}

function lerProximo(v: unknown): ProximoJogo | null {
  const j = objeto(v)
  const jogo = j && lerJogo(j)
  const campeonatoId = texto(j?.campeonatoId)
  if (!jogo || !campeonatoId) return null
  return { ...jogo, campeonatoId, campeonatoNome: texto(j?.campeonatoNome) ?? 'Campeonato' }
}

/** A resposta de GET /admin/resumo, sem confiar no formato. */
export function lerResumo(corpo: unknown): Resumo {
  const r = objeto(corpo)
  const c = objeto(r?.contadores)
  const p = objeto(r?.precisaDeVoce)
  const itens = lista(p?.itens).map(lerItem).filter(sem)
  return {
    contadores: {
      denunciasAbertas: lerContador(c?.denunciasAbertas),
      chamadosEsperando: lerContador(c?.chamadosEsperando),
      campeonatosNoAr: lerContador(c?.campeonatosNoAr),
      rascunhos: lerContador(c?.rascunhos),
      postsNoAr: lerContador(c?.postsNoAr),
    },
    precisaDeVoce: { total: Math.max(numero(p?.total) ?? 0, itens.length), itens },
    campeonatoDoDia: lerDoDia(r?.campeonatoDoDia),
    proximoJogo: lerProximo(r?.proximoJogo),
  }
}

/** "+2 DESDE ONTEM" / "−3 DESDE ONTEM"; nada sem a contagem de ontem ou sem mudança. */
export function tendencia(c: Contador): { texto: string; sobe: boolean } | null {
  if (c.ontem === null || c.quantos === c.ontem) return null
  const diferenca = c.quantos - c.ontem
  return { texto: `${diferenca > 0 ? '+' : '−'}${Math.abs(diferenca)} DESDE ONTEM`, sobe: diferenca > 0 }
}

/** O número do menu: some quando não há nada esperando. */
export const contagemDoMenu = (c: Contador | undefined): string | null => (c && c.quantos > 0 ? String(c.quantos) : null)

const ROTULOS: Record<TipoDoItem, { rotulo: string; cor: string }> = {
  DENUNCIA: { rotulo: 'DENÚNCIA', cor: 'vm' },
  CHAMADO: { rotulo: 'CHAMADO', cor: 'am' },
  RESULTADO: { rotulo: 'RESULTADO', cor: '' },
  CONTESTACAO: { rotulo: 'CONTESTAÇÃO', cor: 'az' },
  RASCUNHO: { rotulo: 'RASCUNHO', cor: '' },
  PRAZO: { rotulo: 'PRAZO', cor: 'am' },
  NO_FEED: { rotulo: 'NO FEED', cor: 'az' },
}

export const etiquetaDoItem = (tipo: TipoDoItem) => ROTULOS[tipo]

/** O Organizar do campeonato, já no jogo quando houver: é onde se lança resultado e se marca hora. */
export function linkDoOrganizar(campeonatoId: string, jogoId?: string | null): string {
  const base = `/admin/campeonatos/${encodeURIComponent(campeonatoId)}/organizar`
  return jogoId ? `${base}?jogo=${encodeURIComponent(jogoId)}` : base
}

/** O jogo já passou da hora e ainda não tem resultado. */
export function semResultado(jogo: Jogo, agora: Date): boolean {
  if (jogo.temResultado || !jogo.quando) return false
  const d = new Date(jogo.quando)
  return !Number.isNaN(d.getTime()) && d.getTime() < agora.getTime()
}

export function linhaDoJogo(jogo: Jogo): string {
  return [jogo.fase, jogo.quadra].filter(Boolean).join(' · ')
}
