import { ApiError } from '../../core/api/http.ts'

export type Alvo = 'PERFIL' | 'PARTIDA' | 'CAMPEONATO' | 'TIME' | 'POST' | 'COMENTARIO'

export type Autor = { nome: string | null; sobrenome: string | null; arroba: string | null; fotoUrl: string | null }

/** {@code contestacao}: quem escreveu pediu revisão de uma decisão da equipe, e o comentário é esse pedido. */
export type Denuncia = { motivo: string; comentario: string | null; criadaEm: string; contestacao: boolean }

export type Cartao = {
  alvo: Alvo
  alvoId: string
  titulo: string | null
  autor: Autor
  copia: Record<string, string | null>
  /** Só as mais recentes (e a contestação): num alvo viral o backend não manda todas. */
  denuncias: Denuncia[]
  /** As contagens são de todas as abertas, sem a contestação. */
  abertas: number
  porMotivo: Record<string, number>
  desde: string | null
  /** Campeonato oficial: tirá-lo do ar é cancelá-lo, e isso é só de administrador e Dono. */
  daSquad: boolean
}

export type Decisao = 'arquivar' | 'sensivel' | 'reduzir' | 'remover' | 'desfazer'

/** O mesmo limite do backend (DenunciaService): com 3 denúncias abertas, o post sai do feed até a decisão. */
const DENUNCIAS_PARA_SAIR_DO_FEED = 3

export const AJUDA_FORA_DO_FEED = '3 denúncias: o post saiu do feed até a decisão. Arquivar devolve.'

/** O mesmo limite de alvos por vez do backend (ModeracaoService). */
export const ALVOS_POR_VEZ = 50

export const SEM_SERVIDOR = 'Não deu pra falar com o servidor. Confere a conexão e tenta de novo.'

const ALVOS: Record<Alvo, string> = {
  PERFIL: 'Perfil',
  PARTIDA: 'Partida',
  CAMPEONATO: 'Campeonato',
  TIME: 'Time',
  POST: 'Post',
  COMENTARIO: 'Comentário',
}

const MOTIVOS: Record<string, string> = {
  OFENSA: 'Ofensa ou assédio',
  GOLPE: 'Golpe ou cobrança suspeita',
  PERFIL_FALSO: 'Perfil falso',
  NAO_EXISTE: 'Partida ou campeonato que não existe',
  MENOR_DE_IDADE: 'Menor de idade',
  CONTEUDO_IMPROPRIO: 'Conteúdo sexual ou violento',
  OUTRO: 'Outro',
}

const CAMPOS: Record<string, string> = {
  nome: 'Nome',
  sobrenome: 'Sobrenome',
  arroba: 'Arroba',
  bio: 'Bio',
  foto: 'Foto',
  localNome: 'Local',
  observacao: 'Observação',
  pagamento: 'Pagamento',
  regulamento: 'Regulamento',
  campeonato: 'Campeonato',
  legenda: 'Legenda',
  texto: 'Comentário',
}

const REMOVER: Record<Alvo, string> = {
  PERFIL: 'A bio e a foto saem do perfil. O nome e o @ continuam.',
  PARTIDA:
    'Se a partida ainda não começou, ela é cancelada, a quadra é liberada e quem está nela é avisado. Se já passou, ' +
    'o nome, a observação e o pagamento saem, e o local vira "Local removido pela equipe".',
  CAMPEONATO:
    'Se o campeonato está em inscrições ou em andamento, o campeonato é cancelado, as quadras dos jogos futuros são liberadas ' +
    'e todos são avisados. Se já terminou, o nome e o local viram "removido pela equipe" e o regulamento sai.',
  TIME: 'Nas inscrições, o time sai do campeonato. Depois do sorteio, o nome vira "Time" com um número.',
  POST:
    'O post e as fotos são apagados, e quem postou recebe uma advertência. Três advertências em 90 dias suspendem a ' +
    'conta por 7 dias.',
  COMENTARIO: 'O comentário é apagado do post.',
}

const CONFIRMACOES: Record<Exclude<Decisao, 'remover'>, string> = {
  arquivar: 'As denúncias saem da fila e nada muda no conteúdo.',
  sensivel:
    'O post ganha o rótulo de conteúdo sensível, fica fora do feed e aparece coberto no perfil, com "Ver mesmo ' +
    'assim".',
  reduzir: 'O post continua no perfil, mas fica fora do feed de vez.',
  desfazer:
    'O post volta a ser como antes da decisão e a advertência de quem postou, se houver, sai. Um post removido não volta: ' +
    'só a advertência sai.',
}

