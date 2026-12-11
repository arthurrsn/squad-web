import { del, get, post, put } from '../../core/api/http.ts'
import type { Assunto, Filtro } from './regrasDoChamado.ts'
import type { Alvo, Decisao } from './fila.ts'
import type { Envio } from './regrasDosKits.ts'
import { objeto, texto, url } from './ler.ts'

export const entrar = (email: string, senha: string) => post<{ token?: unknown } | null>('/auth/login', { email, senha })

export const sair = () => post<void>('/auth/logout', {})

/** Manda o código de entrada para o e-mail da conta; 403 SO_EQUIPE para quem não é da equipe. */
export const pedirEntrada = () => post<unknown>('/admin/entrada', {})

export const confirmarEntrada = (codigo: string) => post<void>('/admin/entrada/confirmacao', { codigo })

export const meuPerfil = () => get<unknown>('/profiles/me')

export const buscarResumo = (sinal?: AbortSignal, pagina = 1) =>
  get<unknown>(pagina === 1 ? '/admin/resumo' : `/admin/resumo?pagina=${pagina}`, sinal)

export const buscarTudo = (q: string, sinal?: AbortSignal) =>
  get<unknown>(`/admin/busca?q=${encodeURIComponent(q)}`, sinal)

export const buscarFila = (sinal?: AbortSignal, conta?: string) =>
  get<unknown>(conta ? `/admin/denuncias?conta=${encodeURIComponent(conta)}` : '/admin/denuncias', sinal)

export const arquivar = (alvo: Alvo, alvoId: string) => post<void>('/admin/denuncias/arquivar', { alvo, alvoId })

export const remover = (alvo: Alvo, alvoId: string) => post<void>('/admin/denuncias/remover', { alvo, alvoId })

const sensivel = (alvo: Alvo, alvoId: string) => post<void>('/admin/denuncias/sensivel', { alvo, alvoId })

const reduzir = (alvo: Alvo, alvoId: string) => post<void>('/admin/denuncias/reduzir', { alvo, alvoId })

const desfazer = (alvo: Alvo, alvoId: string) => post<void>('/admin/denuncias/desfazer', { alvo, alvoId })

export const decidir: Record<Decisao, (alvo: Alvo, alvoId: string) => Promise<void>> = {
  arquivar,
  sensivel,
  reduzir,
  remover,
  desfazer,
}

export const suspenderPelaFila = (alvo: Alvo, alvoId: string, dias: number, motivo: string, nota: string | null) =>
  post<void>('/admin/denuncias/suspender', { alvo, alvoId, dias, motivo, nota })

export const banirPelaFila = (alvo: Alvo, alvoId: string, motivo: string, nota: string | null) =>
  post<void>('/admin/denuncias/banir', { alvo, alvoId, motivo, nota })

export const buscarContas = (busca: string, sinal?: AbortSignal) =>
  get<unknown>(`/admin/contas?busca=${encodeURIComponent(busca)}`, sinal)

export const buscarFicha = (userId: string, sinal?: AbortSignal) =>
  get<unknown>(`/admin/contas/${encodeURIComponent(userId)}`, sinal)

const conta = (userId: string, resto: string) => `/admin/contas/${encodeURIComponent(userId)}/${resto}`

export const suspender = (userId: string, dias: number, motivo: string, nota: string | null) =>
  post<void>(conta(userId, 'suspensao'), { dias, motivo, nota })

export const encerrarSuspensao = (userId: string) => del(conta(userId, 'suspensao'))

export const banir = (userId: string, motivo: string, nota: string | null) =>
  post<void>(conta(userId, 'banimento'), { motivo, nota })

export const liberarEmail = (userId: string, porque: string) => del(conta(userId, 'banimento'), { porque })

export const tornarDonoDeQuadra = (userId: string) => post<void>(conta(userId, 'dono-de-quadra'), {})

export const tirarDonoDeQuadra = (userId: string, porque: string) => del(conta(userId, 'dono-de-quadra'), { porque })

const chamado = (id: string, resto = '') => `/admin/chamados/${encodeURIComponent(id)}${resto}`

