import { del, get, post, put } from '../../core/api/http.ts'

export type Esporte = 'FUTEBOL' | 'VOLEI' | 'FUTEVOLEI' | 'BEACH_TENNIS'

export type Janela = { diaDaSemana: number; abre: string; fecha: string }

export type Quadra = {
  id: string
  localId: string
  nome: string
  esportes: Esporte[]
  duracaoMinutos: number
  valorHoraCentavos: number | null
  grade: Janela[]
  ativa: boolean
}

export type Local = { id: string; nome: string; endereco: string; latitude: number; longitude: number; quadras: Quadra[] }

export const entrar = (email: string, senha: string) => post<{ token?: unknown } | null>('/auth/login', { email, senha })

export const sair = () => post<void>('/auth/logout', {})

export const meusLocais = (sinal?: AbortSignal) => get<Local[]>('/locais/meus', sinal)

export type LocalInformado = { nome: string; endereco: string; latitude: number; longitude: number }

export type QuadraInformada = {
  nome: string
  esportes: Esporte[]
  duracaoMinutos: number
  valorHoraCentavos: number | null
  grade: Janela[]
}

export const criarLocal = (local: LocalInformado) => post<unknown>('/locais', local)

export const editarLocal = (localId: string, local: LocalInformado) => put<unknown>(`/locais/${localId}`, local)

export const criarQuadra = (localId: string, quadra: QuadraInformada) =>
  post<unknown>(`/locais/${localId}/quadras`, quadra)

export const editarQuadra = (localId: string, quadraId: string, quadra: QuadraInformada) =>
  put<unknown>(`/locais/${localId}/quadras/${quadraId}`, quadra)

export type Pessoa = { userId: string; nome: string | null; sobrenome: string | null; arroba: string | null }

export type ReservaNaAgenda = {
  id: string
  inicio: string
  fim: string
  origem: 'PARTIDA' | 'JOGO'
  partidaId: string | null
  jogoId: string | null
  reservadoPor: Pessoa
  criadaEm: string
  canceladaEm: string | null
  canceladaPor: 'ORGANIZADOR' | 'DONO' | 'TROCA' | null
  motivo: string | null
}

/** Com cliente, é uma reserva feita fora do app (telefone, balcão). */
export type Bloqueio = { id: string; inicio: string; fim: string; motivo: string | null; cliente: string | null }

export type AgendaDaQuadra = { quadraId: string; reservas: ReservaNaAgenda[]; bloqueios: Bloqueio[] }

export const agendaDoDia = (localId: string, dia: string, sinal?: AbortSignal) =>
  get<{ quadras?: AgendaDaQuadra[] } | null>(`/locais/${localId}/agenda?de=${dia}&dias=1`, sinal)

export const ativarQuadra = (localId: string, quadraId: string, ativa: boolean) =>
  put<unknown>(`/locais/${localId}/quadras/${quadraId}/ativa`, { ativa })

export type BloqueioInformado = { inicio: string; fim: string; motivo: string | null; cliente: string | null }

export const bloquear = (quadraId: string, bloqueio: BloqueioInformado) =>
  post<unknown>(`/quadras/${quadraId}/bloqueios`, bloqueio)

export const desbloquear = (quadraId: string, bloqueioId: string) => del(`/quadras/${quadraId}/bloqueios/${bloqueioId}`)

export const cancelarReserva = (reservaId: string, motivo: string | null) =>
  post<unknown>(`/reservas/${reservaId}/cancelamento`, { motivo })
