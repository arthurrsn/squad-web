import {
  datasDaLinha,
  ESPORTES,
  juntar,
  SITUACOES,
  textoDaFalta,
  type Esporte,
  type Falta,
  type SituacaoDoCampeonato,
} from './campeonatos.ts'
import { lerArte, type Arte } from './arteDoCartaz.ts'
import { lerDias, lerMarcacao, oQueVale, SEM_LUGAR, type Dia, type LugarDoDia, type Marcacao } from './diasDoCampeonato.ts'
import { lerMomentos, type Momento } from './momentos.ts'
import { lista, numero, objeto, texto, url } from './ler.ts'
import { lerHex } from './posts.ts'

/** A ficha de GET /admin/campeonatos/{id} e o formulário da aba Dados (w03). */

export type Formato = 'GRUPOS_E_MATA_MATA' | 'MATA_MATA' | 'PONTOS_CORRIDOS'
export type Inscricao = 'APROVACAO' | 'DIRETA'
export type Colocacao = 'CAMPEAO' | 'VICE' | 'TERCEIRO' | 'PARTICIPANTE'
export type Quando = 'NA_FINAL' | 'DEPOIS_DE_REVISAR'

export const FORMATOS: { formato: Formato; rotulo: string }[] = [
  { formato: 'GRUPOS_E_MATA_MATA', rotulo: 'Grupos + mata-mata' },
  { formato: 'MATA_MATA', rotulo: 'Só mata-mata' },
  { formato: 'PONTOS_CORRIDOS', rotulo: 'Pontos corridos' },
]

export type Dados = {
  nome: string
  subtitulo: string | null
  edicao: string | null
  esporte: Esporte
  localNome: string | null
  endereco: string | null
  latitude: number | null
  longitude: number | null
  quadraId: string | null
  inscricoesAte: string | null
  comecaEm: string | null
  terminaEm: string | null
  formato: Formato
  maxTimes: number
  grupos: { tamanho: number; passam: number } | null
  elencoMin: number | null
  elencoMax: number | null
  inscricao: Inscricao
  regulamento: string | null
  sorteadoEm: string | null
  raioKm: number
  marcacao: Marcacao
  /** Só em VARIOS_DIAS. */
  dias: Dia[]
}

export type PremioDaColocacao = {
  colocacao: Colocacao
  kitId: string
  kitNome: string
  miniaturaUrl: string | null
  pecas: string[]
  quantosGanham: number
}

export type ArteDoCard = 'CAMPEONATO' | 'TROFEU' | 'ARQUIVO'
export type FundoDoCard = 'DEGRADE' | 'LISO' | 'FOTO'

/** O card do título do campeão na vitrine do perfil. Cores nulas: as do cartaz (aba Arte e cores). */
export type CardDaVitrine = {
  arte: ArteDoCard
  arteChave: string | null
  arteUrl: string | null
  cor: string | null
  corFundo: string | null
  fundo: FundoDoCard
}

export type Premio = {
  titulo: string
  vitrine: CardDaVitrine
  quando: Quando
  liberadoEm: string | null
  finalLancada: boolean
  premios: PremioDaColocacao[]
  quantosGanham: number
}

export type Ficha = {
  id: string
  situacao: SituacaoDoCampeonato
  dados: Dados
  arte: Arte
  premio: Premio
  momentos: Momento[]
  pendentes: number
}

const COLOCACOES: Colocacao[] = ['CAMPEAO', 'VICE', 'TERCEIRO', 'PARTICIPANTE']
const umDe = <T extends string>(v: unknown, aceitos: readonly T[], padrao: T): T =>
  aceitos.includes(v as T) ? (v as T) : padrao
const inteiroOuNulo = (v: unknown) => {
  const n = numero(v)
  return n === null ? null : Math.trunc(n)
}

