import { codigoDoErro } from '../../core/api/erros.ts'
import { primeiroNome } from './eu.ts'
import { lista, numero, objeto, texto, url, type Objeto } from './ler.ts'
import { diaDaConversa, horaCurta } from './tempo.ts'

export type Situacao = 'ESPERANDO_SQUAD' | 'ESPERANDO_PESSOA' | 'RESOLVIDO'

export type Assunto = 'PARTIDA' | 'CAMPEONATO' | 'CONTA' | 'QUADRA' | 'GALERA' | 'OUTRO'

export type PessoaDoChamado = { userId: string; nome: string | null; arroba: string | null; fotoUrl: string | null }

export type DaEquipe = { userId: string; nome: string | null; fotoUrl: string | null }

export type ItemDaFila = {
  id: string
  numero: number
  assunto: Assunto
  encerrado: boolean
  pessoa: PessoaDoChamado
  ultimaMensagem: string | null
  esperandoDesde: string | null
  reaberto: boolean
  responsavel: DaEquipe | null
}

export type Fila = {
  itens: ItemDaFila[]
  total: number
  pagina: number
  tamanho: number
  porSituacao: Record<Situacao, number>
  /** Quem da equipe está com algum chamado aberto: as opções do filtro por atendente. */
  atendentes: DaEquipe[]
}

export type Mensagem = {
  id: string
  de: 'PESSOA' | 'SQUAD' | 'NOTA'
  autor: DaEquipe | null
  texto: string
  fotoUrls: string[]
  criadaEm: string | null
}

/** O anterior vem com a situação no nome do app (ESPERANDO_VOCE, ENCERRADO); o painel traduz para os nomes do painel. */
export type SituacaoDoAnterior = Situacao | 'ENCERRADO'

const SITUACAO_DO_ANTERIOR: Record<string, SituacaoDoAnterior> = {
  ESPERANDO_SQUAD: 'ESPERANDO_SQUAD',
  ESPERANDO_PESSOA: 'ESPERANDO_PESSOA',
  ESPERANDO_VOCE: 'ESPERANDO_PESSOA',
  RESOLVIDO: 'RESOLVIDO',
  ENCERRADO: 'ENCERRADO',
}

export type Anterior = {
  id: string
  numero: number
  assunto: Assunto
  situacao: SituacaoDoAnterior
  ultimaMensagem: string | null
  resolvidoEm: string | null
  resolvidoPor: string | null
}

export type Ligado = { tipo: 'PARTIDA' | 'CAMPEONATO' | 'CONTA'; id: string; nome: string | null; resumo: string | null }

export type FichaDoChamado = {
  emailMascarado: string | null
  desde: string | null
  situacaoDaConta: 'ATIVA' | 'SUSPENSA' | 'BANIDA' | 'APAGADA'
  partidas: number
  chamados: number
  resolvidos: number
  punicoes: number
}

export type Conversa = {
  id: string
  numero: number
  assunto: Assunto
  situacao: Situacao
  encerrado: boolean
  reaberto: boolean
  esperandoDesde: string | null
  reabrirAte: string | null
  pessoa: PessoaDoChamado
  responsavel: DaEquipe | null
  outrosAbrindo: string[]
  mensagens: Mensagem[]
  ultimaMensagemId: string | null
  ficha: FichaDoChamado
  ligadoA: Ligado | null
  anterior: Anterior | null
  anteriores: Anterior[]
}

export const SITUACOES: { situacao: Situacao; rotulo: string }[] = [
  { situacao: 'ESPERANDO_SQUAD', rotulo: 'Esperando a Squad' },
  { situacao: 'ESPERANDO_PESSOA', rotulo: 'Esperando a pessoa' },
  { situacao: 'RESOLVIDO', rotulo: 'Resolvidos' },
]

export const ASSUNTOS: { assunto: Assunto; rotulo: string }[] = [
  { assunto: 'PARTIDA', rotulo: 'Partida' },
  { assunto: 'CAMPEONATO', rotulo: 'Campeonato' },
  { assunto: 'CONTA', rotulo: 'Conta' },
  { assunto: 'QUADRA', rotulo: 'Quadra' },
  { assunto: 'GALERA', rotulo: 'Alguém da galera' },
  { assunto: 'OUTRO', rotulo: 'Outro' },
]

/** O mesmo tamanho de página do desenho ("1–20 de 46"); o backend aceita até 50. */
export const POR_PAGINA = 20

