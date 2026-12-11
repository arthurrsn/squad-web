import { cor, numero, objeto, texto, url } from './ler.ts'
import type { Atalho } from './posts.ts'

/** A aba Arte e cores (w04): o cartaz do campeonato, os modelos de fundo e a conta de contraste do nome. */

export type Posicao = 'CANTO' | 'GIGANTE' | 'NENHUMA'
export type TipoDeFundo = 'DEGRADE' | 'FOTO' | 'LISO'
export type TipoDeTextura = 'NENHUMA' | 'PONTOS' | 'LISTRAS' | 'GRAFITE' | 'ARQUIVO'

/**
 * O ajuste fino de uma camada (o mesmo de AjusteDaCamada no servidor): dx e dy em % do cartaz, escala em % do tamanho
 * que o modelo dá à camada e opacidade em %. No app, a arte e o grafite andam dx/dy e crescem pela escala a partir do
 * centro; a textura é o ladrilho no tamanho natural × escala, deslocado dx/dy.
 */
export type Ajuste = { dx: number; dy: number; escala: number; opacidade: number }
export type Camada = 'arte' | 'textura' | 'grafite'
export const LIMITES = { desloca: 50, escalaMin: 25, escalaMax: 300, opacidadeMin: 5 }
export const AJUSTE_PADRAO: Record<Camada, Ajuste> = {
  arte: { dx: 0, dy: 0, escala: 100, opacidade: 100 },
  textura: { dx: 0, dy: 0, escala: 100, opacidade: 100 },
  grafite: { dx: 0, dy: 0, escala: 100, opacidade: 25 },
}

export type Arte = {
  arteChave: string | null
  arteUrl: string | null
  artePosicao: Posicao
  fundo: { tipo: TipoDeFundo; fotoChave: string | null; fotoUrl: string | null; escurecer: number }
  textura: { tipo: TipoDeTextura; arquivoChave: string | null; arquivoUrl: string | null }
  corPrincipal: string
  /** O "CAMPEONATO" e a etiqueta INSCRIÇÕES ABERTAS: separada do fundo, para continuar aparecendo com fundo liso. */
  corDestaque: string
  corFundo: string
  /** De 10 a 100: as cores do fundo misturadas com o preto do app. 100 é a cor como foi escolhida. */
  forcaDaCor: number
  fita: string
  corFita: string
  selo: string
  ajustes: Record<Camada, Ajuste>
}

export const SELO = 'SQUAD OFICIAL'
export const FITA_MAX = 24
export const CONTRASTE_MINIMO = 4.5

export const POSICOES: { posicao: Posicao; rotulo: string }[] = [
  { posicao: 'CANTO', rotulo: 'No canto' },
  { posicao: 'GIGANTE', rotulo: 'Gigante no fundo' },
  { posicao: 'NENHUMA', rotulo: 'Sem arte grande' },
]

export const FUNDOS: { tipo: TipoDeFundo; rotulo: string }[] = [
  { tipo: 'DEGRADE', rotulo: 'Degradê da cor' },
  { tipo: 'FOTO', rotulo: 'Foto' },
  { tipo: 'LISO', rotulo: 'Cor lisa' },
]

export const TEXTURAS: { tipo: Exclude<TipoDeTextura, 'ARQUIVO'>; rotulo: string }[] = [
  { tipo: 'NENHUMA', rotulo: 'Nenhuma' },
  { tipo: 'PONTOS', rotulo: 'Pontos' },
  { tipo: 'LISTRAS', rotulo: 'Listras' },
  { tipo: 'GRAFITE', rotulo: 'Grafite com o nome' },
]

export const CORES_PRINCIPAIS: Atalho[] = [
  { cor: '#FF6A1A', nome: 'Laranja' },
  { cor: '#EF4444', nome: 'Vermelho' },
  { cor: '#FBBF24', nome: 'Amarelo' },
  { cor: '#22C55E', nome: 'Verde' },
  { cor: '#38BDF8', nome: 'Azul' },
]
export const CORES_DE_FUNDO: Atalho[] = [
  { cor: '#24160F', nome: 'Café' },
  { cor: '#0E0F0C', nome: 'Grafite' },
  { cor: '#0B2F45', nome: 'Azul noite' },
  { cor: '#1E0F36', nome: 'Roxo noite' },
]
export const CORES_DA_FITA: Atalho[] = [
  { cor: '#FBBF24', nome: 'Amarelo' },
  { cor: '#F4F2EC', nome: 'Osso' },
  { cor: '#FF6A1A', nome: 'Laranja' },
]

