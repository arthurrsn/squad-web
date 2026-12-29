import { useEffect, useState } from 'react'
import { Link } from '../../core/Link'
import { buscarContestacao } from './apiDaLiga.ts'
import { DecidirContestacao } from './DecidirContestacao'
import { faltaPara, lerContestacao, tituloDoJogo, type Contestacao, type Versao } from './contestacoes.ts'
import { erroDaTela } from './erros.ts'
import { diaCurto, horaCurta } from './tempo.ts'

type Props = { id: string; pode: boolean; aoDecidir: () => void }

/** O caso: as versões lado a lado, o aviso de que a chave não muda e, ao lado, a decisão. */
export function CasoDaContestacao({ id, pode, aoDecidir }: Props) {
  const [caso, setCaso] = useState<Contestacao | null>()
  const [erro, setErro] = useState<string>()
  const [tentativa, setTentativa] = useState(0)
  const [agora] = useState(() => new Date())

  useEffect(() => {
    const c = new AbortController()
    buscarContestacao(id, c.signal)
      .then((corpo) => {
        const lido = lerContestacao(corpo)
        setCaso(lido)
        setErro(lido ? undefined : 'Não foi possível ler este caso.')
      })
      .catch((e: unknown) => {
        if (!c.signal.aborted) setErro(erroDaTela(e))
      })
    return () => c.abort()
  }, [id, tentativa])

  if (erro || !caso) {
    return (
      <section className="sp-caso" aria-label="Caso">
        {erro ? (
          <div className="estado" role="alert">
            <p className="erro">{erro}</p>
            <button type="button" className="bt sm" onClick={() => setTentativa((t) => t + 1)}>Tentar de novo</button>
          </div>
        ) : (
          <p className="estado" role="status">Carregando…</p>
        )}
      </section>
    )
  }

  const falta = faltaPara(caso.respostaAte, agora)
  const sem = caso.situacao === 'ESPERANDO_OUTRO_LADO'
  return (
    <>
      <section className="sp-caso" aria-label="Caso">
        <header>
          <div>
            <h2>{tituloDoJogo(caso)}</h2>
            <p>{caso.campeonato} · campeonato oficial</p>
          </div>
          {caso.campeonatoId && (
            <div className="sp-contas">
              <Link para={`/admin/campeonatos/${encodeURIComponent(caso.campeonatoId)}/organizar/jogos`} classe="bt">Ver o campeonato</Link>
            </div>
          )}
        </header>
        <div className="sp-alerta ct-chave" role="note">
          <b>A chave não muda.</b>
          <p>O campeonato segue com o placar lançado. A decisão mexe só nos pontos da Liga e no castigo de quem defendeu o placar errado.</p>
        </div>
        {sem && (
          <div className="sp-alerta ct-espera" role="status">
            <b>Esperando a versão do outro time{falta ? `: faltam ${falta}` : ''}</b>
            <p>
              O prazo de 72 h acaba {caso.respostaAte ? `${diaCurto(caso.respostaAte).toLowerCase()}, ${horaCurta(caso.respostaAte)}` : 'em breve'}.
              Dá para decidir antes, se as provas já bastam; sem resposta até lá, a equipe decide só com esta versão.
            </p>
          </div>
        )}
        <div className="ct-versoes">
          <section className="ct-cartao ct-lancado" aria-label="Placar lançado">
            <h3>Placar lançado</h3>
            <p className="ct-quem">Valeu na hora, na tabela e na chave.</p>
            <Placar caso={caso} placar={caso.lancado} />
          </section>
          {caso.versoes.map((v, i) => (
            <Cartao key={`${v.lado}${v.em}`} caso={caso} versao={v} titulo={i === 0 ? 'contestou' : 'respondeu'} />
          ))}
          {caso.versoes.length < 2 && (
            <section className="ct-cartao ct-vaga" aria-label="Sem versão">
              <h3>{caso.versoes.length === 0 ? 'Sem contestação' : 'Ainda não mandou versão'}</h3>
            </section>
          )}
        </div>
        {caso.historico.length > 0 && (
          <>
            <small className="sp-rot">HISTÓRICO DOS RESPONSÁVEIS</small>
            <ul className="ct-historico">
              {caso.historico.map((h) => (
                <li key={h.userId}>
                  <b>{h.nome ?? 'Responsável'}</b>
                  <span>
                    {h.castigos === 0 ? 'nenhuma contestação perdida' : `${h.castigos} ${h.castigos === 1 ? 'castigo' : 'castigos'} por contestação`}
                    {` · contestou ${h.contestou}× · respondeu ${h.respondeu}×`}
                  </span>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
      <aside className="sp-lado">
        <DecidirContestacao caso={caso} pode={pode} aoDecidir={aoDecidir} />
      </aside>
    </>
  )
}

function Placar({ caso, placar }: { caso: Contestacao; placar: Versao['placar'] }) {
  if (!placar) return <p className="estado">Sem placar.</p>
  return (
    <div className="ct-placar">
      <div><span>{caso.timeA}</span><strong>{placar.placarA}</strong></div>
      <div><span>{caso.timeB}</span><strong>{placar.placarB}</strong></div>
      {placar.sets.length > 0 && <small>SETS {placar.sets.join(' · ')}</small>}
      {placar.penaltisA !== null && placar.penaltisB !== null && <small>PÊNALTIS {placar.penaltisA}–{placar.penaltisB}</small>}
    </div>
  )
}

function Cartao({ caso, versao, titulo }: { caso: Contestacao; versao: Versao; titulo: string }) {
  return (
    <section className="ct-cartao" aria-label={`Quem ${titulo}`}>
      <h3>{versao.quem?.nome ?? 'Responsável'} {titulo}</h3>
      <p className="ct-quem">
        {versao.lado ? `responsável do time ${versao.lado === 'A' ? caso.timeA : caso.timeB}` : 'responsável'}
        {versao.em ? ` · ${diaCurto(versao.em).toLowerCase()}` : ''}
      </p>
      <Placar caso={caso} placar={versao.placar} />
      {versao.fotos.length > 0 && (
        <div className="ct-fotos">
          {versao.fotos.map((f) => (
            <a key={f} href={f} target="_blank" rel="noopener noreferrer">
              <img src={f} alt="Foto enviada na contestação" loading="lazy" />
            </a>
          ))}
        </div>
      )}
      {versao.texto && <blockquote>“{versao.texto}”</blockquote>}
    </section>
  )
}