export const buscarChamados = (filtro: Filtro, tamanho: number, sinal?: AbortSignal) => {
  const q = new URLSearchParams({ pagina: String(filtro.pagina), tamanho: String(tamanho) })
  if (filtro.situacao) q.set('situacao', filtro.situacao)
  if (filtro.responsavel) q.set('responsavel', filtro.responsavel)
  if (filtro.ordem) q.set('ordem', filtro.ordem)
  if (filtro.busca) q.set('busca', filtro.busca)
  return get<unknown>(`/admin/chamados?${q}`, sinal)
}

export const buscarChamado = (id: string, sinal?: AbortSignal) => get<unknown>(chamado(id), sinal)

export const responderChamado = (id: string, texto: string, fotoChaves: string[], depoisDe: string | null) =>
  post<unknown>(chamado(id, '/mensagens'), { texto, fotoChaves, depoisDe })

export const anotarChamado = (id: string, texto: string) => post<unknown>(chamado(id, '/notas'), { texto })

export const mudarResponsavel = (id: string, userId: string | null) => put<void>(chamado(id, '/responsavel'), { userId })

export const mudarAssunto = (id: string, assunto: Assunto) => put<void>(chamado(id, '/assunto'), { assunto })

export const resolverChamado = (id: string) => post<void>(chamado(id, '/resolucao'), {})

export const denunciarPeloChamado = (id: string, alvo: string, alvoId: string, motivo: string) =>
  post<unknown>(chamado(id, '/denuncia'), { alvo, alvoId, motivo })

const ENVIO_TIMEOUT_MS = 30_000

/**
 * O anexo vai direto ao armazenamento pelo link assinado (o mesmo envio dos prints do app); a mensagem leva só a chave,
 * e o backend confere, regrava sem metadados e guarda privado.
 */
export async function enviarAnexo(arquivo: File): Promise<string> {
  const e = objeto(await post<unknown>('/chamados/fotos/envio', { tipo: arquivo.type, tamanho: arquivo.size }))
  const chave = texto(e?.chave)
  const destino = url(e?.url)
  if (!chave || !destino) throw new Error('Envio sem link')
  const cabecalhos = objeto(e?.cabecalhos) ?? {}
  const headers: Record<string, string> = { 'Content-Type': arquivo.type }
  for (const [k, v] of Object.entries(cabecalhos)) if (typeof v === 'string') headers[k] = v
  const res = await fetch(destino, { method: 'PUT', headers, body: arquivo, signal: AbortSignal.timeout(ENVIO_TIMEOUT_MS) })
  if (!res.ok) throw new Error(`Envio recusado: ${res.status}`)
  return chave
}

/** Manda para o meu e-mail o código que confirma uma ação de equipe. */
export const pedirCodigoDaEquipe = () => post<unknown>('/admin/confirmacao', {})

export type NivelDaEquipe = 'MEMBRO_EQUIPE' | 'ADMIN'

export const adicionarAEquipe = (userId: string, nivel: NivelDaEquipe, arroba: string, codigo: string) =>
  post<void>(conta(userId, 'equipe'), { nivel, arroba, codigo })

export const mudarNivel = (userId: string, nivel: NivelDaEquipe, arroba: string, codigo: string) =>
  put<void>(conta(userId, 'equipe'), { nivel, arroba, codigo })

export const tirarDaEquipe = (userId: string, porque: string) => del(conta(userId, 'equipe'), { porque })

export const buscarKits = (situacao: string | null, busca: string, pasta: string | null, pagina: number, tamanho: number, sinal?: AbortSignal) => {
  const q = new URLSearchParams({ pagina: String(pagina), tamanho: String(tamanho) })
  if (situacao) q.set('situacao', situacao)
  if (busca) q.set('busca', busca)
  if (pasta) q.set('pasta', pasta)
  return get<unknown>(`/admin/kits?${q}`, sinal)
}

const kit = (id: string) => `/admin/kits/${encodeURIComponent(id)}`

export const buscarKit = (id: string, sinal?: AbortSignal) => get<unknown>(kit(id), sinal)