/** Os quatro pontos de partida do fundo; dá para ajustar cada parte depois. */
export const MODELOS: { id: string; rotulo: string; aplica: Partial<Arte> & { fundoTipo: TipoDeFundo; texturaTipo: TipoDeTextura } }[] = [
  { id: 'degrade', rotulo: 'Degradê e pontos', aplica: { fundoTipo: 'DEGRADE', texturaTipo: 'PONTOS' } },
  { id: 'foto', rotulo: 'Foto do local', aplica: { fundoTipo: 'FOTO', texturaTipo: 'NENHUMA' } },
  { id: 'grafite', rotulo: 'Grafite', aplica: { fundoTipo: 'DEGRADE', texturaTipo: 'GRAFITE', artePosicao: 'GIGANTE' } },
  { id: 'liso', rotulo: 'Cor lisa e listras', aplica: { fundoTipo: 'LISO', texturaTipo: 'LISTRAS' } },
]

export function aplicarModelo(a: Arte, id: string): Arte {
  const m = MODELOS.find((x) => x.id === id)
  if (!m) return a
  const { fundoTipo, texturaTipo, artePosicao } = m.aplica
  return {
    ...a,
    artePosicao: artePosicao ?? a.artePosicao,
    fundo: { ...a.fundo, tipo: fundoTipo },
    textura: { ...a.textura, tipo: texturaTipo },
  }
}

/** O modelo que a combinação atual repete, para marcar o cartão; nulo quando foi ajustada. */
export function modeloAtual(a: Arte): string | null {
  return MODELOS.find((m) => m.aplica.fundoTipo === a.fundo.tipo && m.aplica.texturaTipo === a.textura.tipo)?.id ?? null
}

const umDe = <T extends string>(v: unknown, aceitos: T[], padrao: T): T => (aceitos.includes(v as T) ? (v as T) : padrao)

export const ARTE_PADRAO: Arte = {
  arteChave: null,
  arteUrl: null,
  artePosicao: 'CANTO',
  fundo: { tipo: 'DEGRADE', fotoChave: null, fotoUrl: null, escurecer: 60 },
  textura: { tipo: 'PONTOS', arquivoChave: null, arquivoUrl: null },
  corPrincipal: '#FF6A1A',
  corDestaque: '#FF6A1A',
  corFundo: '#24160F',
  forcaDaCor: 100,
  fita: '',
  corFita: '#FBBF24',
  selo: SELO,
  ajustes: AJUSTE_PADRAO,
}

const entre = (v: number, min: number, max: number) => Math.min(max, Math.max(min, Math.round(v)))

/** Prende o ajuste nos limites do servidor (o arrasto passa do cartaz, a resposta pode vir fora do formato). */
export function ajusteValido(a: Partial<Ajuste> | null | undefined, padrao: Ajuste): Ajuste {
  const n = (v: unknown, p: number) => (typeof v === 'number' && Number.isFinite(v) ? v : p)
  return {
    dx: entre(n(a?.dx, padrao.dx), -LIMITES.desloca, LIMITES.desloca),
    dy: entre(n(a?.dy, padrao.dy), -LIMITES.desloca, LIMITES.desloca),
    escala: entre(n(a?.escala, padrao.escala), LIMITES.escalaMin, LIMITES.escalaMax),
    opacidade: entre(n(a?.opacidade, padrao.opacidade), LIMITES.opacidadeMin, 100),
  }
}

