import { del, get, post, put } from '../../core/api/http.ts'
import type { Esporte } from './liga.ts'

export const buscarConfigDaLiga = (esporte: Esporte, sinal?: AbortSignal) =>
  get<unknown>(`/admin/liga/configuracao?esporte=${esporte}`, sinal)

/** ADMIN e DONO; 400 vem com `campos` (o caminho do campo, ex.: "pesos.desafio"). */
export const salvarConfigDaLiga = (esporte: Esporte, corpo: unknown) =>
  put<unknown>(`/admin/liga/configuracao?esporte=${esporte}`, corpo)

export const buscarSuspeitas = (cursor: string | null, sinal?: AbortSignal) =>
  get<unknown>(`/admin/liga/suspeitas${cursor ? `?cursor=${encodeURIComponent(cursor)}` : ''}`, sinal)

/** ADMIN e DONO; responde 204. */
export const dispensarSuspeita = (id: string, motivo: string) =>
  post<unknown>(`/admin/liga/suspeitas/${encodeURIComponent(id)}/dispensa`, { motivo })

/** ADMIN e DONO; vira castigo de hoje. `pessoas` escolhe um lado do par. */
export const suspenderSuspeita = (id: string, corpo: unknown) =>
  post<unknown>(`/admin/liga/suspeitas/${encodeURIComponent(id)}/suspensao`, corpo)

const comCursor = (cursor: string | null, antes: string) =>
  cursor ? `${antes}${antes.includes('?') ? '&' : '?'}cursor=${encodeURIComponent(cursor)}` : antes

export const buscarContestacoes = (situacao: 'PARA_DECIDIR' | 'DECIDIDAS', cursor: string | null, sinal?: AbortSignal) =>
  get<unknown>(comCursor(cursor, `/admin/contestacoes?situacao=${situacao}`), sinal)

export const buscarContestacao = (id: string, sinal?: AbortSignal) =>
  get<unknown>(`/admin/contestacoes/${encodeURIComponent(id)}`, sinal)

/** ADMIN e DONO. Não toca na chave: só pontos da Liga e castigos. 409 `CONTESTACAO_DECIDIDA`. */
export const decidirContestacao = (id: string, vale: 'LANCADO' | 'CONTESTADO', porque: string) =>
  post<unknown>(`/admin/contestacoes/${encodeURIComponent(id)}/decisao`, { vale, porque })

export const buscarCastigos = (cursor: string | null, sinal?: AbortSignal) =>
  get<unknown>(comCursor(cursor, '/admin/castigos'), sinal)

/** ADMIN e DONO; responde 204. */
export const tirarCastigo = (id: string, motivo: string) =>
  del(`/admin/castigos/${encodeURIComponent(id)}`, { motivo })

export const buscarTemporadas = (cursor: string | null, sinal?: AbortSignal) =>
  get<unknown>(comCursor(cursor, '/admin/temporadas'), sinal)

export const buscarTemporada = (id: string, sinal?: AbortSignal) =>
  get<unknown>(`/admin/temporadas/${encodeURIComponent(id)}`, sinal)

/** A tabela da temporada aberta; 204 (corpo nulo) quando não há nenhuma aberta. */
export const buscarTabelaDaTemporada = (esporte: Esporte, sinal?: AbortSignal) =>
  get<unknown>(`/temporadas/atual?esporte=${esporte}`, sinal)

/** ADMIN e DONO. 400 por campo; 409 `TEMPORADA_NO_PERIODO`. */
export const criarTemporada = (corpo: unknown) => post<unknown>('/admin/temporadas', corpo)

/** ADMIN e DONO. Aberta: só `finalistas`, `premio` e `terminaEm`; fechada: 409 `JA_FECHADA`. */
export const editarTemporada = (id: string, corpo: unknown) =>
  put<unknown>(`/admin/temporadas/${encodeURIComponent(id)}`, corpo)

/** ADMIN e DONO; só antes de abrir (409 `JA_ABRIU`). Responde 204. */
export const excluirTemporada = (id: string) => del(`/admin/temporadas/${encodeURIComponent(id)}`)

/** ADMIN e DONO. 409 `ANTES_DO_FIM`, `JA_FECHADA`; 400 `confirmacao` diferente do nome. */
export const fecharTemporada = (id: string, confirmacao: string) =>
  post<unknown>(`/admin/temporadas/${encodeURIComponent(id)}/fechamento`, { confirmacao })

/** Os finalistas de cada esporte e o campeonato já ligado como final. */
export const buscarFinais = (id: string, sinal?: AbortSignal) =>
  get<unknown>(`/admin/temporadas/${encodeURIComponent(id)}/final`, sinal)

/** ADMIN e DONO. 409 `FINAL_NAO_ENCERRADA`, `FINAL_JA_LIGADA`. */
export const ligarFinal = (id: string, campeonatoId: string) =>
  put<unknown>(`/admin/temporadas/${encodeURIComponent(id)}/final`, { campeonatoId })

export const buscarHistoricoDaLiga = (esporte: Esporte, cursor: string | null, sinal?: AbortSignal) =>
  get<unknown>(
    `/admin/liga/configuracao/historico?esporte=${esporte}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`,
    sinal,
  )
