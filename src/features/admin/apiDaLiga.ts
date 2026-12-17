import { get, post, put } from '../../core/api/http.ts'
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

export const buscarHistoricoDaLiga = (esporte: Esporte, cursor: string | null, sinal?: AbortSignal) =>
  get<unknown>(
    `/admin/liga/configuracao/historico?esporte=${esporte}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`,
    sinal,
  )
