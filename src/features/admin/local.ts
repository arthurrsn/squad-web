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

/** GET /admin/lugares/resolver: o endereço escolhido com o ponto, para o pino cair no lugar sozinho. */
/**
 * Se o local tem nome próprio (FTM Beach Sports) ou é só um endereço. Sem nome, a busca põe a rua e o número no lugar
 * do nome, e o endereço começa com esse nome.
 */
export function temNomeProprio(l: { localNome: string; endereco: string }): boolean {
  const nome = l.localNome.trim()
  return nome !== '' && !l.endereco.trim().startsWith(nome)
}

export function lerEnderecoDoPonto(corpo: unknown): string | null {
  return texto(objeto(corpo)?.endereco)?.trim() || null
}

export function lerLugarResolvido(corpo: unknown): { endereco: string; latitude: number; longitude: number } | null {
  const o = objeto(corpo)
  const endereco = texto(o?.endereco)
  const latitude = numero(o?.latitude)
  const longitude = numero(o?.longitude)
  return endereco && latitude !== null && longitude !== null ? { endereco, latitude, longitude } : null
}

/** O zoom com que o mapa da aba Dados abre (a quadra e as ruas em volta) e até onde a equipe aproxima ou afasta. */
export const ZOOM_DO_MAPA = 16
export const ZOOM_MIN = 11
export const ZOOM_MAX = 19
const LADO = 256

/** Do ponto para o pixel no mapa do mundo (Web Mercator, o mesmo dos ladrilhos do OpenStreetMap). */
export function paraPixel(latitude: number, longitude: number, zoom = ZOOM_DO_MAPA): { x: number; y: number } {
  const n = LADO * 2 ** zoom
  const s = Math.sin((Math.max(-85, Math.min(85, latitude)) * Math.PI) / 180)
  return { x: ((longitude + 180) / 360) * n, y: (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * n }
}

function doPixel(x: number, y: number, zoom = ZOOM_DO_MAPA): { latitude: number; longitude: number } {
  const n = LADO * 2 ** zoom
  return { latitude: (Math.atan(Math.sinh(Math.PI * (1 - (2 * y) / n))) * 180) / Math.PI, longitude: (x / n) * 360 - 180 }
}

/** Arrastar o pino {@code dx}, {@code dy} pixels (para a direita e para baixo) no mapa muda o ponto. */
export function moverPino(latitude: number, longitude: number, dx: number, dy: number, zoom = ZOOM_DO_MAPA): { latitude: number; longitude: number } {
  const p = paraPixel(latitude, longitude, zoom)
  const novo = doPixel(p.x + dx, p.y + dy, zoom)
  const arred = (n: number) => Math.round(n * 1e6) / 1e6
  return { latitude: arred(Math.max(-85, Math.min(85, novo.latitude))), longitude: arred(Math.max(-180, Math.min(180, novo.longitude))) }
}

/** Os ladrilhos em volta do ponto, com a posição de cada um a partir do centro do mapa (onde fica o pino). */
export function ladrilhos(latitude: number, longitude: number, zoom = ZOOM_DO_MAPA): { chave: string; url: string; x: number; y: number }[] {
  const c = paraPixel(latitude, longitude, zoom)
  const n = 2 ** zoom
  const tx = Math.floor(c.x / LADO)
  const ty = Math.floor(c.y / LADO)
  const lista: { chave: string; url: string; x: number; y: number }[] = []
  for (let i = -4; i <= 4; i++) {
    for (let j = -2; j <= 2; j++) {
      const x = tx + i
      const y = ty + j
      if (y < 0 || y >= n) continue
      lista.push({
        chave: `${zoom}-${x}-${y}`,
        url: `https://tile.openstreetmap.org/${zoom}/${((x % n) + n) % n}/${y}.png`,
        x: Math.round(x * LADO - c.x),
        y: Math.round(y * LADO - c.y),
      })
    }
  }
  return lista
}

/** "Aparece no Explorar para quem joga futebol até 15 km daqui". */
export const fraseDoExplorar = (esporte: string, raioKm: number) =>
  `Aparece no Explorar para quem joga ${esporte.toLowerCase()} até ${String(Math.round(raioKm * 10) / 10).replace('.', ',')} km daqui`

/**
 * O link do "Conferir no Google Maps": busca pelo nome do lugar junto do endereço, para o Google abrir a ficha do
 * próprio lugar. Só o endereço não basta: a numeração do OpenStreetMap não bate com a do Google, e o número cai em
 * outro quarteirão. Sem nome nem endereço, cai na coordenada.
 */
export function linkDoLugar(nome: string, endereco: string, latitude: number, longitude: number): string {
  const busca = [nome.trim(), endereco.trim()].filter(Boolean).join(', ')
  return busca
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(busca)}`
    : `https://www.google.com/maps?q=${latitude},${longitude}`
}