export function lerArte(v: unknown): Arte {
  const a = objeto(v)
  const f = objeto(a?.fundo)
  const t = objeto(a?.textura)
  const escurecer = numero(f?.escurecer)
  return {
    arteChave: texto(a?.arteChave),
    arteUrl: url(a?.arteUrl),
    artePosicao: umDe(a?.artePosicao, ['CANTO', 'GIGANTE', 'NENHUMA'], ARTE_PADRAO.artePosicao),
    fundo: {
      tipo: umDe(f?.tipo, ['DEGRADE', 'FOTO', 'LISO'], ARTE_PADRAO.fundo.tipo),
      fotoChave: texto(f?.fotoChave),
      fotoUrl: url(f?.fotoUrl),
      escurecer: escurecer === null ? ARTE_PADRAO.fundo.escurecer : Math.min(90, Math.max(0, Math.round(escurecer))),
    },
    textura: {
      tipo: umDe(t?.tipo, ['NENHUMA', 'PONTOS', 'LISTRAS', 'GRAFITE', 'ARQUIVO'], ARTE_PADRAO.textura.tipo),
      arquivoChave: texto(t?.arquivoChave),
      arquivoUrl: url(t?.arquivoUrl),
    },
    corPrincipal: cor(a?.corPrincipal)?.toUpperCase() ?? ARTE_PADRAO.corPrincipal,
    corDestaque: (cor(a?.corDestaque) ?? cor(a?.corPrincipal))?.toUpperCase() ?? ARTE_PADRAO.corDestaque,
    corFundo: cor(a?.corFundo)?.toUpperCase() ?? ARTE_PADRAO.corFundo,
    forcaDaCor: entre(numero(a?.forcaDaCor) ?? ARTE_PADRAO.forcaDaCor, FORCA_MIN, 100),
    fita: texto(a?.fita) ?? '',
    corFita: cor(a?.corFita)?.toUpperCase() ?? ARTE_PADRAO.corFita,
    selo: SELO,
    ajustes: {
      arte: ajusteValido(objeto(objeto(a?.ajustes)?.arte), AJUSTE_PADRAO.arte),
      textura: ajusteValido(objeto(objeto(a?.ajustes)?.textura), AJUSTE_PADRAO.textura),
      grafite: ajusteValido(objeto(objeto(a?.ajustes)?.grafite), AJUSTE_PADRAO.grafite),
    },
  }
}

/** O corpo de PUT .../arte: só o que o tipo usa (a foto só com fundo de foto, o arquivo só com textura própria). */
export function corpoDaArte(a: Arte) {
  const foto = a.fundo.tipo === 'FOTO'
  const arquivo = a.textura.tipo === 'ARQUIVO'
  return {
    arteChave: a.arteChave,
    artePosicao: a.artePosicao,
    fundo: { tipo: a.fundo.tipo, fotoChave: foto ? a.fundo.fotoChave : null, escurecer: foto ? a.fundo.escurecer : null },
    textura: { tipo: a.textura.tipo, arquivoChave: arquivo ? a.textura.arquivoChave : null },
    corPrincipal: a.corPrincipal,
    corDestaque: a.corDestaque,
    corFundo: a.corFundo,
    forcaDaCor: a.forcaDaCor,
    fita: a.fita.trim() || null,
    corFita: a.corFita,
    selo: SELO,
    ajustes: a.ajustes,
  }
}

/** A força da cor vai de 10% a 100%, como no servidor. */
export const FORCA_MIN = 10

// O fundo das telas do app (CorPartida.fundo), com que a cor se mistura quando perde força.
const PRETO_DO_APP = [0x0e, 0x0f, 0x0c]

/** A cor misturada com o preto do app: 100 devolve a própria cor; 10, quase o preto. */
export function comForca(hex: string, forca: number): string {
  if (forca >= 100) return hex
  const f = forca / 100
  return `#${[1, 3, 5]
    .map((i, k) => Math.round(parseInt(hex.slice(i, i + 2), 16) * f + PRETO_DO_APP[k] * (1 - f)).toString(16).padStart(2, '0'))
    .join('')
    .toUpperCase()}`
}

// ---------- contraste do nome (mesma conta de ArteDoCartaz.contrasteDoNome no servidor) ----------

const linear = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const canais = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
const luminancia = (c: number[]) => 0.2126 * linear(c[0]) + 0.7152 * linear(c[1]) + 0.0722 * linear(c[2])

/**
 * O nome é branco. Cor lisa: a cor de fundo. Degradê: o pior entre o fundo e o meio do caminho até a principal. Foto:
 * conta a foto toda branca sob o escurecer, porque o servidor não vê o que a foto tem atrás do nome.
 */
export function contrasteDoNome(a: Pick<Arte, 'fundo' | 'corPrincipal' | 'corFundo'> & { forcaDaCor?: number }): number {
  const forca = a.forcaDaCor ?? 100
  let fundo: number
  if (a.fundo.tipo === 'LISO') fundo = luminancia(canais(comForca(a.corFundo, forca)))
  else if (a.fundo.tipo === 'FOTO') fundo = linear(1 - a.fundo.escurecer / 100)
  else {
    const p = canais(comForca(a.corPrincipal, forca))
    const f = canais(comForca(a.corFundo, forca))
    fundo = Math.max(luminancia(f), luminancia(f.map((x, i) => (x + p[i]) / 2)))
  }
  return 1.05 / (fundo + 0.05)
}