const ROTULOS: Record<Decisao, { botao: string; confirmar: string; enviando: string }> = {
  arquivar: { botao: 'Arquivar', confirmar: 'Confirmar arquivamento', enviando: 'Arquivando…' },
  sensivel: { botao: 'Marcar sensível', confirmar: 'Confirmar: marcar sensível', enviando: 'Marcando…' },
  reduzir: { botao: 'Reduzir', confirmar: 'Confirmar: reduzir', enviando: 'Reduzindo…' },
  remover: { botao: 'Remover', confirmar: 'Confirmar remoção', enviando: 'Removendo…' },
  desfazer: { botao: 'Desfazer decisão', confirmar: 'Confirmar: desfazer decisão', enviando: 'Desfazendo…' },
}

const texto = (valor: unknown): string | null => (typeof valor === 'string' ? valor : null)

function lerCartao(item: unknown): Cartao | null {
  if (!item || typeof item !== 'object') return null
  const c = item as Record<string, unknown>
  const alvo = texto(c.alvo)
  const alvoId = texto(c.alvoId)
  if (!alvo || !(alvo in ALVOS) || !alvoId) return null
  const autor = (c.autor && typeof c.autor === 'object' ? c.autor : {}) as Record<string, unknown>
  const copia: Record<string, string | null> = {}
  if (c.copia && typeof c.copia === 'object') {
    for (const [chave, valor] of Object.entries(c.copia)) copia[chave] = texto(valor)
  }
  const denuncias: Denuncia[] = []
  for (const d of Array.isArray(c.denuncias) ? c.denuncias : []) {
    const denuncia = (d && typeof d === 'object' ? d : {}) as Record<string, unknown>
    const motivo = texto(denuncia.motivo)
    const criadaEm = texto(denuncia.criadaEm)
    if (motivo && criadaEm) {
      denuncias.push({ motivo, comentario: texto(denuncia.comentario), criadaEm, contestacao: denuncia.contestacao === true })
    }
  }
  const novas = denuncias.filter((d) => !d.contestacao)
  // Sem as contagens (backend antigo), conta o que veio na lista.
  const porMotivo: Record<string, number> = {}
  if (c.porMotivo && typeof c.porMotivo === 'object') {
    for (const [motivo, vezes] of Object.entries(c.porMotivo)) if (typeof vezes === 'number') porMotivo[motivo] = vezes
  } else {
    for (const d of novas) porMotivo[d.motivo] = (porMotivo[d.motivo] ?? 0) + 1
  }
  return {
    alvo: alvo as Alvo,
    alvoId,
    titulo: texto(c.titulo),
    autor: {
      nome: texto(autor.nome),
      sobrenome: texto(autor.sobrenome),
      arroba: texto(autor.arroba),
      fotoUrl: texto(autor.fotoUrl),
    },
    copia,
    denuncias,
    abertas: typeof c.abertas === 'number' ? c.abertas : novas.length,
    porMotivo,
    desde: texto(c.desde) ?? denuncias.map((d) => d.criadaEm).sort()[0] ?? null,
    daSquad: c.daSquad === true,
  }
}

/** A resposta de GET /admin/denuncias, sem confiar no formato: o que não dá para mostrar fica de fora. */
export function lerFila(corpo: unknown): Cartao[] {
  const alvos = corpo && typeof corpo === 'object' ? (corpo as { alvos?: unknown }).alvos : undefined
  if (!Array.isArray(alvos)) return []
  return alvos.map(lerCartao).filter((c): c is Cartao => c !== null)
}

export function tituloDaFila(cartoes: Cartao[]): string {
  const total = cartoes.reduce((soma, c) => soma + c.abertas, 0)
  return `Denúncias abertas (${total}${cartoes.length >= ALVOS_POR_VEZ ? '+' : ''})`
}

/** Os motivos de todas as abertas, do que mais aparece para o que menos aparece. */
export function motivosContados(cartao: Cartao): { motivo: string; vezes: number }[] {
  return Object.entries(cartao.porMotivo)
    .map(([motivo, vezes]) => ({ motivo, vezes }))
    .sort((a, b) => b.vezes - a.vezes)
}

/** Quando o backend cortou a lista, diz de onde vêm os comentários. */
export function avisoDoCorte(cartao: Cartao): string | null {
  const mostradas = denunciasNovas(cartao).length
  return cartao.abertas > mostradas ? `Comentários das ${mostradas} mais recentes de ${cartao.abertas}.` : null
}

export function tipoDoAlvo(alvo: Alvo): string {
  return ALVOS[alvo]
}

export function tituloDoCartao(cartao: Cartao): string {
  const titulo = cartao.titulo?.trim() || 'Sem nome'
  const arroba = cartao.alvo === 'PERFIL' ? cartao.copia.arroba : null
  return arroba ? `${titulo} · @${arroba}` : titulo
}

export function nomeDoAutor(autor: Autor): string {
  const nome = [autor.nome, autor.sobrenome].filter(Boolean).join(' ')
  if (!nome) return 'Conta apagada'
  return autor.arroba ? `${nome} (@${autor.arroba})` : nome
}