/** O backend aceita até 3 imagens por mensagem, JPG ou PNG de até 5 MB. */
export const ANEXOS_MAX = 3
export const ANEXO_MAX_BYTES = 5 * 1024 * 1024
export const TIPOS_DE_ANEXO = ['image/jpeg', 'image/png']
export const TEXTO_MAX = 2000

const SITUACOES_VALIDAS = SITUACOES.map((s) => s.situacao)
const ASSUNTOS_VALIDOS = ASSUNTOS.map((a) => a.assunto)

export const ehSituacao = (v: unknown): v is Situacao => SITUACOES_VALIDAS.includes(v as Situacao)

const assunto = (v: unknown): Assunto => (ASSUNTOS_VALIDOS.includes(v as Assunto) ? (v as Assunto) : 'OUTRO')

export const rotuloDoAssunto = (a: Assunto) => ASSUNTOS.find((x) => x.assunto === a)?.rotulo ?? 'Outro'

export const etiquetaDoAssunto = (a: Assunto) => (a === 'GALERA' ? 'GALERA' : rotuloDoAssunto(a).toUpperCase())

/** "#1042", "#0987": o número do chamado com 4 dígitos, como no desenho. */
export const numeroDoChamado = (n: number) => `#${String(n).padStart(4, '0')}`

const sem = <T>(v: T | null): v is T => v !== null

function lerPessoa(v: unknown): PessoaDoChamado | null {
  const p = objeto(v)
  const userId = texto(p?.userId)
  return p && userId ? { userId, nome: texto(p.nome), arroba: texto(p.arroba), fotoUrl: url(p.fotoUrl) } : null
}

function lerDaEquipe(v: unknown): DaEquipe | null {
  const p = objeto(v)
  const userId = texto(p?.userId)
  return p && userId ? { userId, nome: texto(p.nome), fotoUrl: url(p.fotoUrl) } : null
}

function lerItem(v: unknown): ItemDaFila | null {
  const c = objeto(v)
  const id = texto(c?.id)
  const n = numero(c?.numero)
  const pessoa = lerPessoa(c?.pessoa)
  if (!c || !id || n === null || !pessoa) return null
  return {
    id,
    numero: n,
    assunto: assunto(c.assunto),
    encerrado: c.encerrado === true,
    pessoa,
    ultimaMensagem: texto(c.ultimaMensagem),
    esperandoDesde: texto(c.esperandoDesde),
    reaberto: c.reaberto === true,
    responsavel: lerDaEquipe(c.responsavel),
  }
}

const contagem = (o: Objeto | null, s: Situacao) => Math.max(0, numero(o?.[s]) ?? 0)

/** A resposta de GET /admin/chamados. */
export function lerFila(corpo: unknown): Fila {
  const f = objeto(corpo)
  const itens = lista(f?.itens).map(lerItem).filter(sem)
  const por = objeto(f?.porSituacao)
  return {
    itens,
    total: Math.max(numero(f?.total) ?? 0, itens.length),
    pagina: Math.max(1, numero(f?.pagina) ?? 1),
    tamanho: Math.max(1, numero(f?.tamanho) ?? POR_PAGINA),
    porSituacao: {
      ESPERANDO_SQUAD: contagem(por, 'ESPERANDO_SQUAD'),
      ESPERANDO_PESSOA: contagem(por, 'ESPERANDO_PESSOA'),
      RESOLVIDO: contagem(por, 'RESOLVIDO'),
    },
    atendentes: lista(f?.atendentes).map(lerDaEquipe).filter(sem),
  }
}

const DE = ['PESSOA', 'SQUAD', 'NOTA'] as const

function lerMensagem(v: unknown): Mensagem | null {
  const m = objeto(v)
  const id = texto(m?.id)
  const de = DE.find((d) => d === m?.de)
  if (!m || !id || !de) return null
  return {
    id,
    de,
    autor: lerDaEquipe(m.autor),
    texto: typeof m.texto === 'string' ? m.texto : '',
    fotoUrls: lista(m.fotoUrls).map(url).filter(sem),
    criadaEm: texto(m.criadaEm),
  }
}

function lerAnterior(v: unknown): Anterior | null {
  const a = objeto(v)
  const id = texto(a?.id)
  const n = numero(a?.numero)
  if (!a || !id || n === null) return null
  return {
    id,
    numero: n,
    assunto: assunto(a.assunto),
    situacao: SITUACAO_DO_ANTERIOR[texto(a.situacao) ?? ''] ?? (texto(a.resolvidoEm) ? 'RESOLVIDO' : 'ESPERANDO_SQUAD'),
    ultimaMensagem: texto(a.ultimaMensagem),
    resolvidoEm: texto(a.resolvidoEm),
    resolvidoPor: texto(a.resolvidoPor),
  }
}

