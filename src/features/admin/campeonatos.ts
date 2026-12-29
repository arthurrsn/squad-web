import { ApiError } from '../../core/api/http.ts'
import { lista, numero, objeto, texto, url } from './ler.ts'

/** A lista de campeonatos da Squad (w02): leitura de GET /admin/campeonatos e o texto de cada coluna. */

export type SituacaoDoCampeonato = 'RASCUNHO' | 'INSCRICOES' | 'EM_ANDAMENTO' | 'ENCERRADO' | 'CANCELADO'
export type Esporte = 'FUTEBOL' | 'VOLEI' | 'FUTEVOLEI' | 'BEACH_TENNIS'
export type Falta = 'DATAS' | 'ARTE' | 'KIT_CAMPEAO' | 'DADOS'
export type MotivoDoCancelamento = 'TEMPO' | 'LOCAL' | 'POUCOS_TIMES' | 'OUTRO'

export type ItemDaLista = {
  id: string
  nome: string
  local: string
  esporte: Esporte | null
  situacao: SituacaoDoCampeonato
  comecaEm: string | null
  terminaEm: string | null
  times: number
  maxTimes: number
  arteUrl: string | null
  inscricoes: number
  jogosSemResultado: number
  falta: Falta[]
  kits: number
  entregueA: number | null
  canceladoPorque: string | null
}

export type Contagem = Record<SituacaoDoCampeonato, number>
export type ListaDeCampeonatos = { itens: ItemDaLista[]; total: number; porSituacao: Contagem }

export const SITUACOES: SituacaoDoCampeonato[] = ['RASCUNHO', 'INSCRICOES', 'EM_ANDAMENTO', 'ENCERRADO', 'CANCELADO']
const FALTAS: Falta[] = ['DATAS', 'ARTE', 'KIT_CAMPEAO', 'DADOS']

export const ABAS_DA_LISTA: { situacao: SituacaoDoCampeonato | null; rotulo: string }[] = [
  { situacao: 'RASCUNHO', rotulo: 'Rascunhos' },
  { situacao: 'INSCRICOES', rotulo: 'Inscrições' },
  { situacao: 'EM_ANDAMENTO', rotulo: 'Em andamento' },
  { situacao: 'ENCERRADO', rotulo: 'Encerrados' },
  { situacao: 'CANCELADO', rotulo: 'Cancelados' },
  { situacao: null, rotulo: 'Todos' },
]

export const ESPORTES: { esporte: Esporte; rotulo: string; cor: string }[] = [
  { esporte: 'FUTEBOL', rotulo: 'Futebol', cor: 'var(--green)' },
  { esporte: 'VOLEI', rotulo: 'Vôlei', cor: 'var(--painel-amarelo)' },
  { esporte: 'FUTEVOLEI', rotulo: 'Futevôlei', cor: 'var(--painel-laranja)' },
  { esporte: 'BEACH_TENNIS', rotulo: 'Beach tennis', cor: 'var(--esporte-beach-tennis)' },
]

export const MOTIVOS_DO_CANCELAMENTO: { motivo: MotivoDoCancelamento; rotulo: string; curto: string }[] = [
  { motivo: 'TEMPO', rotulo: 'Tempo ou chuva', curto: 'tempo ou chuva' },
  { motivo: 'LOCAL', rotulo: 'Local indisponível', curto: 'local indisponível' },
  { motivo: 'POUCOS_TIMES', rotulo: 'Poucos times', curto: 'poucos times' },
  { motivo: 'OUTRO', rotulo: 'Outro', curto: 'outro motivo' },
]

export const MENSAGEM_DO_CANCELAMENTO = { min: 10, max: 500 }

const ehSituacao = (v: unknown): v is SituacaoDoCampeonato => SITUACOES.includes(v as SituacaoDoCampeonato)
const ehEsporte = (v: unknown): v is Esporte => ESPORTES.some((e) => e.esporte === v)
const inteiro = (v: unknown) => Math.max(0, Math.trunc(numero(v) ?? 0))

export function lerItem(v: unknown): ItemDaLista | null {
  const o = objeto(v)
  const id = texto(o?.id)
  if (!o || !id || !ehSituacao(o.situacao)) return null
  const pendencias = objeto(o.pendencias)
  const premio = objeto(o.premio)
  const entregue = numero(premio?.entregueA)
  return {
    id,
    nome: texto(o.nome) ?? 'Sem nome',
    local: texto(o.local) ?? '',
    esporte: ehEsporte(o.esporte) ? o.esporte : null,
    situacao: o.situacao,
    comecaEm: texto(o.comecaEm),
    terminaEm: texto(o.terminaEm),
    times: inteiro(o.times),
    maxTimes: inteiro(o.maxTimes),
    arteUrl: url(o.arteUrl),
    inscricoes: inteiro(pendencias?.inscricoes),
    jogosSemResultado: inteiro(pendencias?.jogosSemResultado),
    falta: lista(o.faltaParaPublicar).filter((f): f is Falta => FALTAS.includes(f as Falta)),
    kits: inteiro(premio?.kits),
    entregueA: entregue === null ? null : Math.max(0, Math.trunc(entregue)),
    canceladoPorque: texto(o.canceladoPorque),
  }
}