function lerDados(v: unknown): Dados {
  const d = objeto(v)
  const dias = lerDias(d?.dias)
  const marcacao = lerMarcacao(d?.marcacao)
  const g = objeto(d?.grupos)
  const tamanho = inteiroOuNulo(g?.tamanho)
  const passam = inteiroOuNulo(g?.passam)
  return {
    nome: texto(d?.nome) ?? '',
    subtitulo: texto(d?.subtitulo),
    edicao: texto(d?.edicao),
    esporte: umDe(d?.esporte, ESPORTES.map((e) => e.esporte), 'FUTEBOL'),
    localNome: texto(d?.localNome),
    endereco: texto(d?.endereco),
    latitude: numero(d?.latitude),
    longitude: numero(d?.longitude),
    quadraId: texto(d?.quadraId),
    inscricoesAte: texto(d?.inscricoesAte),
    comecaEm: texto(d?.comecaEm),
    terminaEm: texto(d?.terminaEm),
    formato: umDe(d?.formato, FORMATOS.map((f) => f.formato), 'GRUPOS_E_MATA_MATA'),
    maxTimes: inteiroOuNulo(d?.maxTimes) ?? 8,
    grupos: tamanho !== null && passam !== null ? { tamanho, passam } : null,
    elencoMin: inteiroOuNulo(d?.elencoMin),
    elencoMax: inteiroOuNulo(d?.elencoMax),
    inscricao: umDe(d?.inscricao, ['APROVACAO', 'DIRETA'] as const, 'APROVACAO'),
    regulamento: texto(d?.regulamento),
    sorteadoEm: texto(d?.sorteadoEm),
    raioKm: numero(d?.raioKm) ?? 15,
    // Vários dias sem os dias não tem como abrir no formulário.
    marcacao: marcacao === 'VARIOS_DIAS' && dias.length < 2 ? 'UM_DIA' : marcacao,
    dias,
  }
}

function lerCard(v: unknown): CardDaVitrine {
  const c = objeto(v)
  const arteChave = texto(c?.arteChave)
  const arte = umDe(c?.arte, ['CAMPEONATO', 'TROFEU', 'ARQUIVO'] as const, 'CAMPEONATO')
  return {
    arte: arte === 'ARQUIVO' && !arteChave ? 'CAMPEONATO' : arte,
    arteChave,
    arteUrl: url(c?.arteUrl),
    cor: typeof c?.cor === 'string' ? lerHex(c.cor) : null,
    corFundo: typeof c?.corFundo === 'string' ? lerHex(c.corFundo) : null,
    fundo: umDe(c?.fundo, ['DEGRADE', 'LISO', 'FOTO'] as const, 'DEGRADE'),
  }
}

function lerPremio(v: unknown): Premio {
  const p = objeto(v)
  return {
    titulo: texto(p?.titulo) ?? '',
    vitrine: lerCard(p?.vitrine),
    quando: umDe(p?.quando, ['NA_FINAL', 'DEPOIS_DE_REVISAR'] as const, 'NA_FINAL'),
    liberadoEm: texto(p?.liberadoEm),
    finalLancada: p?.finalLancada === true,
    quantosGanham: Math.max(0, inteiroOuNulo(p?.quantosGanham) ?? 0),
    premios: lista(p?.premios).flatMap((x): PremioDaColocacao[] => {
      const o = objeto(x)
      const kitId = texto(o?.kitId)
      if (!o || !kitId || !COLOCACOES.includes(o.colocacao as Colocacao)) return []
      return [{
        colocacao: o.colocacao as Colocacao,
        kitId,
        kitNome: texto(o.kitNome) ?? 'Kit',
        miniaturaUrl: url(o.miniaturaUrl),
        pecas: lista(o.pecas).filter((s): s is string => typeof s === 'string'),
        quantosGanham: Math.max(0, inteiroOuNulo(o.quantosGanham) ?? 0),
      }]
    }),
  }
}

export function lerFicha(corpo: unknown): Ficha | null {
  const o = objeto(corpo)
  const id = texto(o?.id)
  if (!o || !id || !SITUACOES.includes(o.situacao as SituacaoDoCampeonato)) return null
  return {
    id,
    situacao: o.situacao as SituacaoDoCampeonato,
    dados: lerDados(o.dados),
    arte: lerArte(o.arte),
    premio: lerPremio(o.premio),
    momentos: lerMomentos(objeto(o.feed)?.momentos),
    pendentes: Math.max(0, inteiroOuNulo(o.pendentes) ?? 0),
  }
}

