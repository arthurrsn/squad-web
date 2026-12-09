/** Leitura das respostas da API sem confiar no formato: o que não tem o tipo certo vira nulo ou lista vazia. */

export type Objeto = Record<string, unknown>

export const texto = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v : null)

export const numero = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null)

export const objeto = (v: unknown): Objeto | null =>
  v && typeof v === 'object' && !Array.isArray(v) ? (v as Objeto) : null

export const lista = (v: unknown): unknown[] => (Array.isArray(v) ? v : [])

/** Só endereço http(s) vira imagem. */
export const url = (v: unknown): string | null => {
  const t = texto(v)
  return t && /^https?:\/\//.test(t) ? t : null
}

/** Cor #RRGGBB, a regra do banco; o resto fica sem cor. */
export const cor = (v: unknown): string | null => {
  const t = texto(v)
  return t && /^#[0-9a-fA-F]{6}$/.test(t) ? t : null
}

/** Link interno do painel; o resto não vira link. */
export const linkDoPainel = (v: unknown): string | null => {
  const t = texto(v)
  return t && /^\/admin(\/|$|\?)/.test(t) ? t : null
}