/** "11,2:1", com a vírgula do Brasil e uma casa, como o servidor responde. */
export const textoDoContraste = (n: number) => `${(Math.floor(n * 10) / 10).toFixed(1).replace('.', ',')}:1`

/** O que trava o Salvar antes de mandar: contraste baixo, foto sem arquivo, textura própria sem arquivo, fita longa. */
export function travaDaArte(a: Arte): string | null {
  if (a.fundo.tipo === 'FOTO' && !a.fundo.fotoChave) return 'Suba a foto do fundo ou escolha outro fundo.'
  if (a.textura.tipo === 'ARQUIVO' && !a.textura.arquivoChave) return 'Suba a textura ou escolha outra.'
  if ([...a.fita.trim()].length > FITA_MAX) return `A fita tem até ${FITA_MAX} letras.`
  const c = contrasteDoNome(a)
  if (c < CONTRASTE_MINIMO) return `Nome ilegível sobre o fundo: contraste ${textoDoContraste(c)}, precisa de 4,5:1.`
  return null
}

// ---------- arquivos (os tetos de ArteDoPainel.Uso no servidor) ----------

export type UsoDaArte = 'CAMPEONATO' | 'CAMPEONATO_FUNDO' | 'CAMPEONATO_TEXTURA' | 'CAMPEONATO_VITRINE' | 'MOMENTO_FOTO' | 'POST'

// recorte: o painel corta a foto nessa medida antes de subir (centro, cobrindo tudo); a foto escolhida só precisa ter pelo menos isso.
const REGRAS: Record<UsoDaArte, { teto: number; tipos: string[]; recorte?: [number, number]; proporcao?: [number, number] }> = {
  CAMPEONATO: { teto: 4_000_000, tipos: ['image/png'] },
  CAMPEONATO_FUNDO: { teto: 4_000_000, tipos: ['image/jpeg', 'image/png'], recorte: [1080, 900] },
  CAMPEONATO_TEXTURA: { teto: 4_000_000, tipos: ['image/png'] },
  CAMPEONATO_VITRINE: { teto: 4_000_000, tipos: ['image/png'] },
  MOMENTO_FOTO: { teto: 4_000_000, tipos: ['image/jpeg', 'image/png'] },
  POST: { teto: 4_000_000, tipos: ['image/jpeg', 'image/png'], proporcao: [4, 5] },
}

const tamanho = (n: number) => (n >= 1_000_000 ? `${n / 1_000_000} MB` : `${Math.round(n / 1000)} KB`)

/** A recusa antes de subir (o servidor confere de novo ao salvar). Nulo quando passa. */
export function problemaDaArte(uso: UsoDaArte, tipo: string, bytes: number, medida: [number, number] | null): string | null {
  const r = REGRAS[uso]
  if (!r.tipos.includes(tipo)) return r.tipos.length === 1 ? 'Use PNG.' : 'Use JPG ou PNG.'
  if (bytes > r.teto) return `A imagem pode ter até ${tamanho(r.teto)}.`
  if (r.recorte && medida && (medida[0] < r.recorte[0] || medida[1] < r.recorte[1])) {
    return `A foto precisa ter pelo menos ${r.recorte[0]} × ${r.recorte[1]} (essa tem ${medida[0]} × ${medida[1]}).`
  }
  if (r.proporcao && medida && Math.abs(medida[0] / medida[1] - r.proporcao[0] / r.proporcao[1]) > 0.01) {
    return 'A imagem precisa ser 4:5 (em pé), como o post no app.'
  }
  return null
}

/** A medida em que o painel corta a foto antes de subir, ou nulo quando sobe como veio. */
export const recorteDoUso = (uso: UsoDaArte): [number, number] | null => REGRAS[uso].recorte ?? null

/** O pedaço central da foto (largura × altura) que cobre o alvo sem distorcer: o que sobra nas bordas sai. */
export function recorteCentral(largura: number, altura: number, alvo: [number, number]): { x: number; y: number; l: number; a: number } {
  const escala = Math.max(alvo[0] / largura, alvo[1] / altura)
  const l = alvo[0] / escala
  const a = alvo[1] / escala
  return { x: (largura - l) / 2, y: (altura - a) / 2, l, a }
}