export function lerLista(corpo: unknown): ListaDeCampeonatos {
  const o = objeto(corpo)
  const por = objeto(o?.porSituacao)
  const porSituacao = Object.fromEntries(SITUACOES.map((s) => [s, inteiro(por?.[s])])) as Contagem
  return {
    itens: lista(o?.itens).flatMap((i) => lerItem(i) ?? []),
    total: inteiro(o?.total),
    porSituacao,
  }
}

/** A contagem da aba; "Todos" soma as situações. */
export const contagemDaAba = (por: Contagem, s: SituacaoDoCampeonato | null) =>
  s ? por[s] : SITUACOES.reduce((soma, x) => soma + por[x], 0)

export const nomeDoEsporte = (e: Esporte | null) => ESPORTES.find((x) => x.esporte === e)?.rotulo ?? 'Esporte'
export const corDoEsporte = (e: Esporte | null) => ESPORTES.find((x) => x.esporte === e)?.cor ?? 'var(--painel-borda)'

// ---------- colunas da linha ----------

const FUSO = 'America/Sao_Paulo'
const fmtDiaMes = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, day: 'numeric', month: 'short' })
const fmtMes = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, month: 'short' })
const fmtAno = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, year: '2-digit' })

const data = (iso: string | null) => {
  if (!iso) return null
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? null : d
}
const limpo = (t: string) => t.replace(/\./g, '').replace(' de ', ' ')
const mesAno = (d: Date) => `${limpo(fmtMes.format(d))} ${fmtAno.format(d)}`

/** "10 jan a 22 fev" enquanto vale ("9 jan" no de um dia só); "ago a set 26" ou "jul 26" depois que acabou; "sem datas" no rascunho vazio. */
export function datasDaLinha(i: Pick<ItemDaLista, 'situacao' | 'comecaEm' | 'terminaEm'>): string {
  const de = data(i.comecaEm)
  const ate = data(i.terminaEm)
  if (!de) return 'sem datas'
  const passado = i.situacao === 'ENCERRADO' || i.situacao === 'CANCELADO'
  if (passado || !ate) {
    if (!ate || mesAno(de) === mesAno(ate)) return mesAno(de)
    return fmtAno.format(de) === fmtAno.format(ate)
      ? `${limpo(fmtMes.format(de))} a ${mesAno(ate)}`
      : `${mesAno(de)} a ${mesAno(ate)}`
  }
  const [dia, fim] = [de, ate].map((d) => limpo(fmtDiaMes.format(d)))
  return dia === fim ? dia : `${dia} a ${fim}`
}

/** "5 de 12"; no rascunho ainda não tem time: "— de 8". */
export const timesDaLinha = (i: Pick<ItemDaLista, 'situacao' | 'times' | 'maxTimes'>) =>
  i.situacao === 'RASCUNHO' ? `— de ${i.maxTimes}` : `${i.times} de ${i.maxTimes}`

const NOMES_DA_FALTA: Record<Falta, string> = { DATAS: 'datas', ARTE: 'arte', KIT_CAMPEAO: 'kit do campeão', DADOS: 'local no mapa' }

/** "datas", "arte e kit do campeão", "datas, arte e kit do campeão". */
export function juntar(partes: string[]): string {
  if (partes.length <= 1) return partes[0] ?? ''
  return `${partes.slice(0, -1).join(', ')} e ${partes[partes.length - 1]}`
}

export const textoDaFalta = (falta: Falta[]) => juntar(falta.map((f) => NOMES_DA_FALTA[f]))

/** O {falta} de 409 FALTA_PARA_PUBLICAR. */
export const faltaDoErro = (e: unknown): Falta[] =>
  e instanceof ApiError ? lista(objeto(e.body)?.falta).filter((f): f is Falta => FALTAS.includes(f as Falta)) : []

export type Atalho = { texto: string; para: string }
export type PrecisaDeVoce =
  | { tipo: 'falta'; texto: string }
  | { tipo: 'pronto'; texto: string }
  | { tipo: 'atalhos'; atalhos: Atalho[] }
  | { tipo: 'nada'; texto: string }

const plural = (n: number, um: string, varios: string) => `${n} ${n === 1 ? um : varios}`

export const linkDoCampeonato = (id: string, aba?: string) =>
  `/admin/campeonatos/${encodeURIComponent(id)}${aba ? `/${aba}` : ''}`

