import { cor, numero, objeto, texto, url } from './ler.ts'
import type { Atalho } from './posts.ts'

/** A aba Arte e cores (w04): o cartaz do campeonato, os modelos de fundo e a conta de contraste do nome. */

export type Posicao = 'CANTO' | 'GIGANTE' | 'NENHUMA'
export type TipoDeFundo = 'DEGRADE' | 'FOTO' | 'LISO'
export type TipoDeTextura = 'NENHUMA' | 'PONTOS' | 'LISTRAS' | 'GRAFITE' | 'ARQUIVO'

export type Arte = {
  arteChave: string | null
  arteUrl: string | null
  artePosicao: Posicao
  fundo: { tipo: TipoDeFundo; fotoChave: string | null; fotoUrl: string | null; escurecer: number }
  textura: { tipo: TipoDeTextura; arquivoChave: string | null; arquivoUrl: string | null }
  corPrincipal: string
  corFundo: string
  fita: string
  corFita: string
  selo: string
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
  corFundo: '#24160F',
  fita: '',
  corFita: '#FBBF24',
  selo: SELO,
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
    corFundo: cor(a?.corFundo)?.toUpperCase() ?? ARTE_PADRAO.corFundo,
    fita: texto(a?.fita) ?? '',
    corFita: cor(a?.corFita)?.toUpperCase() ?? ARTE_PADRAO.corFita,
    selo: SELO,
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
    corFundo: a.corFundo,
    fita: a.fita.trim() || null,
    corFita: a.corFita,
    selo: SELO,
  }
}

// ---------- contraste do nome (mesma conta de ArteDoCartaz.contrasteDoNome no servidor) ----------

const linear = (c: number) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const canais = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
const luminancia = (c: number[]) => 0.2126 * linear(c[0]) + 0.7152 * linear(c[1]) + 0.0722 * linear(c[2])

/**
 * O nome é branco. Cor lisa: a cor de fundo. Degradê: o pior entre o fundo e o meio do caminho até a principal. Foto:
 * conta a foto toda branca sob o escurecer, porque o servidor não vê o que a foto tem atrás do nome.
 */
export function contrasteDoNome(a: Pick<Arte, 'fundo' | 'corPrincipal' | 'corFundo'>): number {
  let fundo: number
  if (a.fundo.tipo === 'LISO') fundo = luminancia(canais(a.corFundo))
  else if (a.fundo.tipo === 'FOTO') fundo = linear(1 - a.fundo.escurecer / 100)
  else {
    const p = canais(a.corPrincipal)
    const f = canais(a.corFundo)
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

export type UsoDaArte = 'CAMPEONATO' | 'CAMPEONATO_FUNDO' | 'CAMPEONATO_TEXTURA' | 'MOMENTO_FOTO' | 'POST'

const REGRAS: Record<UsoDaArte, { teto: number; tipos: string[]; medida?: [number, number]; proporcao?: [number, number] }> = {
  CAMPEONATO: { teto: 2_000_000, tipos: ['image/png'] },
  CAMPEONATO_FUNDO: { teto: 1_000_000, tipos: ['image/jpeg', 'image/png'], medida: [1080, 900] },
  CAMPEONATO_TEXTURA: { teto: 200_000, tipos: ['image/png'] },
  MOMENTO_FOTO: { teto: 2_000_000, tipos: ['image/jpeg', 'image/png'] },
  POST: { teto: 2_000_000, tipos: ['image/jpeg', 'image/png'], proporcao: [4, 5] },
}

const tamanho = (n: number) => (n >= 1_000_000 ? `${n / 1_000_000} MB` : `${Math.round(n / 1000)} KB`)

/** A recusa antes de subir (o servidor confere de novo ao salvar). Nulo quando passa. */
export function problemaDaArte(uso: UsoDaArte, tipo: string, bytes: number, medida: [number, number] | null): string | null {
  const r = REGRAS[uso]
  if (!r.tipos.includes(tipo)) return r.tipos.length === 1 ? 'Use PNG.' : 'Use JPG ou PNG.'
  if (bytes > r.teto) return `A imagem pode ter até ${tamanho(r.teto)}.`
  if (r.medida && medida && (medida[0] !== r.medida[0] || medida[1] !== r.medida[1])) {
    return `A foto precisa ter ${r.medida[0]} × ${r.medida[1]} (essa tem ${medida[0]} × ${medida[1]}).`
  }
  if (r.proporcao && medida && Math.abs(medida[0] / medida[1] - r.proporcao[0] / r.proporcao[1]) > 0.01) {
    return 'A imagem precisa ser 4:5 (em pé), como o post no app.'
  }
  return null
}
