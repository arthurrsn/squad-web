import { cor, lista, numero, objeto, texto, url } from './ler.ts'
import { diaDoCampo, diaEMes, diasAte } from './tempo.ts'

/** Posts da Squad (w08): o que a lista e o formulário do painel leem e mandam para /admin/posts-da-squad. */

export type SituacaoDoPost = 'RASCUNHO' | 'AGENDADO' | 'NO_AR' | 'TERMINADO'
export type Tela = 'EXPLORAR' | 'CRIAR_PARTIDA' | 'RANKING' | 'AJUDA' | 'PERFIL'
export type TipoDeDestino = 'PARTIDA' | 'CAMPEONATO' | 'TELA'
export type Destino = { tipo: 'PARTIDA' | 'CAMPEONATO'; id: string } | { tipo: 'TELA'; tela: Tela }
/** Degradê linear: de 2 a 5 cores e o ângulo em graus, como no CSS (0 para cima, 90 para a direita). */
export type Degrade = { angulo: number; cores: string[] }
export type Botao = { texto: string; cor: string | null; degrade: Degrade | null; destino: Destino }
export type Esporte = 'FUTEBOL' | 'VOLEI' | 'FUTEVOLEI' | 'BEACH_TENNIS'
export type TipoDePublico = 'TODOS' | 'ESPORTE' | 'CIDADE' | 'NOVAS_CONTAS'
export type QuemVe = {
  tipo: TipoDePublico
  esporte: Esporte | null
  cidade: string | null
  latitude: number | null
  longitude: number | null
}

export type PostNaLista = {
  id: string
  titulo: string
  arteUrl: string | null
  texto: string | null
  corDaBorda: string | null
  degradeDaBorda: Degrade | null
  botao: Botao | null
  quemVe: QuemVe
  inicio: string | null
  fim: string | null
  situacao: SituacaoDoPost
  vistos: number
  toques: number
  origem: 'EQUIPE' | 'CAMPEONATO'
}

export type Contagem = Record<SituacaoDoPost, number>
/** {@code aproximado}: os terminados passaram de 10 mil e o backend parou de contar ("mais de"). */
export type PaginaDePosts = {
  itens: PostNaLista[]
  total: number
  pagina: number
  tamanho: number
  porSituacao: Contagem
  aproximado: boolean
}

export const SITUACOES: SituacaoDoPost[] = ['NO_AR', 'AGENDADO', 'RASCUNHO', 'TERMINADO']

/** As abas, na ordem do desenho; nulo é "Todos". */
export const ABAS: { situacao: SituacaoDoPost | null; rotulo: string }[] = [
  { situacao: 'NO_AR', rotulo: 'No ar' },
  { situacao: 'AGENDADO', rotulo: 'Agendados' },
  { situacao: 'RASCUNHO', rotulo: 'Rascunhos' },
  { situacao: 'TERMINADO', rotulo: 'Terminados' },
  { situacao: null, rotulo: 'Todos' },
]

export const TELAS: { tela: Tela; rotulo: string }[] = [
  { tela: 'EXPLORAR', rotulo: 'Explorar' },
  { tela: 'CRIAR_PARTIDA', rotulo: 'Criar partida' },
  { tela: 'RANKING', rotulo: 'Ranking' },
  { tela: 'AJUDA', rotulo: 'Ajuda' },
  { tela: 'PERFIL', rotulo: 'Perfil' },
]

export const ESPORTES: { esporte: Esporte; rotulo: string }[] = [
  { esporte: 'FUTEBOL', rotulo: 'Futebol' },
  { esporte: 'VOLEI', rotulo: 'Vôlei' },
  { esporte: 'FUTEVOLEI', rotulo: 'Futevôlei' },
  { esporte: 'BEACH_TENNIS', rotulo: 'Beach tennis' },
]

export const PUBLICOS: { tipo: TipoDePublico; rotulo: string }[] = [
  { tipo: 'TODOS', rotulo: 'Todo mundo' },
  { tipo: 'ESPORTE', rotulo: 'Um esporte' },
  { tipo: 'CIDADE', rotulo: 'Uma cidade' },
  { tipo: 'NOVAS_CONTAS', rotulo: 'Quem acabou de criar conta' },
]

/** As cores da marca são só atalhos; qualquer #RRGGBB vale. Sem escolha, o app usa o roxo (borda) e o verde (botão). */
export const ROXO = '#A855F7'
export const VERDE = '#22C55E'
const AMARELO = '#FBBF24'
const LARANJA = '#FF6A1A'
const AZUL = '#38BDF8'
const OSSO = '#F4F2EC'