const TIPOS_LIGADOS = ['PARTIDA', 'CAMPEONATO', 'CONTA'] as const
const SITUACOES_DA_CONTA = ['ATIVA', 'SUSPENSA', 'BANIDA', 'APAGADA'] as const

function lerLigado(v: unknown): Ligado | null {
  const l = objeto(v)
  const tipo = TIPOS_LIGADOS.find((t) => t === l?.tipo)
  const id = texto(l?.id)
  return l && tipo && id ? { tipo, id, nome: texto(l.nome), resumo: texto(l.resumo) } : null
}

function lerFicha(v: unknown): FichaDoChamado {
  const f = objeto(v)
  const conta = (n: unknown) => Math.max(0, numero(n) ?? 0)
  return {
    emailMascarado: texto(f?.emailMascarado),
    desde: texto(f?.desde),
    situacaoDaConta: SITUACOES_DA_CONTA.find((s) => s === f?.situacaoDaConta) ?? 'ATIVA',
    partidas: conta(f?.partidas),
    chamados: conta(f?.chamados),
    resolvidos: conta(f?.resolvidos),
    punicoes: conta(f?.punicoes),
  }
}

/** A resposta de GET /admin/chamados/{id}; sem id, número ou pessoa, nulo (a tela mostra o erro). */
export function lerConversa(corpo: unknown): Conversa | null {
  const c = objeto(corpo)
  const id = texto(c?.id)
  const n = numero(c?.numero)
  const pessoa = lerPessoa(c?.pessoa)
  if (!c || !id || n === null || !pessoa) return null
  return {
    id,
    numero: n,
    assunto: assunto(c.assunto),
    situacao: ehSituacao(c.situacao) ? c.situacao : 'ESPERANDO_SQUAD',
    encerrado: c.encerrado === true,
    reaberto: c.reaberto === true,
    esperandoDesde: texto(c.esperandoDesde),
    reabrirAte: texto(c.reabrirAte),
    pessoa,
    responsavel: lerDaEquipe(c.responsavel),
    outrosAbrindo: lista(c.outrosAbrindo).map((o) => texto(objeto(o)?.nome)).filter(sem),
    mensagens: lista(c.mensagens).map(lerMensagem).filter(sem),
    ultimaMensagemId: texto(c.ultimaMensagemId),
    ficha: lerFicha(c.ficha),
    ligadoA: lerLigado(c.ligadoA),
    anterior: lerAnterior(c.anterior),
    anteriores: lista(c.anteriores).map(lerAnterior).filter(sem),
  }
}

/** O que a fila mostra no lugar do responsável: "Com você", "Marcos respondendo" ou nada. */
export function textoDoResponsavel(responsavel: DaEquipe | null, euId: string | null): { texto: string; inicial: string; fotoUrl: string | null; eu: boolean } | null {
  if (!responsavel) return null
  const eu = euId !== null && responsavel.userId === euId
  const nome = primeiroNome(responsavel.nome)
  const inicial = (nome ?? '?').charAt(0).toUpperCase()
  return { texto: eu ? 'Com você' : `${nome ?? 'Alguém da equipe'} respondendo`, inicial, fotoUrl: responsavel.fotoUrl, eu }
}

/** O aviso de quem mais da equipe abriu este chamado nos últimos 2 minutos. */
export function avisoDosOutros(nomes: string[]): string | null {
  const primeiros = nomes.map((n) => primeiroNome(n) ?? n)
  if (primeiros.length === 0) return null
  if (primeiros.length === 1) return `${primeiros[0]} também está com este chamado aberto agora`
  const ultimo = primeiros[primeiros.length - 1]
  return `${primeiros.slice(0, -1).join(', ')} e ${ultimo} também estão com este chamado aberto agora`
}

/** "1–20 de 46" e "1 de 3" no rodapé da lista. */
export function paginacao(fila: Pick<Fila, 'total' | 'pagina' | 'tamanho'>): { faixa: string; paginas: number; texto: string } {
  const paginas = Math.max(1, Math.ceil(fila.total / fila.tamanho))
  // Depois de resolver o último da última página, a página pedida pode passar do fim: conta como a última.
  const pagina = Math.min(fila.pagina, paginas)
  const inicio = fila.total === 0 ? 0 : (pagina - 1) * fila.tamanho + 1
  const fim = Math.min(fila.total, pagina * fila.tamanho)
  return { faixa: `${inicio}–${fim} de ${fila.total}`, paginas, texto: `${pagina} de ${paginas}` }
}

