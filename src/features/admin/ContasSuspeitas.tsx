import { useEffect, useState } from 'react'
import { Link } from '../../core/Link'
import { buscarSuspeitas } from './apiDaLiga.ts'
import { Avatar } from './Avatar'
import { DecidirSuspeita } from './DecidirSuspeita'
import { erroDaTela } from './erros.ts'
import { EsporteDaLiga } from './EsporteDaLiga.tsx'
import {
  lerFila, nomeDe, ROTULO_DO_MOTIVO, rotuloDoJogo, TITULO_DO_MOTIVO, tituloDaSuspeita, type Suspeita,
} from './suspeitas.ts'
import { diaCurto, diaEMes, haQuanto } from './tempo.ts'
import './suspeitas.css'

const JOGOS_VISIVEIS = 5

/** Contas suspeitas (w16): padrões da Liga, nunca jogo a jogo. A equipe vê; ADMIN e DONO decidem. */
export function ContasSuspeitas({ pode }: { pode: boolean }) {
  const [itens, setItens] = useState<Suspeita[]>()
  const [proximo, setProximo] = useState<string | null>(null)
  const [erro, setErro] = useState<string>()
  const [tentativa, setTentativa] = useState(0)
  const [escolhida, setEscolhida] = useState<string | null>(null)
  const [maisOcupado, setMaisOcupado] = useState(false)
  const [agora] = useState(() => new Date())

  useEffect(() => {
    const c = new AbortController()
    buscarSuspeitas(null, c.signal)
      .then((corpo) => {
        const lida = lerFila(corpo)
        setItens(lida.itens)
        setProximo(lida.proximo)
        setErro(undefined)
      })
      .catch((e: unknown) => {
        if (!c.signal.aborted) setErro(erroDaTela(e))
      })
    return () => c.abort()
  }, [tentativa])

  async function verMais() {
    if (!proximo || maisOcupado) return
    setMaisOcupado(true)
    try {
      const lida = lerFila(await buscarSuspeitas(proximo))
      setItens((atual) => {
        const ja = new Set((atual ?? []).map((s) => s.id))
        return [...(atual ?? []), ...lida.itens.filter((s) => !ja.has(s.id))]
      })
      setProximo(lida.proximo)
    } catch (e) {
      setErro(erroDaTela(e))
    } finally {
      setMaisOcupado(false)
    }
  }

  const atual = itens?.find((s) => s.id === escolhida) ?? itens?.[0]

  function decidiu(id: string) {
    const restantes = (itens ?? []).filter((s) => s.id !== id)
    setItens(restantes)
    setEscolhida(restantes[0]?.id ?? null)
  }

  return (
    <div className="sp">
      <section className="sp-fila" aria-label="Fila">
        <header>
          <h1>Contas suspeitas</h1>
          <p>Padrões da Liga, nunca jogo a jogo.</p>
        </header>
        <small className="sp-rot">MAIS ANTIGA NA FILA PRIMEIRO</small>
        {erro && (
          <div className="estado" role="alert">
            <p className="erro">{erro}</p>
            <button type="button" className="bt sm" onClick={() => setTentativa((t) => t + 1)}>Tentar de novo</button>
          </div>
        )}
        {!erro && !itens && <p className="estado" role="status">Carregando…</p>}
        {itens && itens.length === 0 && !erro && <p className="estado">Nada na fila.</p>}
        {itens && itens.length > 0 && (
          <ul>
            {itens.map((s) => (
              <li key={s.id}>
                <button type="button" aria-pressed={s.id === atual?.id} onClick={() => setEscolhida(s.id)}>
                  <span className="sp-fotos">
                    {s.pessoas.map((p) => <Avatar key={p.userId} fotoUrl={p.fotoUrl} nome={p.nome} />)}
                  </span>
                  <span className="sp-txt">
                    <b>{tituloDaSuspeita(s)}</b>
                    <small>{s.resumo}{s.esporte && <> · <EsporteDaLiga esporte={s.esporte} /></>}</small>
                    {s.motivo && <em className={`sp-tag ${s.motivo}`}>{ROTULO_DO_MOTIVO[s.motivo]}</em>}
                  </span>
                  <time dateTime={s.criadaEm ?? undefined}>{haQuanto(s.criadaEm, agora)}</time>
                </button>
              </li>
            ))}
          </ul>
        )}
        {proximo && (
          <button type="button" className="bt sm sp-mais" onClick={() => void verMais()} disabled={maisOcupado}>
            {maisOcupado ? 'Carregando…' : 'Ver mais'}
          </button>
        )}
        {itens && itens.length > 0 && <small className="sp-rodape">{itens.length}{proximo ? '+' : ''} {itens.length === 1 ? 'caso' : 'casos'}</small>}
      </section>

      {itens && itens.length === 0 && !erro ? (
        <div className="sp-vazio">
          <i aria-hidden="true">✓</i>
          <h2>Nenhuma conta suspeita</h2>
          <p>Entra aqui quem chega à 3ª vez no fair play, o mesmo par que joga sempre com o mesmo vencedor e quem recusa placar contra muitos adversários diferentes.</p>
        </div>
      ) : (
        atual && <Caso key={atual.id} suspeita={atual} pode={pode} aoDecidir={() => decidiu(atual.id)} />
      )}
    </div>
  )
}

