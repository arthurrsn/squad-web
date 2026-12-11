import { useState } from 'react'
import { aceitarTime } from './api.ts'
import { mensagemDoErro, perdeuOPainel } from './erros.ts'
import { JanelaElenco, JanelaRecusar, JanelaSorteio } from './JanelasDoOrganizar'
import { JanelaCorrigir, JanelaWo } from './JanelasDoResultado'
import {
  corDoTime,
  faseDoJogo,
  jogoDaJanela,
  textoDoPlacar,
  type Detalhe,
  type JogoDaJanela,
  type JogoPendente,
  type Pedido,
  type Pendencias,
} from './organizar.ts'
import { diaEMes, haQuantoFrase, quandoDoJogo } from './tempo.ts'

type Props = {
  campId: string
  pend: Pendencias
  detalhe: Detalhe
  aoFeito: () => void
  lancar: (jogoId: string) => void
}

type Aberta =
  | { tipo: 'elenco' | 'recusar'; pedido: Pedido }
  | { tipo: 'sorteio' }
  | { tipo: 'wo' | 'corrigir'; jogo: JogoDaJanela }
  | null

/** Sem o detalhe do jogo (ex.: ainda carregando), a janela usa o que a pendência traz. */
const daPendencia = (j: JogoPendente, d: Detalhe): JogoDaJanela =>
  jogoDaJanela(j.jogoId, d) ?? { jogoId: j.jogoId, fase: j.fase, grupo: null, timeA: j.timeA, timeB: j.timeB, placar: j.placar, mataMata: false, proxima: null }

