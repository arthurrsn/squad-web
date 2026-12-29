// As 8 cores dos times no app (cor_do_time.dart + o branco) e alguns dos 18 ícones do desafio (cara_do_time.dart),
// em desenho cheio de 24x24, para os times de exemplo da prévia do app.
const ICONES = {
  FOGO: 'M13.5.67s.74 2.65.74 4.8c0 2.06-1.35 3.73-3.41 3.73-2.07 0-3.63-1.67-3.63-3.73l.03-.36C5.21 7.51 4 10.62 4 14c0 4.42 3.58 8 8 8s8-3.58 8-8C20 8.61 17.41 3.8 13.5.67zM11.71 19c-1.78 0-3.22-1.4-3.22-3.14 0-1.62 1.05-2.76 2.81-3.12 1.77-.36 3.6-1.21 4.62-2.58.39 1.29.59 2.65.59 4.04 0 2.65-2.15 4.8-4.8 4.8z',
  RAIO: 'M11 21h-1l1-7H7.5c-.58 0-.57-.32-.38-.66.19-.34.05-.08.07-.12C8.48 10.94 10.42 7.54 13 3h1l-1 7h3.5c.49 0 .56.33.47.51l-.07.15C12.96 17.55 11 21 11 21z',
  PATA: 'M4.5 11.5a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm5-4a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm5 0a2 2 0 1 0 0-4 2 2 0 0 0 0 4zm5 4a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM12 11c-3 0-6 4-6 7 0 1.7 1.3 3 3 3 1 0 2-.5 3-.5s2 .5 3 .5c1.7 0 3-1.3 3-3 0-3-3-7-6-7z',
  ESTRELA: 'M12 17.27 18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z',
  LUA: 'M12 3a9 9 0 1 0 9 9c0-.46-.04-.92-.1-1.36a5.389 5.389 0 0 1-4.4 2.26 5.403 5.403 0 0 1-3.14-9.8c-.44-.06-.9-.1-1.36-.1z',
  ESCUDO: 'M12 1 3 5v6c0 5.55 3.84 10.74 9 12 5.16-1.26 9-6.45 9-12V5l-9-4z',
  DIAMANTE: 'M19 3H5L2 9l10 12L22 9l-3-6z',
} as const

export type TimeDeExemplo = { cor: string; icone: string; escuro: boolean; claro: boolean }

/** Na ordem em que o desafio oferece as cores; o preto ganha borda e o branco, texto preto. */
export const TIMES_DE_EXEMPLO: readonly TimeDeExemplo[] = [
  { cor: '#F97316', icone: ICONES.FOGO, escuro: false, claro: false },
  { cor: '#3B82F6', icone: ICONES.RAIO, escuro: false, claro: false },
  { cor: '#EF4444', icone: ICONES.PATA, escuro: false, claro: false },
  { cor: '#FBBF24', icone: ICONES.ESTRELA, escuro: false, claro: false },
  { cor: '#111111', icone: ICONES.LUA, escuro: true, claro: false },
  { cor: '#22C55E', icone: ICONES.ESCUDO, escuro: false, claro: false },
  { cor: '#A855F7', icone: ICONES.DIAMANTE, escuro: false, claro: false },
  { cor: '#FFFFFF', icone: ICONES.FOGO, escuro: false, claro: true },
]
