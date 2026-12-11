import { paginasVisiveis } from './posts.ts'

type Props = { pagina: number; paginas: number; faixa: string; irPara: (n: number) => void }

/** As páginas embaixo da lista: números no desktop e no tablet, "Página 1 de 4" no celular. */
export function Paginacao({ pagina, paginas, faixa, irPara }: Props) {
  return (
    <nav className="pag" aria-label="Páginas">
      <span className="pag-f">{faixa}</span>
      <button type="button" className="pag-b" disabled={pagina <= 1} onClick={() => irPara(pagina - 1)} aria-label="Página anterior">‹</button>
      <span className="pag-n">
        {paginasVisiveis(pagina, paginas).map((n, i) =>
          n === '…' ? (
            <span key={`r${i}`} className="pag-r" aria-hidden="true">…</span>
          ) : (
            <button key={n} type="button" className="pag-b" aria-current={n === pagina ? 'page' : undefined} onClick={() => irPara(n)}>
              {n}
            </button>
          ),
        )}
      </span>
      <span className="pag-cel">Página {pagina} de {paginas}</span>
      <button type="button" className="pag-b" disabled={pagina >= paginas} onClick={() => irPara(pagina + 1)} aria-label="Próxima página">›</button>
    </nav>
  )
}
