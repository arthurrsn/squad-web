const TRACOS = {
  agenda: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  quadra: 'M3 5h18v14H3zM12 5v14M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6M3 9h3v6H3M21 9h-3v6h3',
  sair: 'M10 4H5v16h5M15 8l4 4-4 4M19 12H9',
  antes: 'm14 6-6 6 6 6',
  depois: 'm10 6 6 6-6 6',
  mais: 'M12 5v14M5 12h14',
  fechar: 'm6 6 12 12M18 6 6 18',
  editar: 'm4 20 1-4L16 5l3 3L8 19zM14 7l3 3',
  atualizar: 'M20 11a8 8 0 1 0-2 6M20 5v6h-6',
  feito: 'm5 12.5 4.5 4.5L19 7.5',
  lugar: 'M12 21s7-6 7-11a7 7 0 1 0-14 0c0 5 7 11 7 11M12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4',
} as const

export function Icone({ nome }: { nome: keyof typeof TRACOS }) {
  return (
    <svg className="ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <path d={TRACOS[nome]} />
    </svg>
  )
}