type CasoProps = { suspeita: Suspeita; pode: boolean; aoDecidir: () => void }

function Caso({ suspeita, pode, aoDecidir }: CasoProps) {
  const [todos, setTodos] = useState(false)
  const jogos = todos ? suspeita.jogos : suspeita.jogos.slice(0, JOGOS_VISIVEIS)
  return (
    <>
      <section className="sp-caso" aria-label="Caso">
        <header>
          <span className="sp-fotos">
            {suspeita.pessoas.map((p) => <Avatar key={p.userId} fotoUrl={p.fotoUrl} nome={p.nome} grande />)}
          </span>
          <div>
            <h2>{suspeita.pessoas.map((p) => p.nome ?? nomeDe(p)).join(' e ')}</h2>
            <p>
              {suspeita.pessoas.map(nomeDe).join(' e ')}
              {suspeita.esporte ? <> · <EsporteDaLiga esporte={suspeita.esporte} /></> : ''}
              {suspeita.criadaEm ? ` · entrou na fila ${diaEMes(suspeita.criadaEm)}` : ''}
            </p>
          </div>
          <div className="sp-contas">
            {suspeita.pessoas.map((p) => (
              <Link key={p.userId} para={`/admin/contas/${encodeURIComponent(p.userId)}`} classe="bt">
                {suspeita.ehPar ? `Abrir ${nomeDe(p)}` : 'Abrir a conta'}
              </Link>
            ))}
          </div>
        </header>
        {suspeita.motivo && (
          <div className="sp-alerta" role="note">
            <b>{TITULO_DO_MOTIVO[suspeita.motivo]}</b>
            <p>{suspeita.resumo}</p>
          </div>
        )}
        <small className="sp-rot">JOGOS ENVOLVIDOS</small>
        {suspeita.jogos.length === 0 ? (
          <p className="estado">Nenhum jogo ligado a este caso.</p>
        ) : (
          <div className="sp-tabela">
            <table>
              <thead>
                <tr><th scope="col">Data</th><th scope="col">Jogo</th><th scope="col">Placar</th></tr>
              </thead>
              <tbody>
                {jogos.map((j) => (
                  <tr key={j.id}>
                    <td>{diaCurto(j.quando)}</td>
                    <th scope="row">{rotuloDoJogo(j.tipo)}</th>
                    <td>{j.placar ?? '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <footer>
              <span>{jogos.length} de {suspeita.jogos.length}</span>
              {suspeita.jogos.length > JOGOS_VISIVEIS && (
                <button type="button" className="sp-link" onClick={() => setTodos((v) => !v)}>
                  {todos ? 'Ver menos' : 'Ver todos'}
                </button>
              )}
            </footer>
          </div>
        )}
      </section>
      <aside className="sp-lado">
        <DecidirSuspeita suspeita={suspeita} pode={pode} aoDecidir={aoDecidir} />
      </aside>
    </>
  )
}