/** Os textos da cópia na ordem que o backend mandou, sem os vazios e sem a foto, que aparece como imagem. */
export function textosDaCopia(copia: Record<string, string | null>): { rotulo: string; valor: string }[] {
  return Object.entries(copia)
    .filter((par): par is [string, string] => par[0] !== 'foto' && !!par[1]?.trim())
    .map(([chave, valor]) => ({ rotulo: CAMPOS[chave] ?? chave, valor }))
}

/** Só endereço http(s) vira imagem. */
export function fotoDaCopia(copia: Record<string, string | null>): string | null {
  const foto = copia.foto
  return foto && /^https?:\/\//.test(foto) ? foto : null
}

export function rotuloDoMotivo(motivo: string): string {
  return MOTIVOS[motivo] ?? motivo
}

const formatoDaData = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  hour: '2-digit',
  minute: '2-digit',
})

export function quando(instante: string): string {
  const data = new Date(instante)
  if (Number.isNaN(data.getTime())) return ''
  return formatoDaData.format(data).replace(', ', ' às ')
}

export function textoDaConfirmacao(decisao: Decisao, alvo: Alvo): string {
  return decisao === 'remover' ? REMOVER[alvo] : CONFIRMACOES[decisao]
}

export function rotuloDaDecisao(decisao: Decisao): string {
  return ROTULOS[decisao].botao
}

export function rotuloDoConfirmar(decisao: Decisao, enviando: boolean): string {
  return enviando ? ROTULOS[decisao].enviando : ROTULOS[decisao].confirmar
}

export function ehContestacao(cartao: Cartao): boolean {
  return cartao.denuncias.some((d) => d.contestacao)
}

/** As denúncias que não são o pedido de revisão do autor. */
export function denunciasNovas(cartao: Cartao): Denuncia[] {
  return cartao.denuncias.filter((d) => !d.contestacao)
}

/**
 * Manter a decisão contestada é arquivar: o backend não tem ação própria para isso. Se o post contestado recebeu
 * denúncias novas, a equipe também pode decidir sobre elas.
 */
export function decisoesDoCartao(cartao: Cartao, pune = true): Decisao[] {
  const contestacao = ehContestacao(cartao)
  if (contestacao && cartao.abertas === 0) return ['arquivar', 'desfazer']
  // O campeonato oficial só sai do ar pelo administrador ou Dono (o back recusa o membro com 403).
  const decisoes: Decisao[] =
    cartao.alvo === 'POST'
      ? ['arquivar', 'sensivel', 'reduzir', 'remover']
      : cartao.daSquad && !pune
        ? ['arquivar']
        : ['arquivar', 'remover']
  return contestacao ? [...decisoes, 'desfazer'] : decisoes
}

/** As contestações vão para uma seção própria no topo: têm prazo e mexem na advertência do autor. */
export function separarFila(cartoes: Cartao[]): { contestacoes: Cartao[]; denuncias: Cartao[] } {
  return {
    contestacoes: cartoes.filter(ehContestacao),
    denuncias: cartoes.filter((c) => !ehContestacao(c)),
  }
}

export function tituloDasContestacoes(contestacoes: Cartao[]): string {
  return `Contestações (${contestacoes.length})`
}

export function pedidoDaContestacao(cartao: Cartao): string | null {
  return cartao.denuncias.find((d) => d.contestacao)?.comentario?.trim() || null
}

export function foraDoFeed(cartao: Cartao): boolean {
  if (cartao.alvo !== 'POST') return false
  return cartao.abertas >= DENUNCIAS_PARA_SAIR_DO_FEED
}

export function etiquetasDoCartao(cartao: Cartao): string[] {
  const etiquetas = [tipoDoAlvo(cartao.alvo).toUpperCase()]
  if (foraDoFeed(cartao)) etiquetas.push('FORA DO FEED')
  if (ehContestacao(cartao)) etiquetas.push('CONTESTAÇÃO')
  return etiquetas
}

/** A fila manda só a primeira foto do post (a cópia guarda uma). */
export function fotosDoPost(copia: Record<string, string | null>): { url: string; alt: string }[] {
  const fotos = [fotoDaCopia(copia)].filter((f): f is string => f !== null)
  return fotos.map((url, i) => ({ url, alt: `Foto ${i + 1} de ${fotos.length} do post` }))
}

export function mensagemDoErro(e: unknown): string {
  if (!(e instanceof ApiError) || e.status >= 500) return SEM_SERVIDOR
  if (e.status === 429) return 'Muitas tentativas. Espera um pouco e tenta de novo.'
  const corpo = e.body as { mensagem?: unknown; campos?: Record<string, unknown> } | null
  // Na validação a mensagem geral é só "Dados inválidos.": o motivo de verdade vem no campo.
  const mensagem = (corpo?.mensagem === 'Dados inválidos.' && Object.values(corpo.campos ?? {})[0]) || corpo?.mensagem
  return typeof mensagem === 'string' && mensagem ? mensagem : 'Algo deu errado. Tenta de novo.'
}
