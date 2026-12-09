import { del, get, post, put } from '../../core/api/http.ts'
import type { Alvo, Decisao } from './fila.ts'

export const entrar = (email: string, senha: string) => post<{ token?: unknown } | null>('/auth/login', { email, senha })

export const sair = () => post<void>('/auth/logout', {})

/** Manda o código de entrada para o e-mail da conta; 403 SO_EQUIPE para quem não é da equipe. */
export const pedirEntrada = () => post<unknown>('/admin/entrada', {})

export const confirmarEntrada = (codigo: string) => post<void>('/admin/entrada/confirmacao', { codigo })

export const meuPerfil = () => get<unknown>('/profiles/me')

export const buscarResumo = (sinal?: AbortSignal) => get<unknown>('/admin/resumo', sinal)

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

/** Manda para o meu e-mail o código que confirma uma ação de equipe. */
export const pedirCodigoDaEquipe = () => post<unknown>('/admin/confirmacao', {})

export type NivelDaEquipe = 'MEMBRO_EQUIPE' | 'ADMIN'

export const adicionarAEquipe = (userId: string, nivel: NivelDaEquipe, arroba: string, codigo: string) =>
  post<void>(conta(userId, 'equipe'), { nivel, arroba, codigo })

export const mudarNivel = (userId: string, nivel: NivelDaEquipe, arroba: string, codigo: string) =>
  put<void>(conta(userId, 'equipe'), { nivel, arroba, codigo })

export const tirarDaEquipe = (userId: string, porque: string) => del(conta(userId, 'equipe'), { porque })
