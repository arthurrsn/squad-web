import { lista, numero, objeto, texto } from './ler.ts'

/** O local do campeonato na aba Dados: quadras da Squad, endereços da busca de lugares e o pino do mapa. */

export type QuadraAchada = { quadraId: string; nome: string; endereco: string; latitude: number; longitude: number }
export type LugarAchado = { id: string; titulo: string; descricao: string }

/** GET /admin/quadras: só quadra com coordenada entra. */
export function lerQuadras(corpo: unknown): QuadraAchada[] {
  return lista(corpo).flatMap((v): QuadraAchada[] => {
    const o = objeto(v)
    const quadraId = texto(o?.quadraId)
    const latitude = numero(o?.latitude)
    const longitude = numero(o?.longitude)
    if (!o || !quadraId || latitude === null || longitude === null) return []
    return [{ quadraId, nome: texto(o.nome) ?? 'Quadra', endereco: texto(o.endereco) ?? '', latitude, longitude }]
  })
}

/** GET /lugares: a sugestão não traz coordenada (o provedor só dá ao resolver). */
export function lerLugares(corpo: unknown): LugarAchado[] {
  return lista(corpo).flatMap((v): LugarAchado[] => {
    const o = objeto(v)
    const id = texto(o?.id)
    const titulo = texto(o?.titulo)
    return o && id && titulo ? [{ id, titulo, descricao: texto(o.descricao) ?? '' }] : []
  })
}

/** Metros por pixel do mapa da aba Dados: arrastar 100 px move o pino uns 400 m. */
export const METROS_POR_PIXEL = 4
const METROS_POR_GRAU = 111_320

/** Arrastar o pino {@code dx}, {@code dy} pixels (para a direita e para baixo) muda a coordenada. */
export function moverPino(latitude: number, longitude: number, dx: number, dy: number): { latitude: number; longitude: number } {
  const lat = latitude - (dy * METROS_POR_PIXEL) / METROS_POR_GRAU
  const cos = Math.max(0.01, Math.cos((latitude * Math.PI) / 180))
  const lng = longitude + (dx * METROS_POR_PIXEL) / (METROS_POR_GRAU * cos)
  const arred = (n: number) => Math.round(n * 1e6) / 1e6
  return { latitude: arred(Math.max(-90, Math.min(90, lat))), longitude: arred(Math.max(-180, Math.min(180, lng))) }
}

/** "Aparece no Explorar para quem joga futebol até 15 km daqui". */
export const fraseDoExplorar = (esporte: string, raioKm: number) =>
  `Aparece no Explorar para quem joga ${esporte.toLowerCase()} até ${String(Math.round(raioKm * 10) / 10).replace('.', ',')} km daqui`