/** O que falta para publicar, na mesma conta do servidor (DadosDoOficial.faltaParaPublicar). */
export function faltaParaPublicar(f: Pick<Ficha, 'dados' | 'arte' | 'premio'>): Falta[] {
  const falta: Falta[] = []
  if (!f.dados.inscricoesAte || !f.dados.comecaEm || !f.dados.terminaEm) falta.push('DATAS')
  if (!f.arte.arteChave) falta.push('ARTE')
  if (!f.premio.premios.some((p) => p.colocacao === 'CAMPEAO')) falta.push('KIT_CAMPEAO')
  if (f.dados.latitude === null) falta.push('DADOS')
  return falta
}

export const COLOCACOES_DO_PREMIO: { colocacao: Colocacao; rotulo: string; curto: string }[] = [
  { colocacao: 'CAMPEAO', rotulo: 'Campeão', curto: 'CAMPEÃO' },
  { colocacao: 'VICE', rotulo: 'Vice', curto: 'VICE' },
  { colocacao: 'TERCEIRO', rotulo: '3º lugar', curto: '3º LUGAR' },
  { colocacao: 'PARTICIPANTE', rotulo: 'Quem jogou', curto: 'QUEM JOGOU' },
]

export const rotuloDaColocacao = (c: Colocacao) => COLOCACOES_DO_PREMIO.find((x) => x.colocacao === c)?.rotulo ?? c

const NOMES_DAS_PECAS: [string, string][] = [
  ['CAPA', 'capa'], ['MOLDURA', 'moldura'], ['SELO', 'selo'], ['PALETA', 'cores'], ['TEXTURA', 'textura'],
  ['FONTE_NOME', 'nome'], ['TITULO', 'título'], ['EFEITO', 'efeito'],
]

/** "Capa, moldura, selo e cores": as peças do kit na ordem do editor; peça que o painel não conhece fica de fora. */
export function pecasEmTexto(pecas: string[]): string {
  const t = juntar(NOMES_DAS_PECAS.filter(([p]) => pecas.includes(p)).map(([, n]) => n))
  return t ? t.charAt(0).toUpperCase() + t.slice(1) : 'Sem peças ainda'
}

export type EscolhaDoPremio = Pick<PremioDaColocacao, 'colocacao' | 'kitId' | 'kitNome' | 'miniaturaUrl' | 'pecas' | 'quantosGanham'>

/** O corpo de PUT .../premio: colocação sem kit não ganha nada. */
export const corpoDoPremio = (titulo: string, quando: Quando, premios: EscolhaDoPremio[], card: CardDaVitrine) => ({
  titulo: titulo.trim(),
  quando,
  premios: premios.map((p) => ({ colocacao: p.colocacao, kitId: p.kitId })),
  vitrine: { arte: card.arte, arteChave: card.arte === 'ARQUIVO' ? card.arteChave : null, cor: card.cor, corFundo: card.corFundo, fundo: card.fundo },
})

export type Conferencia = { ok: boolean; titulo: string; detalhe: string }

