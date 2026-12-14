import { etiquetaDaSituacao, type SituacaoDaConta } from './busca.ts'
import { rotuloDoNivel, type Eu, type Nivel } from './eu.ts'
import { lista, numero, objeto, texto, url } from './ler.ts'
import { diaCurto } from './tempo.ts'

export type Papel = Nivel | 'DONO_QUADRA' | 'PADRAO'

export type TipoDoHistorico = 'PUNICAO' | 'CONTESTACAO' | 'CHAMADO' | 'CONTA'

export type ItemDoHistorico = {
  tipo: TipoDoHistorico
  titulo: string
  detalhe: string | null
  porQuem: { nome: string; nivel: Nivel | null } | null
  em: string | null
}

export type Ficha = {
  userId: string
  nome: string | null
  arroba: string | null
  fotoUrl: string | null
  emailMascarado: string | null
  desde: string | null
  situacao: SituacaoDaConta
  suspensaAte: string | null
  papel: Papel
  partidas: number
  posts: number
  denunciasRecebidas: number
  chamados: number
  historico: ItemDoHistorico[]
  /** O histórico do Dono da Squad, que só o próprio Dono vê. */
  historicoOculto: boolean
}

export type Acao =
  | 'suspender'
  | 'encerrar'
  | 'dono'
  | 'semDono'
  | 'equipe'
  | 'tornarAdmin'
  | 'tornarMembro'
  | 'tirar'
  | 'banir'
  | 'liberar'

export type BotaoDaFicha = { acao: Acao; travado: boolean }

const PAPEIS: Papel[] = ['DONO', 'ADMIN', 'MEMBRO_EQUIPE', 'DONO_QUADRA', 'PADRAO']
const TIPOS: TipoDoHistorico[] = ['PUNICAO', 'CONTESTACAO', 'CHAMADO', 'CONTA']
const NIVEIS: Nivel[] = ['DONO', 'ADMIN', 'MEMBRO_EQUIPE']

const inteiro = (v: unknown) => Math.max(0, numero(v) ?? 0)

function lerItem(v: unknown): ItemDoHistorico | null {
  const i = objeto(v)
  const tipo = texto(i?.tipo) as TipoDoHistorico | null
  const titulo = texto(i?.titulo)
  if (!i || !tipo || !TIPOS.includes(tipo) || !titulo) return null
  const por = objeto(i.porQuem)
  const nivel = texto(por?.nivel) as Nivel | null
  return {
    tipo,
    titulo,
    detalhe: texto(i.detalhe),
    porQuem: por ? { nome: texto(por.nome) ?? 'Conta apagada', nivel: nivel && NIVEIS.includes(nivel) ? nivel : null } : null,
    em: texto(i.em),
  }
}

/** A resposta de GET /admin/contas/{userId}. Sem id, nulo: a tela mostra o erro. */
export function lerFicha(corpo: unknown): Ficha | null {
  const f = objeto(corpo)
  const userId = texto(f?.userId)
  if (!f || !userId) return null
  const situacao = texto(f.situacao)
  const papel = texto(f.papel) as Papel | null
  return {
    userId,
    nome: texto(f.nome),
    arroba: texto(f.arroba),
    fotoUrl: url(f.fotoUrl),
    emailMascarado: texto(f.emailMascarado),
    desde: texto(f.desde),
    situacao: situacao === 'SUSPENSA' || situacao === 'BANIDA' ? situacao : 'ATIVA',
    suspensaAte: texto(f.suspensaAte),
    papel: papel && PAPEIS.includes(papel) ? papel : 'PADRAO',
    partidas: inteiro(f.partidas),
    posts: inteiro(f.posts),
    denunciasRecebidas: inteiro(f.denunciasRecebidas),
    chamados: inteiro(f.chamados),
    historico: lista(f.historico).map(lerItem).filter((i): i is ItemDoHistorico => i !== null),
    historicoOculto: f.historicoOculto === true,
  }
}

export const ehDaEquipe = (papel: Papel): papel is Nivel => NIVEIS.includes(papel as Nivel)

export function tipoDeConta(papel: Papel): string {
  if (ehDaEquipe(papel)) return rotuloDoNivel(papel)
  return papel === 'DONO_QUADRA' ? 'Dono de quadra' : 'Jogador'
}

/** A etiqueta da ficha: o nível para quem é da equipe (roxa, amarela, verde), senão a situação da conta. */
export function etiquetaDaFicha(f: Ficha): { texto: string; classe: string } {
  if (f.situacao === 'BANIDA') return etiquetaDaSituacao('BANIDA')
  if (f.papel === 'DONO') return { texto: 'DONO DA SQUAD', classe: 'dono' }
  if (f.papel === 'ADMIN') return { texto: 'ADMINISTRADOR', classe: 'adm' }
  if (f.papel === 'MEMBRO_EQUIPE') return { texto: 'MEMBRO DA EQUIPE', classe: 'eq' }
  if (f.situacao === 'SUSPENSA') {
    const ate = diaCurto(f.suspensaAte)
    return { texto: ate ? `SUSPENSA ATÉ ${ate}` : 'SUSPENSA', classe: 'sus' }
  }
  return { texto: 'CONTA ATIVA', classe: 'ok' }
}

/**
 * Os botões da ficha conforme a situação da conta e o nível de quem está no painel. Travado aparece com cadeado;
 * o backend confere de novo cada ação.
 */
