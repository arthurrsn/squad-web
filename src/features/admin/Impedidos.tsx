import { useEffect, useRef, useState, type FormEvent } from 'react'
import { Link } from '../../core/Link'
import { buscarCastigos, tirarCastigo } from './apiDaLiga.ts'
import { Avatar } from './Avatar'
import { CabecaDaFila, type Aba } from './CabecaDaFila'
import {
  erroDoMotivo, escadaDoCastigo, lerCastigos, MOTIVO_MAX, nomeDaPessoa, origemDoCastigo, type Castigo,
} from './contestacoes.ts'
import { erroDaTela } from './erros.ts'
import { Janela } from './Janela'
import { EsporteDaLiga } from './EsporteDaLiga.tsx'
import { diaEMes } from './tempo.ts'

type Props = { pode: boolean; aba: Aba; aoTrocar: (a: Aba) => void }

/** Quem está sem ranqueada agora (fair play, contestação ou suspensão), em cards; ao lado, a escada e "Tirar o castigo". */
export function Impedidos({ pode, aba, aoTrocar }: Props) {
  const [itens, setItens] = useState<Castigo[]>()
  const [proximo, setProximo] = useState<string | null>(null)
  const [erro, setErro] = useState<string>()
  const [tentativa, setTentativa] = useState(0)
  const [escolhido, setEscolhido] = useState<string | null>(null)
  const [maisOcupado, setMaisOcupado] = useState(false)
  const lado = useRef<HTMLElement>(null)

  useEffect(() => {
    const c = new AbortController()
    buscarCastigos(null, c.signal)
      .then((corpo) => {
        const lido = lerCastigos(corpo)
        setItens(lido.itens)
        setProximo(lido.proximo)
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
      const lido = lerCastigos(await buscarCastigos(proximo))
      setItens((atual) => {
        const ja = new Set((atual ?? []).map((c) => c.id))
        return [...(atual ?? []), ...lido.itens.filter((c) => !ja.has(c.id))]
      })
      setProximo(lido.proximo)
    } catch (e) {
      setErro(erroDaTela(e))
    } finally {
      setMaisOcupado(false)
    }
  }

  function escolher(id: string) {
    setEscolhido(id)
    // Na tela estreita a ficha fica embaixo dos cards: leva a pessoa até ela.
    if (matchMedia('(max-width: 1100px)').matches) lado.current?.scrollIntoView({ block: 'start' })
  }

  function tirou(id: string) {
    const restantes = (itens ?? []).filter((c) => c.id !== id)
    setItens(restantes)
    setEscolhido(restantes[0]?.id ?? null)
  }

  const atual = itens?.find((c) => c.id === escolhido) ?? itens?.[0]
  return (
    <>
      <section className="sp-fila" aria-label="Fila">
        <CabecaDaFila aba={aba} aoTrocar={aoTrocar} />
        <small className="sp-rot">QUEM ESTÁ SEM RANQUEADA AGORA</small>
        {erro && (
          <div className="estado" role="alert">
            <p className="erro">{erro}</p>
            <button type="button" className="bt sm" onClick={() => setTentativa((t) => t + 1)}>Tentar de novo</button>
          </div>
        )}
        {!erro && !itens && <p className="estado" role="status">Carregando…</p>}
        {itens && itens.length > 0 && (
          <ul>
            {itens.map((c) => (
              <li key={c.id}>
                <button type="button" aria-pressed={c.id === atual?.id} onClick={() => escolher(c.id)}>
                  <Avatar fotoUrl={c.pessoa.fotoUrl} nome={c.pessoa.nome} />
                  <span className="sp-txt">
                    <b>{nomeDaPessoa(c.pessoa)}</b>
                    <small>{origemDoCastigo(c)} · <EsporteDaLiga esporte={c.esporte} /></small>
                    <em className="sp-tag TERCEIRA_VEZ">Sem ranqueada até {diaEMes(c.ate)}</em>
                  </span>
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
        {itens && itens.length > 0 && <small className="sp-rodape">{itens.length}{proximo ? '+' : ''} {itens.length === 1 ? 'pessoa' : 'pessoas'}</small>}
      </section>
      {itens && itens.length === 0 && !erro && (
        <div className="sp-vazio ct-vazio">
          <i aria-hidden="true">✓</i>
          <h2>Ninguém sem ranqueada</h2>
          <p>Quem cair no fair play ou perder uma contestação aparece aqui, com a escada do castigo.</p>
        </div>
      )}
      {atual && (
        <aside className="ct-ficha" ref={lado}>
          <Ficha key={atual.id} castigo={atual} pode={pode} aoTirar={() => tirou(atual.id)} />
        </aside>
      )}
    </>
  )
}

function Ficha({ castigo, pode, aoTirar }: { castigo: Castigo; pode: boolean; aoTirar: () => void }) {
  const [abrindo, setAbrindo] = useState(false)
  const escada = escadaDoCastigo(castigo.motivo)
  return (
    <>
      <section className="sp-caso" aria-label="Castigo">
        <header>
          <Avatar fotoUrl={castigo.pessoa.fotoUrl} nome={castigo.pessoa.nome} grande />
          <div>
            <h2>{nomeDaPessoa(castigo.pessoa)}</h2>
            <p>
              {castigo.pessoa.arroba ? `@${castigo.pessoa.arroba} · ` : ''}
              <EsporteDaLiga esporte={castigo.esporte} /> · sem ranqueada até {diaEMes(castigo.ate)}
            </p>
          </div>
          <div className="sp-contas">
            <Link para={`/admin/contas/${encodeURIComponent(castigo.pessoa.userId)}`} classe="bt">Abrir a conta</Link>
            <button type="button" className="bt ct-tirar" disabled={!pode} onClick={() => setAbrindo(true)}>Tirar o castigo</button>
          </div>
        </header>
        {escada.length === 0 && <p className="ct-texto">A equipe suspendeu esta conta da Liga em Contas suspeitas.</p>}
        {escada.length > 0 && <ol className="ct-escada" aria-label="Escada do castigo">
          {escada.map((d, i) => (
            <li key={d.titulo} aria-current={i + 1 === castigo.vez ? 'step' : undefined} className={i + 1 === castigo.vez ? 'on' : undefined}>
              <b>{d.titulo}</b>
              <small>{d.nota}</small>
            </li>
          ))}
        </ol>}
        <p className="ct-texto">
          Sem ranqueada, a pessoa não lança nem aceita desafio, não confirma nem contesta placar e não entra em campeonato novo que
          vale pra Liga. Se já está num campeonato, segue jogando com o time, mas os pontos dela ficam congelados até o fim do
          castigo. Partidas avulsas e o resto do app continuam.
        </p>
        <p className="ct-texto">Tirar o castigo pede o motivo e fica no histórico da conta.</p>
        {!pode && <p className="sp-aj">Só ADMIN e DONO tiram o castigo. Você vê a fila.</p>}
      </section>
      {abrindo && <JanelaDeTirar castigo={castigo} aoFechar={() => setAbrindo(false)} aoTirar={aoTirar} />}
    </>
  )
}

function JanelaDeTirar({ castigo, aoFechar, aoTirar }: { castigo: Castigo; aoFechar: () => void; aoTirar: () => void }) {
  const [motivo, setMotivo] = useState('')
  const [erroDeCampo, setErroDeCampo] = useState<string | null>(null)
  const [erro, setErro] = useState<string>()
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (enviando) return
    const achado = erroDoMotivo(motivo)
    setErroDeCampo(achado)
    if (achado) return
    setEnviando(true)
    setErro(undefined)
    try {
      await tirarCastigo(castigo.id, motivo.trim())
      aoTirar()
    } catch (e2) {
      setErro(erroDaTela(e2))
      setEnviando(false)
    }
  }

  return (
    <Janela titulo={`Tirar o castigo de ${nomeDaPessoa(castigo.pessoa)}?`} aoFechar={aoFechar} ocupado={enviando}>
      <form className="jan-form" onSubmit={(e) => void enviar(e)} noValidate>
        <p className="mt">A pessoa volta a jogar ranqueada na hora. O motivo fica no histórico.</p>
        <label className="sp-rot" htmlFor="ct-motivo">MOTIVO</label>
        <textarea
          id="ct-motivo" className="sp-campo" rows={3} maxLength={MOTIVO_MAX} value={motivo}
          onChange={(e) => setMotivo(e.target.value)} aria-invalid={erroDeCampo ? true : undefined}
        />
        {erroDeCampo && <p className="erro" role="alert">{erroDeCampo}</p>}
        {erro && <p className="erro" role="alert">{erro}</p>}
        <div className="mb">
          <button type="button" className="bt" onClick={aoFechar} disabled={enviando}>Voltar</button>
          <button type="submit" className="bt vm pri perigo" disabled={enviando}>{enviando ? 'Tirando…' : 'Tirar o castigo'}</button>
        </div>
      </form>
    </Janela>
  )
}
