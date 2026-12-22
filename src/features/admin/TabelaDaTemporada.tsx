import { Fragment, useState } from 'react'
import { Avatar } from './Avatar'
import { ganhoEmTexto, nomeDoElo, POR_PAGINA, type Linha } from './dadosDaTemporada.ts'

type Props = { linhas: Linha[]; finalistas: number; minimoDeJogos: number; esporte: string }

/** A tabela do esporte: os Ídolos e depois por pontos, com a linha da final no N. As páginas são do que o servidor mandou (até 50). */
export function TabelaDaTemporada({ linhas, finalistas, minimoDeJogos, esporte }: Props) {
  const [pagina, setPagina] = useState(0)
  const paginas = Math.max(1, Math.ceil(linhas.length / POR_PAGINA))
  const atual = Math.min(pagina, paginas - 1)
  const visiveis = linhas.slice(atual * POR_PAGINA, (atual + 1) * POR_PAGINA)
  const ate = atual * POR_PAGINA + visiveis.length

  return (
    <section className="tp-tabela cx" aria-label="Tabela da temporada">
      <h2>Tabela da temporada <span>{esporte}</span></h2>
      {linhas.length === 0 ? (
        <p className="estado">Ninguém pontuou em ranqueada neste esporte desde a abertura.</p>
      ) : (
        <>
          <div className="tp-rolagem">
            <table>
              <thead>
                <tr>
                  <th scope="col">#</th><th scope="col">Pessoa</th><th scope="col">Elo agora</th><th scope="col">Jogos</th><th scope="col">Ganho</th><th scope="col">Pontos</th>
                </tr>
              </thead>
              <tbody>
                {visiveis.map((l) => {
                  const elo = nomeDoElo(l.elo)
                  return (
                    <Fragment key={l.userId}>
                      <tr className={l.posicao <= finalistas ? 'final' : undefined}>
                        <td className="tp-pos">{l.posicao}</td>
                        <th scope="row"><Avatar fotoUrl={l.fotoUrl} nome={l.nome} /> <span>{l.nome ?? 'Conta sem nome'}</span></th>
                        <td>{elo && l.elo !== null ? <b className={`tp-elo tp-e${l.elo}`}>{elo}</b> : <span className="tp-sem">Em colocação</span>}</td>
                        <td className={l.jogos < minimoDeJogos ? 'tp-sem' : undefined} title={l.jogos < minimoDeJogos ? `Menos de ${minimoDeJogos} jogos: só entra se sobrar vaga` : undefined}>{l.jogos}</td>
                        <td className="tp-sem">{ganhoEmTexto(l.ganho)}</td>
                        <td className="tp-ganho">{l.pontos}</td>
                      </tr>
                      {l.posicao === finalistas && l.posicao < linhas[linhas.length - 1].posicao && (
                        <tr className="tp-corte"><td colSpan={6}>LINHA DAS FINAIS · {finalistas} {finalistas === 1 ? 'VAGA' : 'VAGAS'}</td></tr>
                      )}
                    </Fragment>
                  )
                })}
              </tbody>
            </table>
          </div>
          <footer>
            <span>
              {atual * POR_PAGINA + 1}–{ate} de {linhas.length}
              {linhas.length >= 50 ? ' (a tabela mostra os 50 primeiros)' : ''} · Ídolos primeiro, depois por pontos. Com menos de {minimoDeJogos} jogos na temporada, só entra na final se sobrar vaga
            </span>
            {paginas > 1 && (
              <nav className="tp-pag" aria-label="Páginas da tabela">
                <button type="button" className="bt sm" onClick={() => setPagina(atual - 1)} disabled={atual === 0} aria-label="Página anterior">‹</button>
                {Array.from({ length: paginas }, (_, i) => (
                  <button key={i} type="button" className={i === atual ? 'bt sm on' : 'bt sm'} aria-current={i === atual ? 'page' : undefined} onClick={() => setPagina(i)}>{i + 1}</button>
                ))}
                <button type="button" className="bt sm" onClick={() => setPagina(atual + 1)} disabled={atual >= paginas - 1} aria-label="Próxima página">›</button>
              </nav>
            )}
          </footer>
        </>
      )}
    </section>
  )
}
