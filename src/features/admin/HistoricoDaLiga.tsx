import { useEffect, useRef, useState } from 'react'
import { buscarHistoricoDaLiga } from './apiDaLiga.ts'
import { erroDaTela } from './erros.ts'
import { diaDoRegistro, lerHistorico, rotuloDoCampo, valorDoRegistro, type Esporte, type Registro } from './liga.ts'
import { primeiroNome } from './eu.ts'

type Props = { esporte: Esporte; recarga: number }

/** Quem mudou o quê e quando, do mais novo para o mais antigo; o servidor pagina por cursor. */
export function HistoricoDaLiga({ esporte, recarga }: Props) {
  const [itens, setItens] = useState<Registro[]>()
  const [proximo, setProximo] = useState<string | null>(null)
  const [erro, setErro] = useState<string>()
  const [maisOcupado, setMaisOcupado] = useState(false)
  const [tentativa, setTentativa] = useState(0)
  const controle = useRef<AbortController | null>(null)

  useEffect(() => {
    const c = new AbortController()
    controle.current = c
    buscarHistoricoDaLiga(esporte, null, c.signal)
      .then((corpo) => {
        const lido = lerHistorico(corpo)
        setItens(lido.itens)
        setProximo(lido.proximo)
        setErro(undefined)
      })
      .catch((e: unknown) => {
        if (!c.signal.aborted) setErro(erroDaTela(e))
      })
    return () => c.abort()
  }, [esporte, recarga, tentativa])

  async function verMais() {
    const sinal = controle.current?.signal
    if (!proximo || maisOcupado) return
    setMaisOcupado(true)
    try {
      const lido = lerHistorico(await buscarHistoricoDaLiga(esporte, proximo, sinal))
      if (sinal?.aborted) return
      setItens((atual) => [...(atual ?? []), ...lido.itens])
      setProximo(lido.proximo)
      setErro(undefined)
    } catch (e) {
      if (!sinal?.aborted) setErro(erroDaTela(e))
    } finally {
      setMaisOcupado(false)
    }
  }

  return (
    <section className="lg-hist cx" aria-labelledby="lg-hist-t">
      <h2 id="lg-hist-t">Histórico</h2>
      {erro && (
        <div className="estado" role="alert">
          <p className="erro">{erro}</p>
          <button type="button" className="bt sm" onClick={() => setTentativa((t) => t + 1)}>Tentar de novo</button>
        </div>
      )}
      {!erro && !itens && <p className="estado" role="status">Carregando…</p>}
      {itens && itens.length === 0 && !erro && <p className="estado">Nada mudou ainda: valem os números do lançamento.</p>}
      {itens && itens.length > 0 && (
        <ol>
          {itens.map((r, i) => (
            <li key={`${r.campo}-${r.em}-${i}`}>
              <time dateTime={r.em ?? undefined}>{diaDoRegistro(r.em)}</time>
              <div>
                <b>{primeiroNome(r.por) ?? 'A equipe'} mudou {rotuloDoCampo(r.campo)}</b>
                <small>{valorDoRegistro(r.campo, r.antes)} → {valorDoRegistro(r.campo, r.depois)}</small>
              </div>
            </li>
          ))}
        </ol>
      )}
      {proximo && (
        <button type="button" className="bt sm lg-mais" onClick={() => void verMais()} disabled={maisOcupado}>
          {maisOcupado ? 'Carregando…' : 'Ver mais'}
        </button>
      )}
    </section>
  )
}