/** O que vai para o app, conferido na janela de publicar (w02-campeonatos-publicar). */
export function conferenciaDaPublicacao(f: Ficha, nomesDosMomentos: Record<string, string>): Conferencia[] {
  const falta = faltaParaPublicar(f)
  const d = f.dados
  const esporte = ESPORTES.find((e) => e.esporte === d.esporte)?.rotulo ?? ''
  const periodo = datasDaLinha({ situacao: 'INSCRICOES', comecaEm: d.comecaEm, terminaEm: d.terminaEm })
  const dadosOk = !falta.includes('DATAS') && !falta.includes('DADOS')
  const premios = COLOCACOES_DO_PREMIO.filter((c) => f.premio.premios.some((p) => p.colocacao === c.colocacao))
  const ligados = f.momentos.filter((m) => m.ligado)
  return [
    {
      ok: dadosOk,
      titulo: dadosOk ? 'Dados completos' : `Falta: ${textoDaFalta(falta.filter((x) => x === 'DATAS' || x === 'DADOS'))}`,
      detalhe: [esporte, d.localNome, `${d.maxTimes} times`, d.comecaEm ? periodo : null].filter(Boolean).join(' · '),
    },
    { ok: !!f.arte.arteChave, titulo: f.arte.arteChave ? 'Arte e cores' : 'Falta a arte', detalhe: f.arte.arteChave ? '' : 'Suba a arte na aba Arte e cores.' },
    {
      ok: !falta.includes('KIT_CAMPEAO'),
      titulo: falta.includes('KIT_CAMPEAO') ? 'Falta o kit do campeão' : `${premios.length} ${premios.length === 1 ? 'kit' : 'kits'} de prêmio`,
      detalhe: juntar(premios.map((p) => p.rotulo)),
    },
    {
      ok: true,
      titulo: ligados.length === 0 ? 'Nenhum momento do feed ligado' : `${ligados.length} ${ligados.length === 1 ? 'momento do feed ligado' : 'momentos do feed ligados'}`,
      detalhe: juntar(ligados.map((m) => nomesDosMomentos[m.tipo] ?? m.tipo)),
    },
  ]
}

// ---------- formulário da aba Dados ----------

export type FormDeDados = {
  nome: string
  edicao: string
  subtitulo: string
  esporte: Esporte
  localNome: string
  endereco: string
  latitude: number | null
  longitude: number | null
  quadraId: string | null
  inscricoesAte: string
  comecaEm: string
  terminaEm: string
  formato: Formato
  maxTimes: string
  tamanhoDoGrupo: string
  passam: string
  elencoMin: string
  elencoMax: string
  inscricao: Inscricao
  regulamento: string
  marcacao: Marcacao
  /** Só valem em VARIOS_DIAS; o dia 1 é o começo e o lugar do campeonato. */
  dias: Dia[]
  /** Só vale em JOGO_A_JOGO, no lugar do local. */
  cidade: LugarDoDia
}

export const REGULAMENTO_MAX = 3000

const FUSO = 'America/Sao_Paulo'
const fmtCampo = new Intl.DateTimeFormat('en-CA', {
  timeZone: FUSO, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
})

/** O instante no formato do campo, no horário de Brasília: "2026-10-05T23:59" (ou só o dia). */
export function paraOCampo(iso: string | null, soDia: boolean): string {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const p = Object.fromEntries(fmtCampo.formatToParts(d).map((x) => [x.type, x.value]))
  const dia = `${p.year}-${p.month}-${p.day}`
  return soDia ? dia : `${dia}T${p.hour}:${p.minute}`
}

/** Do campo para ISO com o fuso de Brasília. O dia sozinho vira o começo (ou o fim) desse dia. */
export function doCampo(valor: string, fimDoDia = false): string | null {
  if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(valor)) return `${valor}:00-03:00`
  if (/^\d{4}-\d{2}-\d{2}$/.test(valor)) return `${valor}T${fimDoDia ? '23:59:00' : '00:00:00'}-03:00`
  return null
}

const numeroOuVazio = (n: number | null | undefined) => (n === null || n === undefined ? '' : String(n))

export function formDosDados(d: Dados): FormDeDados {
  const lugar: LugarDoDia = { localNome: d.localNome ?? '', endereco: d.endereco ?? '', latitude: d.latitude, longitude: d.longitude }
  const jogoAJogo = d.marcacao === 'JOGO_A_JOGO'
  return {
    nome: d.nome,
    edicao: d.edicao ?? '',
    subtitulo: d.subtitulo ?? '',
    esporte: d.esporte,
    ...(jogoAJogo ? SEM_LUGAR : lugar),
    quadraId: d.quadraId,
    inscricoesAte: paraOCampo(d.inscricoesAte, false),
    comecaEm: paraOCampo(d.comecaEm, false),
    terminaEm: paraOCampo(d.terminaEm, true),
    formato: d.formato,
    maxTimes: String(d.maxTimes),
    tamanhoDoGrupo: numeroOuVazio(d.grupos?.tamanho ?? 4),
    passam: numeroOuVazio(d.grupos?.passam ?? 2),
    elencoMin: numeroOuVazio(d.elencoMin),
    elencoMax: numeroOuVazio(d.elencoMax),
    inscricao: d.inscricao,
    regulamento: d.regulamento ?? '',
    marcacao: d.marcacao,
    dias: d.dias.map((x) => ({ ...x, inicio: paraOCampo(x.inicio, false) })),
    cidade: jogoAJogo ? lugar : SEM_LUGAR,
  }
}

