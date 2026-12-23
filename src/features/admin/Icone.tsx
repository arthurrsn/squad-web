// Os ícones de traço do desenho do painel (design-lab/painel-web/pagina/painel.js).
const PATHS = {
  inicio: 'M4 20V10l8-6 8 6v10h-5.5v-6h-5v6z',
  trofeu: 'M8 4h8v5a4 4 0 0 1-8 0zM8 6H4.5c0 3 1.5 4.5 3.7 4.8M16 6h3.5c0 3-1.5 4.5-3.7 4.8M12 13v4M8.5 20h7M9.5 17h5',
  feed: 'M7 4h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3zM8 9h8M8 13h8M8 17h5',
  chat: 'M4 5h16v11H9l-5 4zM8 9.5h8M8 12.5h5',
  bandeira: 'M5 21V4M5 4h11l-2 4 2 4H5',
  pessoa: 'M12 4.7a3.8 3.8 0 1 1 0 7.6 3.8 3.8 0 0 1 0-7.6zM4.5 20c.8-4 3.8-6 7.5-6s6.7 2 7.5 6z',
  escudo: 'M12 3.5 19 6v5.5c0 4.5-3 7.6-7 9-4-1.4-7-4.5-7-9V6z',
  megafone: 'M4 10v4h3l8 4V6L7 10zM18 9.5a3.5 3.5 0 0 1 0 5',
  coroa: 'M4 17l-1-9 5 4 4-7 4 7 5-4-1 9zM5 20h14',
  anuncio: 'M6 5h12a2.5 2.5 0 0 1 2.5 2.5v7A2.5 2.5 0 0 1 18 17H6a2.5 2.5 0 0 1-2.5-2.5v-7A2.5 2.5 0 0 1 6 5zM7.5 13.5l2-5 2 5M8.2 12h2.6M14.5 8.5v5h1.2a2.5 2.5 0 0 0 0-5zM9 20h6',
  busca: 'M10.5 4.5a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM15 15l5 5',
  dir: 'M9 5l7 7-7 7',
  ok: 'M5 12.5l4.5 4.5L19 7.5',
  x: 'M6 6l12 12M18 6 6 18',
  cadeado: 'M7 11h10a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2zM8 11V8a4 4 0 0 1 8 0v3',
  menu: 'M4 7h16M4 12h16M4 17h16',
  relogio: 'M12 3.5a8.5 8.5 0 1 1 0 17 8.5 8.5 0 0 1 0-17zM12 7.5V12l3 2',
  cal: 'M7 6h10a3 3 0 0 1 3 3v8a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V9a3 3 0 0 1 3-3zM4 11h16M8.5 3.5v4M15.5 3.5v4',
  casa: 'M4 20h16M6 20V9l6-4.5L18 9v11M10 20v-5h4v5',
  mais: 'M12 5v14M5 12h14',
  up: 'M12 16V5M7 9.5 12 5l5 4.5M5 19h14',
  enviar: 'M12 16V5M7.5 9.5 12 5l4.5 4.5M5 19h14',
  olho: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12zM12 9a3 3 0 1 1 0 6 3 3 0 0 1 0-6z',
  fonte: 'M4 20l6-16h4l6 16M7.5 14h9',
  clipe: 'M15.5 7.5 9 14a2 2 0 0 0 3 3l7-7a4 4 0 0 0-6-6l-7 7a6 6 0 0 0 8.5 8.5l5.5-5.5',
  volta: 'M15 5l-7 7 7 7',
  nota: 'M5 4h10l4 4v12H5zM15 4v4h4M8.5 12h7M8.5 15.5h5',
  grafico: 'M5 20V12M10 20V6M15 20V10M20 20V14',
  local: 'M12 21s-6-5.6-6-10.5a6 6 0 1 1 12 0C18 15.4 12 21 12 21zM12 8.5a2 2 0 1 1 0 4 2 2 0 0 1 0-4z',
  pasta:'M3.5 7a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2V17a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z',
} as const

export type NomeDoIcone = keyof typeof PATHS

export function Icone({ nome }: { nome: NomeDoIcone }) {
  return (
    <svg className="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={PATHS[nome]} />
    </svg>
  )
}
