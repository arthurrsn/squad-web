import { get, put } from '../../core/api/http.ts'
import type { Esporte } from './liga.ts'

export const buscarConfigDaLiga = (esporte: Esporte, sinal?: AbortSignal) =>
  get<unknown>(`/admin/liga/configuracao?esporte=${esporte}`, sinal)

/** ADMIN e DONO; 400 vem com `campos` (o caminho do campo, ex.: "pesos.desafio"). */
export const salvarConfigDaLiga = (esporte: Esporte, corpo: unknown) =>
  put<unknown>(`/admin/liga/configuracao?esporte=${esporte}`, corpo)

export const buscarHistoricoDaLiga = (esporte: Esporte, cursor: string | null, sinal?: AbortSignal) =>
  get<unknown>(
    `/admin/liga/configuracao/historico?esporte=${esporte}${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`,
    sinal,
  )