export function botoesDaFicha(f: Ficha, eu: Eu): { botoes: BotaoDaFicha[]; aviso: string | null } {
  if (f.situacao === 'BANIDA') return { botoes: [{ acao: 'liberar', travado: false }], aviso: null }
  if (f.papel === 'DONO') {
    return { botoes: [], aviso: 'Ninguém tira nem muda o Dono pelo painel. A conta foi marcada no banco e só muda por lá.' }
  }
  const souEu = eu.userId !== null && eu.userId === f.userId
  const dono = eu.nivel === 'DONO'
  const NAO_PUNE = 'Conta da equipe não pode ser suspensa nem banida. Para isso, tire da equipe antes.'
  if (f.papel === 'ADMIN') {
    const travado = !dono || souEu
    let motivo: string | null = null
    if (souEu) motivo = 'Você não tira a si mesmo nem muda o próprio nível.'
    else if (!eu.podeMexerNaEquipe) motivo = 'Só administrador mexe na equipe.'
    else if (!dono) motivo = 'Só o Dono da Squad muda ou tira administrador.'
    return {
      botoes: [
        { acao: 'tornarMembro', travado },
        { acao: 'tirar', travado },
      ],
      aviso: [motivo, NAO_PUNE].filter(Boolean).join(' '),
    }
  }
  if (f.papel === 'MEMBRO_EQUIPE') {
    const travaTirar = !eu.podeMexerNaEquipe || souEu
    let motivo: string | null = null
    if (souEu) motivo = 'Você não tira a si mesmo nem muda o próprio nível.'
    else if (!eu.podeMexerNaEquipe) motivo = 'Só administrador mexe na equipe.'
    else if (!dono) motivo = 'Só o Dono da Squad promove a administrador.'
    return {
      botoes: [
        { acao: 'tornarAdmin', travado: !dono || souEu },
        { acao: 'tirar', travado: travaTirar },
      ],
      aviso: [motivo, NAO_PUNE].filter(Boolean).join(' '),
    }
  }
  const donoDeQuadra = f.papel === 'DONO_QUADRA'
  // Punir é de administrador e Dono (o back recusa o membro com 403): quem não pode nem vê o botão.
  const pune = eu.podeMexerNaEquipe
  const botoes: BotaoDaFicha[] = []
  if (pune) botoes.push({ acao: f.situacao === 'SUSPENSA' ? 'encerrar' : 'suspender', travado: false })
  botoes.push({ acao: donoDeQuadra ? 'semDono' : 'dono', travado: false })
  if (f.situacao === 'ATIVA' && !donoDeQuadra && eu.podeMexerNaEquipe) botoes.push({ acao: 'equipe', travado: false })
  if (pune) botoes.push({ acao: 'banir', travado: false })
  return { botoes, aviso: null }
}

export const ROTULO_DA_ACAO: Record<Acao, string> = {
  suspender: 'Suspender',
  encerrar: 'Encerrar a suspensão',
  dono: 'Tornar dono de quadra',
  semDono: 'Tirar de dono de quadra',
  equipe: 'Adicionar à equipe',
  tornarAdmin: 'Tornar administrador',
  tornarMembro: 'Tornar membro',
  tirar: 'Tirar da equipe',
  banir: 'Banir',
  liberar: 'Liberar e-mail (a conta não volta)',
}

export type FiltroDoHistorico = 'TUDO' | TipoDoHistorico

export const FILTROS: { filtro: FiltroDoHistorico; rotulo: string }[] = [
  { filtro: 'TUDO', rotulo: 'Tudo' },
  { filtro: 'PUNICAO', rotulo: 'Punições' },
  { filtro: 'CONTESTACAO', rotulo: 'Contestações' },
  { filtro: 'CHAMADO', rotulo: 'Chamados' },
  { filtro: 'CONTA', rotulo: 'Conta' },
]

export function filtrarHistorico(itens: ItemDoHistorico[], filtro: FiltroDoHistorico): ItemDoHistorico[] {
  return filtro === 'TUDO' ? itens : itens.filter((i) => i.tipo === filtro)
}

/** "Ofensa ou assédio. Por Arthur (Dono da Squad)." */
export function detalheDoItem(i: ItemDoHistorico): string {
  const por = i.porQuem ? `Por ${i.porQuem.nome}${i.porQuem.nivel ? ` (${rotuloDoNivel(i.porQuem.nivel)})` : ''}.` : ''
  return [i.detalhe, por].filter(Boolean).join(' ')
}

/** Os 7 motivos do enum Motivo do backend, na ordem do app. */
export const MOTIVOS: { valor: string; rotulo: string }[] = [
  { valor: 'OFENSA', rotulo: 'Ofensa ou assédio' },
  { valor: 'GOLPE', rotulo: 'Golpe ou cobrança suspeita' },
  { valor: 'PERFIL_FALSO', rotulo: 'Perfil falso' },
  { valor: 'NAO_EXISTE', rotulo: 'Partida ou campeonato que não existe' },
  { valor: 'MENOR_DE_IDADE', rotulo: 'Menor de idade' },
  { valor: 'CONTEUDO_IMPROPRIO', rotulo: 'Conteúdo sexual ou violento' },
  { valor: 'OUTRO', rotulo: 'Outro' },
]

export const DIAS_DE_SUSPENSAO = [1, 7, 30]

/** O @ da conta para os textos; sem @, "esta conta". */
export const quem = (arroba: string | null) => (arroba ? `@${arroba}` : 'esta conta')

/** O atalho Chamados da ficha: o Atendimento buscando o @. */
export const linkDosChamados = (arroba: string | null) =>
  arroba ? `/admin/atendimento?busca=${encodeURIComponent(`@${arroba}`)}` : null

export const linkDasDenuncias = (userId: string) => `/admin/denuncias?conta=${encodeURIComponent(userId)}`

/** O @ digitado confere com o da conta (sem o @ da frente e sem diferença de maiúscula). */
export function arrobaConfere(digitado: string, arroba: string | null): boolean {
  const limpo = digitado.trim().replace(/^@/, '').toLowerCase()
  return arroba !== null && limpo === arroba.toLowerCase()
}