export type Atalho = { cor: string; nome: string }
export const CORES_DA_BORDA: Atalho[] = [
  { cor: ROXO, nome: 'Roxo' },
  { cor: VERDE, nome: 'Verde' },
  { cor: AMARELO, nome: 'Amarelo' },
  { cor: LARANJA, nome: 'Laranja' },
  { cor: AZUL, nome: 'Azul' },
  { cor: OSSO, nome: 'Osso' },
]
export const CORES_DO_BOTAO: Atalho[] = [
  { cor: VERDE, nome: 'Verde' },
  { cor: AMARELO, nome: 'Amarelo' },
  { cor: ROXO, nome: 'Roxo' },
  { cor: LARANJA, nome: 'Laranja' },
  { cor: OSSO, nome: 'Osso' },
]

export const LIMITES = { titulo: 60, texto: 300, botao: 24 }

/** A arte do post: JPG ou PNG até 4 MB (a regra do uso POST no backend, que confere de novo). */
export const TIPOS_DA_ARTE = ['image/png', 'image/jpeg']
export const ARTE_MAX = 4_000_000

export function erroDaArte(arquivo: { type: string; size: number }): string | null {
  if (!TIPOS_DA_ARTE.includes(arquivo.type)) return 'Use uma imagem JPG ou PNG.'
  if (arquivo.size > ARTE_MAX) return 'A imagem passa de 4 MB. Diminua e tente de novo.'
  return null
}

// ---------- leitura da API ----------

const um = <T extends string>(v: unknown, validos: readonly T[]): T | null => {
  const t = texto(v)
  return t && (validos as readonly string[]).includes(t) ? (t as T) : null
}

const NOMES_DAS_TELAS = TELAS.map((t) => t.tela)
const NOMES_DOS_ESPORTES = ESPORTES.map((e) => e.esporte)
const TIPOS_DE_PUBLICO = PUBLICOS.map((p) => p.tipo)

function lerDestino(v: unknown): Destino | null {
  const d = objeto(v)
  const tipo = um(d?.tipo, ['PARTIDA', 'CAMPEONATO', 'TELA'] as const)
  if (tipo === 'TELA') {
    const tela = um(d?.tela, NOMES_DAS_TELAS)
    return tela ? { tipo, tela } : null
  }
  const id = texto(d?.id)
  return tipo && id ? { tipo, id } : null
}

function lerBotao(v: unknown): Botao | null {
  const b = objeto(v)
  const t = texto(b?.texto)
  const destino = lerDestino(b?.destino)
  return b && t && destino ? { texto: t, cor: cor(b.cor), degrade: lerDegrade(b.degrade), destino } : null
}

export const DEGRADE_MAX = 5

export function lerDegrade(v: unknown): Degrade | null {
  const d = objeto(v)
  const angulo = numero(d?.angulo)
  const cores = lista(d?.cores).map(cor).filter((c): c is string => c !== null)
  if (angulo === null || angulo < 0 || angulo > 359 || cores.length < 2 || cores.length > DEGRADE_MAX) return null
  return { angulo: Math.round(angulo), cores }
}

function lerQuemVe(v: unknown): QuemVe {
  const q = objeto(v)
  return {
    tipo: um(q?.tipo, TIPOS_DE_PUBLICO) ?? 'TODOS',
    esporte: um(q?.esporte, NOMES_DOS_ESPORTES),
    cidade: texto(q?.cidade),
    latitude: numero(q?.latitude),
    longitude: numero(q?.longitude),
  }
}

export function lerPost(v: unknown): PostNaLista | null {
  const p = objeto(v)
  const id = texto(p?.id)
  const titulo = texto(p?.titulo)
  const situacao = um(p?.situacao, SITUACOES)
  if (!p || !id || !titulo || !situacao) return null
  return {
    id,
    titulo,
    arteUrl: url(p.arteUrl),
    texto: texto(p.texto),
    corDaBorda: cor(p.corDaBorda),
    degradeDaBorda: lerDegrade(p.degradeDaBorda),
    botao: lerBotao(p.botao),
    quemVe: lerQuemVe(p.quemVe),
    inicio: texto(p.inicio),
    fim: texto(p.fim),
    situacao,
    vistos: numero(p.vistos) ?? 0,
    toques: numero(p.toques) ?? 0,
    origem: p.origem === 'CAMPEONATO' ? 'CAMPEONATO' : 'EQUIPE',
  }
}

export function lerPagina(corpo: unknown): PaginaDePosts {
  const c = objeto(corpo)
  const itens = lista(c?.itens).map(lerPost).filter((p): p is PostNaLista => p !== null)
  const por = objeto(c?.porSituacao)
  const porSituacao = Object.fromEntries(SITUACOES.map((s) => [s, numero(por?.[s]) ?? 0])) as Contagem
  return {
    itens,
    total: Math.max(numero(c?.total) ?? 0, itens.length),
    pagina: numero(c?.pagina) ?? 1,
    tamanho: numero(c?.tamanho) ?? itens.length,
    porSituacao,
    aproximado: c?.aproximado === true,
  }
}