export const criarKit = (corpo: unknown) => post<unknown>('/admin/kits', corpo)

export const salvarKit = (id: string, corpo: unknown) => put<unknown>(kit(id), corpo)

export const duplicarKit = (id: string) => post<unknown>(`${kit(id)}/duplicar`, {})

export const moverKitParaPasta = (id: string, pasta: string | null) => put<void>(`${kit(id)}/pasta`, { pasta })

export const pedirEnvioDeArte = (uso: string, tipo: string, tamanho: number) =>
  post<unknown>('/admin/artes/envio', { uso, tipo, tamanho })

export const buscarFontes = (sinal?: AbortSignal) => get<unknown>('/admin/fontes', sinal)

export const pedirEnvioDeFonte = (tamanho: number) => post<unknown>('/admin/fontes/envio', { tamanho })

export const criarFonte = (chave: string, nome: string, origem: string, licenca: string, licencaPermiteApp: boolean) =>
  post<unknown>('/admin/fontes', { chave, nome, origem, licenca, licencaPermiteApp })

export const apagarFonte = (id: string) => del(`/admin/fontes/${encodeURIComponent(id)}`)

/** O arquivo vai do navegador direto ao armazenamento, pelo link assinado que o servidor deu. */
export async function subirArquivo(envio: Envio, arquivo: Blob): Promise<void> {
  const res = await fetch(envio.url, {
    method: 'PUT',
    headers: envio.cabecalhos,
    body: arquivo,
    signal: AbortSignal.timeout(60_000),
  })
  if (!res.ok) throw new Error(`PUT ${res.status}`)
}

export type FiltroDosPosts = { situacao: string | null; busca: string; pagina: number; tamanho: number }

export function buscarPosts(f: FiltroDosPosts, sinal?: AbortSignal) {
  const q = new URLSearchParams({ pagina: String(f.pagina), tamanho: String(f.tamanho) })
  if (f.situacao) q.set('situacao', f.situacao)
  if (f.busca.trim()) q.set('busca', f.busca.trim())
  return get<unknown>(`/admin/posts-da-squad?${q}`, sinal)
}

export const criarPost = (corpo: unknown) => post<unknown>('/admin/posts-da-squad', corpo)

export const editarPost = (id: string, corpo: unknown) => put<void>(`/admin/posts-da-squad/${encodeURIComponent(id)}`, corpo)

/** Rascunho se apaga; post agendado ou no ar sai do ar. */
export const tirarPostDoAr = (id: string) => del(`/admin/posts-da-squad/${encodeURIComponent(id)}`)

export const excluirPost = (id: string) => post<void>(`/admin/posts-da-squad/${encodeURIComponent(id)}/exclusao`, {})

export const pedirEnvioDaArte = (tipo: string, tamanho: number) =>
  post<unknown>('/admin/artes/envio', { tipo, tamanho, uso: 'POST' })


/** As partidas abertas do app, para escolher o destino do botão do post. */
export const buscarPartidas = (sinal?: AbortSignal) => get<unknown>('/partidas', sinal)

// ---------- campeonatos da Squad ----------

export type FiltroDosCampeonatos = { situacao: string | null; busca: string; pagina: number; tamanho: number }

export function buscarCampeonatos(f: FiltroDosCampeonatos, sinal?: AbortSignal) {
  const q = new URLSearchParams({ pagina: String(f.pagina), tamanho: String(f.tamanho) })
  if (f.situacao) q.set('situacao', f.situacao)
  if (f.busca.trim()) q.set('busca', f.busca.trim())
  return get<unknown>(`/admin/campeonatos?${q}`, sinal)
}

const camp = (id: string, resto = '') => `/admin/campeonatos/${encodeURIComponent(id)}${resto}`

export const buscarCampeonato = (id: string, sinal?: AbortSignal) => get<unknown>(camp(id), sinal)

export const criarCampeonato = (corpo: unknown) => post<unknown>('/admin/campeonatos', corpo)

export const salvarDados = (id: string, corpo: unknown) => put<unknown>(camp(id, '/dados'), corpo)