/**
 * O termo que vai para o servidor: número do chamado (com ou sem "#") ou 2 letras ou mais (o @ da frente não conta).
 * O resto fica sem busca, porque o backend recusa.
 */
export function buscaDaFila(termo: string): string | null {
  const t = termo.trim()
  if (/^#?\d{1,12}$/.test(t)) return t
  // O backend aceita de 2 a 50 letras, sem contar o @ da frente.
  const semArroba = t.replace(/^@/, '').length
  return semArroba >= 2 && semArroba <= 50 ? t : null
}

export type OrdemDaFila = 'ANTIGOS' | 'RECENTES'

/**
 * Situação nula: todas as abas juntas (tocar de novo na aba marcada). Responsável: EU, NINGUEM ou o id de quem da
 * equipe está com o chamado; ausente, qualquer um. Ordem ausente: a de cada aba.
 */
export type Filtro = {
  situacao: Situacao | null
  busca: string | null
  pagina: number
  responsavel?: string | null
  ordem?: OrdemDaFila | null
}

/** Só EU, NINGUEM ou um id; o resto do endereço é ignorado. */
export function lerResponsavel(v: string | null): string | null {
  if (v === 'EU' || v === 'NINGUEM') return v
  return v && /^[0-9a-f-]{36}$/i.test(v) ? v : null
}

export const lerOrdem = (v: string | null): OrdemDaFila | null => (v === 'ANTIGOS' || v === 'RECENTES' ? v : null)

/** A ordem que a aba usa sem escolha: na espera, quem espera há mais tempo; nos resolvidos, o mais recente. */
export const ordemPadrao = (situacao: Situacao | null): OrdemDaFila => (situacao === 'RESOLVIDO' ? 'RECENTES' : 'ANTIGOS')

/** O texto acima da lista, que é também o botão de inverter a ordem. */
export function textoDaOrdem(situacao: Situacao | null, ordem: OrdemDaFila | null | undefined): string {
  const atual = ordem ?? ordemPadrao(situacao)
  if (situacao === null) return atual === 'ANTIGOS' ? ORDEM_DE_TODOS : 'QUEM ESPERA VEM ANTES · MAIS RECENTES PRIMEIRO'
  if (situacao === 'RESOLVIDO') return atual === 'RECENTES' ? 'OS RESOLVIDOS MAIS RECENTES PRIMEIRO' : 'OS RESOLVIDOS MAIS ANTIGOS PRIMEIRO'
  return atual === 'ANTIGOS' ? 'QUEM ESPERA HÁ MAIS TEMPO PRIMEIRO' : 'OS QUE CHEGARAM AGORA PRIMEIRO'
}

/** O que vai no endereço quando nenhuma aba está marcada: sem nada, a lista abre em Esperando a Squad. */
export const TODAS_AS_SITUACOES = 'TODOS'
const ORDEM_DE_TODOS = 'QUEM ESPERA VEM ANTES DOS RESOLVIDOS'

/** O endereço da lista (ou de um chamado dela), guardando aba, busca e página para o voltar e para recarregar. */
export function enderecoDoAtendimento(filtro: Filtro, id?: string): string {
  const q = new URLSearchParams()
  if (filtro.situacao !== 'ESPERANDO_SQUAD') q.set('situacao', filtro.situacao ?? TODAS_AS_SITUACOES)
  if (filtro.busca) q.set('busca', filtro.busca)
  if (filtro.responsavel) q.set('responsavel', filtro.responsavel)
  if (filtro.ordem && filtro.ordem !== ordemPadrao(filtro.situacao)) q.set('ordem', filtro.ordem)
  if (filtro.pagina > 1) q.set('pagina', String(filtro.pagina))
  const base = id ? `/admin/atendimento/${encodeURIComponent(id)}` : '/admin/atendimento'
  const resto = q.toString()
  return resto ? `${base}?${resto}` : base
}

/** As respostas prontas do desenho: texto fixo, com o primeiro nome da pessoa, editável antes de mandar. */
export function respostasProntas(nome: string | null): { rotulo: string; texto: string }[] {
  const oi = primeiroNome(nome) ? `Oi, ${primeiroNome(nome)}!` : 'Oi!'
  return [
    {
      rotulo: 'Pix entre vocês',
      texto: `${oi} O Pix vai direto pro organizador, a Squad não recebe esse valor. Já mandei uma mensagem pro organizador pedindo a devolução e te aviso aqui.`,
    },
    {
      rotulo: 'Código não chega',
      texto: `${oi} Confere a caixa de spam e as abas de promoções do seu e-mail. Se em alguns minutos não chegar, pede outro código no app e me conta aqui o que aparece na tela.`,
    },
    {
      rotulo: 'Cadastrar quadra',
      texto: `${oi} O cadastro de quadra é feito pelo site da Squad, no painel do dono de quadra. Me manda o nome e o endereço da quadra que eu libero a sua conta.`,
    },
    {
      rotulo: 'Resultado errado',
      texto: `${oi} Vou conferir o resultado com a organização. Se tiver print ou foto do placar, manda aqui que ajuda. Te aviso quando corrigir.`,
    },
  ]
}

/** Quem a denúncia pode mirar a partir do chamado: uma conta (escolhida na busca) ou a partida/campeonato ligado. */
export function alvosDaDenuncia(ligadoA: Ligado | null): { alvo: 'PERFIL' | 'PARTIDA' | 'CAMPEONATO'; rotulo: string; id: string | null }[] {
  const alvos: { alvo: 'PERFIL' | 'PARTIDA' | 'CAMPEONATO'; rotulo: string; id: string | null }[] = [
    { alvo: 'PERFIL', rotulo: 'Uma conta', id: null },
  ]
  if (ligadoA?.tipo === 'PARTIDA') alvos.push({ alvo: 'PARTIDA', rotulo: `A partida ${ligadoA.nome ?? ''}`.trim(), id: ligadoA.id })
  if (ligadoA?.tipo === 'CAMPEONATO') {
    alvos.push({ alvo: 'CAMPEONATO', rotulo: `O campeonato ${ligadoA.nome ?? ''}`.trim(), id: ligadoA.id })
  }
  return alvos
}

export const chamadoMudou = (e: unknown) => codigoDoErro(e) === 'CHAMADO_MUDOU'

/**
 * Por que a resposta à pessoa está fechada, ou null. Encerrado é só leitura; resolvido espera a pessoa reabrir (o
 * backend recusa a resposta da equipe com CHAMADO_MUDOU). A nota interna continua liberada nos dois.
 */
export function respostaFechada(c: Pick<Conversa, 'situacao' | 'encerrado'>): string | null {
  if (c.encerrado) {
    return 'Chamado encerrado: foi resolvido há mais de 7 dias e ficou só para leitura. Se a pessoa precisar, ela abre um novo pelo app. A nota interna continua liberada.'
  }
  if (c.situacao === 'RESOLVIDO') {
    return 'Chamado resolvido: a resposta volta se a pessoa reabrir em até 7 dias. A nota interna continua liberada.'
  }
  return null
}

/** Arquivos que não podem ir como anexo, com o motivo; o backend confere de novo. */
export function conferirAnexos(atuais: number, novos: { type: string; size: number }[]): string | null {
  if (atuais + novos.length > ANEXOS_MAX) return `Mande até ${ANEXOS_MAX} imagens por resposta.`
  if (novos.some((f) => !TIPOS_DE_ANEXO.includes(f.type))) return 'Use imagem JPG ou PNG.'
  if (novos.some((f) => f.size > ANEXO_MAX_BYTES)) return 'Cada imagem pode ter até 5 MB.'
  return null
}

/** O separador antes de cada mensagem que muda de dia ("HOJE · 9:12"); nas outras, nulo. */
export function separadoresDoDia(mensagens: { criadaEm: string | null }[], agora: Date): (string | null)[] {
  return mensagens.map((m, i) => {
    const dia = diaDaConversa(m.criadaEm, agora)
    const antes = i > 0 ? diaDaConversa(mensagens[i - 1].criadaEm, agora) : null
    return dia && dia !== antes ? `${dia} · ${horaCurta(m.criadaEm)}` : null
  })
}

const SITUACAO_DA_CONTA: Record<FichaDoChamado['situacaoDaConta'], { texto: string; classe: string }> = {
  ATIVA: { texto: 'CONTA ATIVA', classe: 'ok' },
  SUSPENSA: { texto: 'CONTA SUSPENSA', classe: 'sus' },
  BANIDA: { texto: 'CONTA BANIDA', classe: 'ban' },
  APAGADA: { texto: 'CONTA APAGADA', classe: 'ban' },
}

export const etiquetaDaContaDoChamado = (s: FichaDoChamado['situacaoDaConta']) => SITUACAO_DA_CONTA[s]

const TITULO_DO_LIGADO: Record<Ligado['tipo'], string> = {
  PARTIDA: 'A PARTIDA DO CHAMADO',
  CAMPEONATO: 'O CAMPEONATO DO CHAMADO',
  CONTA: 'A CONTA DO CHAMADO',
}

export const tituloDoLigado = (l: Ligado) => TITULO_DO_LIGADO[l.tipo]