export const FORM_NOVO: FormDeDados = {
  nome: '', edicao: '', subtitulo: '', esporte: 'FUTEBOL', localNome: '', endereco: '', latitude: null, longitude: null,
  quadraId: null, inscricoesAte: '', comecaEm: '', terminaEm: '', formato: 'GRUPOS_E_MATA_MATA', maxTimes: '8',
  tamanhoDoGrupo: '4', passam: '2', elencoMin: '', elencoMax: '', inscricao: 'APROVACAO', regulamento: '',
  marcacao: 'UM_DIA', dias: [], cidade: SEM_LUGAR,
}

export const inteiroDoCampo = (t: string): number | null => (/^\d{1,3}$/.test(t.trim()) ? Number(t.trim()) : null)

/**
 * O corpo de PUT .../dados e de POST /admin/campeonatos. A data que não mudou volta como o servidor mandou, para o servidor
 * não conferir de novo um começo que já passou.
 */
export function corpoDosDados(f: FormDeDados, original: Dados | null) {
  const vale = oQueVale(f)
  const data = (campo: 'inscricoesAte' | 'comecaEm' | 'terminaEm', valor: string) => {
    const antes = original?.[campo] ?? null
    if (antes && paraOCampo(antes, valor.length === 10) === valor) return antes
    return doCampo(valor, campo === 'terminaEm')
  }
  const grupos = f.formato === 'GRUPOS_E_MATA_MATA'
    ? { tamanho: inteiroDoCampo(f.tamanhoDoGrupo), passam: inteiroDoCampo(f.passam) }
    : null
  return {
    nome: f.nome.trim(),
    subtitulo: f.subtitulo.trim() || null,
    edicao: f.edicao.trim() || null,
    esporte: f.esporte,
    localNome: vale.lugar.localNome.trim(),
    endereco: vale.lugar.endereco.trim(),
    latitude: vale.lugar.latitude,
    longitude: vale.lugar.longitude,
    quadraId: vale.quadraId,
    inscricoesAte: data('inscricoesAte', f.inscricoesAte),
    comecaEm: data('comecaEm', vale.comecaEm),
    terminaEm: data('terminaEm', vale.terminaEm),
    formato: f.formato,
    maxTimes: inteiroDoCampo(f.maxTimes),
    grupos,
    elencoMin: inteiroDoCampo(f.elencoMin),
    elencoMax: inteiroDoCampo(f.elencoMax),
    inscricao: f.inscricao,
    regulamento: f.regulamento.trim() || null,
    marcacao: f.marcacao,
    dias: f.marcacao === 'VARIOS_DIAS' ? f.dias.map((d) => ({ ...d, inicio: doCampo(d.inicio) ?? '' })) : [],
  }
}

export const NOME_DA_RODADA: Record<number, string> = { 2: 'final', 4: 'semifinal', 8: 'quartas', 16: 'oitavas' }

const CHAVES_SEM_FOLGA = [2, 4, 8, 16]
const GRUPOS_MAX = 8

/** Quantos times de {@code tamanho} fecham a conta (2 a 8 grupos e mata-mata de 2, 4, 8 ou 16). */
function fecha(times: number, tamanho: number, passam: number): boolean {
  if (tamanho < 2 || times % tamanho !== 0 || passam < 1 || passam >= tamanho || passam > 2) return false
  const grupos = times / tamanho
  return grupos >= 2 && grupos <= GRUPOS_MAX && CHAVES_SEM_FOLGA.includes(grupos * passam)
}

/**
 * A conta dos grupos enquanto a pessoa digita, com a mesma regra do servidor (GRUPOS_NAO_FECHAM). Devolve o erro (com
 * os números de times que fechariam) ou a frase que explica como fica.
 */