/** Organizar › Agora: o que precisa da equipe hoje, na ordem em que trava o campeonato. */
export function OrganizarAgora({ campId, pend, detalhe, aoFeito, lancar }: Props) {
  const [aberta, setAberta] = useState<Aberta>(null)
  const [aprovando, setAprovando] = useState<string | null>(null)
  const [erro, setErro] = useState<string>()
  const [agora] = useState(() => new Date())
  const feito = () => {
    setAberta(null)
    aoFeito()
  }

  async function aprovar(p: Pedido) {
    setAprovando(p.timeId)
    setErro(undefined)
    try {
      await aceitarTime(campId, p.timeId)
      aoFeito()
    } catch (e: unknown) {
      perdeuOPainel(e)
      setErro(`${p.nome}: ${mensagemDoErro(e)}`)
    } finally {
      setAprovando(null)
    }
  }

  const s = pend.sorteio
  const nada = pend.inscricoes.length === 0 && pend.jogosSemResultado.length === 0 && pend.lancadosHaPouco.length === 0 && !s.liberado
  const fase = (j: JogoPendente) => faseDoJogo(j.jogoId, detalhe) || j.fase
  const dupla = (j: JogoPendente) => (
    <span className="og-dupla">
      <i className="cp-dot" style={{ background: corDoTime(j.timeA.cor) }} aria-hidden="true" />{j.timeA.nome}
      <em>×</em>
      <i className="cp-dot" style={{ background: corDoTime(j.timeB.cor) }} aria-hidden="true" />{j.timeB.nome}
    </span>
  )

  return (
    <div className="og">
      {erro && <p className="erro" role="alert">{erro}</p>}
      {nada && <p className="vazio-vg">Nada pendente agora. Quando um time pedir para entrar ou um jogo acabar, aparece aqui.</p>}

      {pend.inscricoes.length > 0 && (
        <section className="og-sec">
          <h3>Pedidos de inscrição <span className="tag am">{pend.inscricoes.length}</span></h3>
          <ul className="og-l">
            {pend.inscricoes.map((p) => (
              <li key={p.timeId} className="og-ln">
                <div className="og-tx">
                  <b>{p.nome}</b>
                  <span>
                    {p.pessoas} {p.pessoas === 1 ? 'pessoa' : 'pessoas'}
                    {p.responsavel.arroba && ` · @${p.responsavel.arroba}`}
                    {haQuantoFrase(p.pedidoEm, agora) && ` · pediu ${haQuantoFrase(p.pedidoEm, agora)}`}
                  </span>
                  {p.elencoAbaixoDoMinimo && <span className="og-alerta">Elenco abaixo do mínimo: só aprova quando completar.</span>}
                </div>
                <div className="og-b">
                  <button type="button" className="bt sm" onClick={() => setAberta({ tipo: 'elenco', pedido: p })}>Ver elenco</button>
                  <button type="button" className="bt sm vm" disabled={aprovando === p.timeId} onClick={() => setAberta({ tipo: 'recusar', pedido: p })}>Recusar</button>
                  <button type="button" className="bt sm pri" disabled={aprovando !== null || p.elencoAbaixoDoMinimo} onClick={() => void aprovar(p)}>
                    {aprovando === p.timeId ? 'Aprovando…' : 'Aprovar'}
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {!detalhe.sorteadoEm && (
        <section className="og-sec">
          <h3>Sorteio</h3>
          <div className="og-sorteio">
            <div className="og-barra" role="img" aria-label={`${s.inscritos} de ${s.maxTimes} times`}>
              {Array.from({ length: Math.min(s.maxTimes, 64) }, (_, i) => <i key={i} className={i < s.inscritos ? 'on' : undefined} />)}
            </div>
            <p>
              <b>{s.inscritos} de {s.maxTimes} times</b>
              <span className="aj">{s.inscricoesAte ? ` · inscrições até ${diaEMes(s.inscricoesAte)}` : ''}</span>
            </p>
            <p className="aj">
              {s.liberado ? 'Inscrições fechadas: dá para sortear os grupos.' : 'O sorteio libera quando as inscrições fecham ou o campeonato enche.'}
            </p>
            <button type="button" className="bt pri" disabled={!s.liberado} onClick={() => setAberta({ tipo: 'sorteio' })}>Fazer sorteio</button>
          </div>
        </section>
      )}

      {pend.jogosSemResultado.length > 0 && (
        <section className="og-sec">
          <h3>Jogos sem resultado <span className="tag am">{pend.jogosSemResultado.length}</span></h3>
          <ul className="og-l">
            {pend.jogosSemResultado.map((j) => (
              <li key={j.jogoId} className="og-ln">
                <div className="og-tx">
                  {dupla(j)}
                  <span>{[fase(j), quandoDoJogo(j.quando, agora), j.local].filter(Boolean).join(' · ')}</span>
                </div>
                <div className="og-b">
                  <button type="button" className="bt sm" onClick={() => setAberta({ tipo: 'wo', jogo: daPendencia(j, detalhe) })}>W.O.</button>
                  <button type="button" className="bt sm pri" onClick={() => lancar(j.jogoId)}>Lançar</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {pend.lancadosHaPouco.length > 0 && (
        <section className="og-sec">
          <h3>Lançados há pouco</h3>
          <ul className="og-l">
            {pend.lancadosHaPouco.map((j) => (
              <li key={j.jogoId} className="og-ln">
                <div className="og-tx">
                  {dupla(j)}
                  <span>{[fase(j), j.placar ? textoDoPlacar(j.placar, j.timeA.nome, j.timeB.nome) : null, j.nota].filter(Boolean).join(' · ')}</span>
                </div>
                <div className="og-b">
                  <button type="button" className="bt sm" onClick={() => setAberta({ tipo: 'corrigir', jogo: daPendencia(j, detalhe) })}>Corrigir</button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {aberta?.tipo === 'elenco' && <JanelaElenco campId={campId} timeId={aberta.pedido.timeId} nome={aberta.pedido.nome} aoFechar={() => setAberta(null)} />}
      {aberta?.tipo === 'recusar' && <JanelaRecusar campId={campId} timeId={aberta.pedido.timeId} nome={aberta.pedido.nome} aoFechar={() => setAberta(null)} aoFeito={feito} />}
      {aberta?.tipo === 'sorteio' && <JanelaSorteio campId={campId} aoFechar={() => setAberta(null)} aoFeito={feito} />}
      {aberta?.tipo === 'wo' && <JanelaWo campId={campId} jogo={aberta.jogo} esporte={detalhe.esporte} aoFechar={() => setAberta(null)} aoFeito={feito} />}
      {aberta?.tipo === 'corrigir' && <JanelaCorrigir campId={campId} jogo={aberta.jogo} aoFechar={() => setAberta(null)} aoFeito={feito} />}
    </div>
  )
}