/** A contagem da aba; "Todos" é a soma. */
export const contagemDaAba = (por: Contagem, situacao: SituacaoDoPost | null) =>
  situacao ? por[situacao] : SITUACOES.reduce((soma, s) => soma + por[s], 0)

/** O número da aba; Terminados e Todos ganham "+" quando o backend parou de contar os terminados. */
export function rotuloDaContagem(p: Pick<PaginaDePosts, 'porSituacao' | 'aproximado'>, situacao: SituacaoDoPost | null) {
  const n = milhar.format(contagemDaAba(p.porSituacao, situacao))
  return p.aproximado && (situacao === null || situacao === 'TERMINADO') ? `${n}+` : n
}

/**
 * A lista não devolve a chave da arte, só a URL pública (endereço do armazenamento + "/" + chave). Para editar sem
 * trocar a imagem, a chave sai do fim da URL; o backend confere de novo que ela é uma arte de post enviada.
 */
export function chaveDaArte(arteUrl: string | null): string | null {
  const achado = arteUrl ? /(?:^|\/)(artes\/post\/[0-9a-fA-F-]+\.(?:png|jpg))$/.exec(arteUrl) : null
  return achado ? achado[1] : null
}

// ---------- a linha da lista ----------

const milhar = new Intl.NumberFormat('pt-BR')

export function nomeDoEsporte(e: Esporte | null): string {
  return ESPORTES.find((x) => x.esporte === e)?.rotulo ?? 'Um esporte'
}

export function publicoDoPost(q: QuemVe): string {
  switch (q.tipo) {
    case 'ESPORTE':
      return nomeDoEsporte(q.esporte)
    case 'CIDADE':
      return q.cidade ?? 'Uma cidade'
    case 'NOVAS_CONTAS':
      return 'Quem acabou de criar conta'
    default:
      return 'Todo mundo'
  }
}

/** "1 a 8 dez", "1 out a 14 dez", "sempre" (sem fim e já no ar), "a partir de 15 dez", "—" sem início. */
export function periodoDoPost(inicio: string | null, fim: string | null, agora: Date): string {
  const de = diaEMes(inicio)
  if (!de) return '—'
  if (!fim) return new Date(inicio as string).getTime() <= agora.getTime() ? 'sempre' : `a partir de ${de}`
  const ate = diaEMes(fim)
  if (!ate) return de
  const mesmoMes = diaDoCampo(inicio).slice(0, 7) === diaDoCampo(fim).slice(0, 7)
  return mesmoMes ? `${de.split(' ')[0]} a ${ate}` : `${de} a ${ate}`
}

export function etiquetaDoPost(p: Pick<PostNaLista, 'situacao' | 'fim'>, agora: Date): { texto: string; classe: string } {
  switch (p.situacao) {
    case 'NO_AR': {
      if (!p.fim) return { texto: 'NO AR · FIXO', classe: 'vd' }
      const dias = diasAte(p.fim, agora)
      if (dias === 0) return { texto: 'TERMINA HOJE', classe: 'am' }
      if (dias === 1) return { texto: 'TERMINA AMANHÃ', classe: 'am' }
      return { texto: 'NO AR', classe: 'vd' }
    }
    case 'AGENDADO':
      return { texto: 'AGENDADO', classe: 'az' }
    case 'RASCUNHO':
      return { texto: 'RASCUNHO', classe: '' }
    default:
      return { texto: 'TERMINADO', classe: '' }
  }
}

const jaSaiu = (s: SituacaoDoPost) => s === 'NO_AR' || s === 'TERMINADO'

/** Visto e toques só contam depois de entrar no ar; post sem botão não tem toque. */
export function numerosDoPost(p: PostNaLista): { vistos: string; toques: string } {
  return {
    vistos: jaSaiu(p.situacao) ? milhar.format(p.vistos) : '—',
    toques: jaSaiu(p.situacao) && p.botao ? milhar.format(p.toques) : '—',
  }
}

// ---------- paginação ----------

/** Página menor em tela menor, nos mesmos cortes do CSS do painel: 10 no desktop, 8 no tablet, 5 no celular. */
export function tamanhoDaPagina(largura: number): number {
  if (largura <= 760) return 5
  if (largura <= 1100) return 8
  return 10
}

/** Ao mudar o tamanho, a página que mantém o primeiro post que estava na tela. */
export const paginaNoNovoTamanho = (pagina: number, antigo: number, novo: number) =>
  Math.floor(((pagina - 1) * antigo) / novo) + 1

export const totalDePaginas = (total: number, tamanho: number) => Math.max(1, Math.ceil(total / tamanho))