export function contaDosGrupos(timesTexto: string, tamanhoTexto: string, passamTexto: string): { erro: string | null; texto: string } {
  const times = inteiroDoCampo(timesTexto)
  const tamanho = inteiroDoCampo(tamanhoTexto)
  const passam = inteiroDoCampo(passamTexto)
  if (times === null || tamanho === null || passam === null) return { erro: 'Informe times, tamanho do grupo e quantos passam.', texto: '' }
  if (passam >= tamanho) return { erro: 'Passam menos times do que cada grupo tem.', texto: '' }
  if (fecha(times, tamanho, passam)) {
    const grupos = times / tamanho
    const mata = grupos * passam
    return { erro: null, texto: `${grupos} grupos de ${tamanho} → ${NOME_DA_RODADA[mata]} com ${mata} times.` }
  }
  const sugestoes: number[] = []
  for (let n = tamanho * 2; n <= tamanho * GRUPOS_MAX && sugestoes.length < 3; n += tamanho) {
    if (fecha(n, tamanho, passam)) sugestoes.push(n)
  }
  const use = sugestoes.length > 0 ? ` Use ${juntarOu(sugestoes.map(String))}, ou mude o tamanho do grupo.` : ' Mude o tamanho do grupo ou quantos passam.'
  const base = times % tamanho === 0 ? `${times} times em grupos de ${tamanho} não fecham o mata-mata.` : `${times} times não fecham em grupos de ${tamanho}.`
  return { erro: base + use, texto: '' }
}

function juntarOu(partes: string[]): string {
  if (partes.length <= 1) return partes[0] ?? ''
  return `${partes.slice(0, -1).join(', ')} ou ${partes[partes.length - 1]}`
}

/** As datas na ordem certa, conferidas antes de mandar (o servidor confere de novo: DATAS_INVALIDAS). */
export function errosDasDatas(f: Pick<FormDeDados, 'inscricoesAte' | 'comecaEm' | 'terminaEm'>, rascunho: boolean) {
  const erros: Partial<Record<'inscricoesAte' | 'comecaEm', string>> = {}
  if (!rascunho) {
    if (!f.inscricoesAte) erros.inscricoesAte = 'Falta a data em que as inscrições fecham.'
    if (!f.comecaEm || !f.terminaEm) erros.comecaEm = 'Falta quando o campeonato começa e termina.'
  }
  const ate = doCampo(f.inscricoesAte)
  const comeca = doCampo(f.comecaEm)
  const termina = doCampo(f.terminaEm, true)
  if (ate && comeca && new Date(ate) > new Date(comeca)) erros.inscricoesAte = 'As inscrições fecham antes de o campeonato começar.'
  if (comeca && termina && new Date(termina) < new Date(comeca)) erros.comecaEm = 'O fim tem que ser depois do começo.'
  return erros
}

/** Quais campos do formulário mudaram, para o aviso de "Sair sem salvar?". */
export function oQueMudou(antes: FormDeDados, agora: FormDeDados): string[] {
  const nomes: [keyof FormDeDados, string][] = [
    ['nome', 'o nome'], ['edicao', 'a edição'], ['subtitulo', 'o subtítulo'], ['esporte', 'o esporte'],
    ['endereco', 'o local'], ['latitude', 'o pino'], ['longitude', 'o pino'],['inscricoesAte', 'as datas'], ['comecaEm', 'as datas'],
    ['terminaEm', 'as datas'], ['formato', 'o formato'], ['maxTimes', 'os times'], ['tamanhoDoGrupo', 'os grupos'],
    ['passam', 'os grupos'], ['elencoMin', 'o elenco'], ['elencoMax', 'o elenco'], ['inscricao', 'a inscrição'],
    ['regulamento', 'o regulamento'], ['marcacao', 'as datas'], ['dias', 'as datas'], ['cidade', 'o local'],
  ]
  return [...new Set(nomes.filter(([k]) => JSON.stringify(antes[k]) !== JSON.stringify(agora[k])).map(([, n]) => n))]
}