/** A coluna "Precisa de você": atalho para Organizar, o que falta para publicar, "Nada" ou o motivo do cancelamento. */
export function precisaDeVoce(i: ItemDaLista): PrecisaDeVoce {
  if (i.situacao === 'RASCUNHO') {
    return i.falta.length > 0
      ? { tipo: 'falta', texto: `Falta: ${textoDaFalta(i.falta)}` }
      : { tipo: 'pronto', texto: 'Pronto para publicar' }
  }
  if (i.situacao === 'CANCELADO') {
    const motivo = MOTIVOS_DO_CANCELAMENTO.find((m) => m.motivo === i.canceladoPorque)?.curto
    return { tipo: 'nada', texto: motivo ? `Cancelado: ${motivo}` : 'Cancelado' }
  }
  const atalhos: Atalho[] = []
  const para = linkDoCampeonato(i.id, 'organizar')
  if (i.inscricoes > 0) atalhos.push({ texto: plural(i.inscricoes, 'inscrição', 'inscrições'), para })
  if (i.jogosSemResultado > 0) {
    atalhos.push({ texto: plural(i.jogosSemResultado, 'jogo sem resultado', 'jogos sem resultado'), para })
  }
  return atalhos.length > 0 ? { tipo: 'atalhos', atalhos } : { tipo: 'nada', texto: 'Nada' }
}

/** A coluna do prêmio: quantos kits, o que falta, ou a quantas pessoas foi entregue. */
export function premioDaLinha(i: ItemDaLista): { texto: string; alerta: boolean } {
  if (i.situacao === 'RASCUNHO' && i.falta.includes('KIT_CAMPEAO')) return { texto: 'Falta o kit do campeão', alerta: true }
  if (i.situacao === 'ENCERRADO' || i.situacao === 'CANCELADO') {
    return { texto: i.entregueA ? `Entregue a ${i.entregueA}` : 'Ninguém ganhou', alerta: false }
  }
  if (i.kits === 0) return { texto: 'Sem prêmio', alerta: false }
  return { texto: plural(i.kits, 'kit', 'kits'), alerta: false }
}

export function etiquetaDaSituacao(s: SituacaoDoCampeonato): { texto: string; classe: string } {
  switch (s) {
    case 'RASCUNHO':
      return { texto: 'RASCUNHO', classe: '' }
    case 'INSCRICOES':
      return { texto: 'INSCRIÇÕES', classe: 'az' }
    case 'EM_ANDAMENTO':
      return { texto: 'EM ANDAMENTO', classe: 'am' }
    case 'ENCERRADO':
      return { texto: 'ENCERRADO', classe: '' }
    case 'CANCELADO':
      return { texto: 'CANCELADO', classe: 'vm' }
  }
}

// ---------- menu da linha ----------

export type AcaoDoMenu = 'abrir' | 'ver-no-app' | 'duplicar' | 'cancelar'
export type OpcaoDoMenu = { acao: AcaoDoMenu; rotulo: string; travada: boolean }

/**
 * Abrir e Ver no app para todos; Duplicar sempre; Cancelar só em inscrições ou em andamento. Duplicar e Cancelar são
 * do administrador: para o membro aparecem travadas. "Ver no app" fica para depois (não há como abrir o app pelo site).
 */
export function opcoesDoMenu(s: SituacaoDoCampeonato, podeCriar: boolean): OpcaoDoMenu[] {
  const opcoes: OpcaoDoMenu[] = [
    { acao: 'abrir', rotulo: 'Abrir', travada: false },
    { acao: 'ver-no-app', rotulo: 'Ver no app', travada: true },
    { acao: 'duplicar', rotulo: 'Duplicar para a próxima edição', travada: !podeCriar },
  ]
  if (s === 'INSCRICOES' || s === 'EM_ANDAMENTO') {
    opcoes.push({ acao: 'cancelar', rotulo: 'Cancelar campeonato', travada: !podeCriar })
  }
  return opcoes
}

/** "Fuligem 2026" vira "Fuligem 2027"; sem ano no fim, ganha o ano que vem. */
export function nomeDaProximaEdicao(nome: string, agora: Date): string {
  const limpo = nome.trim()
  const ano = /^(.*?)(\d{4})$/.exec(limpo)
  if (ano) return `${ano[1]}${Number(ano[2]) + 1}`
  return `${limpo} ${agora.getFullYear() + 1}`
}

/** O título do prêmio acompanha o nome novo: "1º lugar · Fuligem 2027". */
export const tituloDaProximaEdicao = (nome: string) => `1º lugar · ${nome.trim()}`

export function erroDaMensagemDoCancelamento(mensagem: string): string | null {
  const n = [...mensagem.trim()].length
  if (n < MENSAGEM_DO_CANCELAMENTO.min) return `Escreva pelo menos ${MENSAGEM_DO_CANCELAMENTO.min} letras.`
  if (n > MENSAGEM_DO_CANCELAMENTO.max) return `Use até ${MENSAGEM_DO_CANCELAMENTO.max} letras.`
  return null
}