export const salvarArte = (id: string, corpo: unknown) => put<unknown>(camp(id, '/arte'), corpo)

export const salvarPremio = (id: string, corpo: unknown) => put<unknown>(camp(id, '/premio'), corpo)

export const liberarPremio = (id: string) => post<unknown>(camp(id, '/premio/liberacao'), {})

export const salvarFeed = (id: string, corpo: unknown) => put<unknown>(camp(id, '/feed'), corpo)

export const mandarMelhoresMomentos = (id: string) => post<unknown>(camp(id, '/feed/melhores-momentos/envio'), {})

export const publicarCampeonato = (id: string) => post<unknown>(camp(id, '/publicacao'), {})

export const duplicarCampeonato = (id: string, nome: string, duplicarKits: boolean) =>
  post<unknown>(camp(id, '/duplicacao'), { nome, duplicarKits })

export const cancelarCampeonato = (id: string, motivo: string, mensagem: string) =>
  post<unknown>(camp(id, '/cancelamento'), { motivo, mensagem })

export const buscarPendencias = (id: string, sinal?: AbortSignal) => get<unknown>(camp(id, '/pendencias'), sinal)

export const buscarQuadras = (busca: string, sinal?: AbortSignal) =>
  get<unknown>(`/admin/quadras?busca=${encodeURIComponent(busca)}`, sinal)

/** O ponto do endereço escolhido, para o mapa do local do campeonato (só a equipe). */
export const resolverLugar = (id: string, sessao: string, sinal?: AbortSignal) =>
  get<unknown>(`/admin/lugares/resolver?id=${encodeURIComponent(id)}&sessao=${encodeURIComponent(sessao)}`, sinal)

/** O endereço onde cai o pino (busca reversa). */
export const enderecoDoPonto = (latitude: number, longitude: number, sinal?: AbortSignal) =>
  get<unknown>(`/admin/lugares/endereco?latitude=${latitude}&longitude=${longitude}`, sinal)

/** A busca de endereços do app; a sessão liga as buscas de uma digitação (BuscaDeLugares). */
export const buscarLugares = (q: string, sessao: string, sinal?: AbortSignal) =>
  get<unknown>(`/lugares?q=${encodeURIComponent(q)}&sessao=${encodeURIComponent(sessao)}`, sinal)

// Organizar usa as rotas do organizador: no campeonato oficial, a equipe passa como organizadora.
const org = (id: string, resto = '') => `/campeonatos/${encodeURIComponent(id)}${resto}`
const timeDo = (id: string, timeId: string, resto = '') => org(id, `/times/${encodeURIComponent(timeId)}${resto}`)
const jogoDo = (id: string, jogoId: string, resto = '') => org(id, `/jogos/${encodeURIComponent(jogoId)}${resto}`)

export const buscarDetalhe = (id: string, sinal?: AbortSignal) => get<unknown>(org(id), sinal)

export const buscarElenco = (id: string, timeId: string, sinal?: AbortSignal) => get<unknown>(timeDo(id, timeId), sinal)

export const aceitarTime = (id: string, timeId: string) => post<unknown>(timeDo(id, timeId, '/aceite'), {})

export const recusarTime = (id: string, timeId: string, motivo: string, mensagem: string, podeTentarDeNovo: boolean) =>
  post<unknown>(timeDo(id, timeId, '/recusa'), { motivo, mensagem, podeTentarDeNovo })

export const tirarTime = (id: string, timeId: string) => del(timeDo(id, timeId))

export const previaDoSorteio = (id: string) => get<unknown>(org(id, '/inicio/previa'))

export const confirmarSorteio = (id: string, semente: number) => post<unknown>(org(id, '/inicio'), { semente })

export const marcarJogo = (id: string, jogoId: string, inicio: string | null, localNome: string | null) =>
  put<unknown>(jogoDo(id, jogoId), { inicio, localNome })

export const lancarResultado = (id: string, jogoId: string, corpo: unknown) =>
  put<unknown>(jogoDo(id, jogoId, '/resultado'), corpo)