/** "1 2 3 … 10": a primeira, a última e as vizinhas da atual. */
export function paginasVisiveis(atual: number, total: number): (number | '…')[] {
  const quais = new Set([1, total, atual - 1, atual, atual + 1])
  if (atual <= 2) quais.add(3)
  if (atual >= total - 1) quais.add(total - 2)
  const ordem = [...quais].filter((n) => n >= 1 && n <= total).sort((a, b) => a - b)
  const saida: (number | '…')[] = []
  ordem.forEach((n, i) => {
    if (i > 0 && n - ordem[i - 1] > 1) saida.push('…')
    saida.push(n)
  })
  return saida
}

/** "1–10 de 100". */
export function faixaDaPagina(pagina: number, tamanho: number, total: number, aproximado = false): string {
  if (total === 0) return '0 de 0'
  const de = (pagina - 1) * tamanho + 1
  return `${de}–${Math.min(total, pagina * tamanho)} de ${aproximado ? 'mais de ' : ''}${milhar.format(total)}`
}

// ---------- cor ----------

const luminancia = (hex: string) => {
  const canal = (i: number) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * canal(1) + 0.7152 * canal(3) + 0.0722 * canal(5)
}

const ESCURO = '#0E0F0C'
const CLARO = '#FFFFFF'

/** O texto do botão fica escuro ou claro sozinho: o que der mais contraste com a cor escolhida. */
export function textoSobre(fundo: string): string {
  const l = luminancia(fundo)
  const comClaro = 1.05 / (l + 0.05)
  const comEscuro = (l + 0.05) / (luminancia(ESCURO) + 0.05)
  return comEscuro >= comClaro ? ESCURO : CLARO
}

/** O CSS do degradê ou da cor lisa. */
export const fundoDe = (lisa: string, d: Degrade | null) =>
  d ? `linear-gradient(${d.angulo}deg, ${d.cores.join(', ')})` : lisa

/**
 * O brilho em volta do card. Com degradê, cada cor brilha do lado dela na direção escolhida: é a "atmosfera" do post.
 * A mesma conta do app (CorPostDaSquad.brilho).
 */
export function brilhoDaBorda(lisa: string, d: Degrade | null): string {
  if (!d) return `0 14px 40px -18px ${lisa}`
  const rad = (d.angulo * Math.PI) / 180
  const [x, y] = [Math.sin(rad), -Math.cos(rad)]
  return d.cores
    .map((c, i) => {
      const k = (i / (d.cores.length - 1) - 0.5) * 2 * 20
      return `${Math.round(x * k)}px ${Math.round(y * k + 8)}px 40px -14px ${c}CC`
    })
    .join(', ')
}

/**
 * O texto sobre o degradê: o que tiver o melhor contraste na pior cor do degradê, para ler em qualquer ponto do botão.
 */
export function textoSobreDegrade(cores: string[]): string {
  const pior = (texto: string) => Math.min(...cores.map((c) => contraste(c, texto)))
  return pior(ESCURO) >= pior(CLARO) ? ESCURO : CLARO
}

function contraste(a: string, b: string): number {
  const [x, y] = [luminancia(a), luminancia(b)].sort((m, n) => n - m)
  return (x + 0.05) / (y + 0.05)
}

/** O que a pessoa digita no campo hex: "#ff6a1a", "FF6A1A". Nulo se não for uma cor. */
export function lerHex(digitado: string): string | null {
  const t = digitado.trim().replace(/^#?/, '#')
  return /^#[0-9a-fA-F]{6}$/.test(t) ? t.toUpperCase() : null
}

// ---------- destino: partidas ----------

export type Escolha = { id: string; nome: string; detalhe: string }

/** As partidas abertas de GET /partidas, para escolher o destino do botão. */
export function lerPartidas(corpo: unknown): Escolha[] {
  return lista(corpo)
    .map((v) => {
      const p = objeto(v)
      const id = texto(p?.id)
      const nome = texto(p?.nome) ?? texto(p?.localNome)
      if (!id || !nome) return null
      const esporte = um(p?.esporte, NOMES_DOS_ESPORTES)
      const detalhe = [esporte ? nomeDoEsporte(esporte) : null, diaEMes(texto(p?.inicio)) || null, texto(p?.localNome)]
      return { id, nome, detalhe: detalhe.filter(Boolean).join(' · ') }
    })
    .filter((p): p is Escolha => p !== null)
}

const semAcento = (t: string) => t.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()

/** A busca de partidas é no navegador: até 8, pelo nome, local ou esporte. */
export function filtrarPartidas(partidas: Escolha[], termo: string): Escolha[] {
  const q = semAcento(termo.trim())
  return partidas.filter((p) => !q || semAcento(`${p.nome} ${p.detalhe}`).includes(q)).slice(0, 8)
}
