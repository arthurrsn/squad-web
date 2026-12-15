import { useId, useState } from 'react'
import { marcarJogo } from './api.ts'
import { erroDoCampo } from '../../core/api/erros.ts'
import { mensagemDoErro, perdeuOPainel } from './erros.ts'
import { doCampo, paraOCampo } from './fichaDoCampeonato.ts'
import { JanelaTirar } from './JanelasDoOrganizar'
import {
  corDoTime,
  faseDoJogo,
  jogosSemMarcacao,
  rodadasDoMataMata,
  situacaoDoTime,
  temResultado,
  textoDoPlacar,
  type Detalhe,
  type Jogo,
  type Time,
} from './organizar.ts'

const nomeDo = (d: Detalhe, id: string | null) => d.times.find((t) => t.id === id) ?? null

function TimeNaLinha({ t }: { t: Time | null }) {
  return (
    <span className="og-time">
      <i className="cp-dot" style={{ background: corDoTime(t?.cor ?? null) }} aria-hidden="true" />
      {t?.nome ?? 'A definir'}
    </span>
  )
}

const placarDoJogo = (j: Jogo, d: Detalhe) =>
  textoDoPlacar(
    { placarA: j.placarA ?? 0, placarB: j.placarB ?? 0, penaltisA: j.penaltisA, penaltisB: j.penaltisB, wo: j.wo },
    nomeDo(d, j.timeA)?.nome ?? 'A',
    nomeDo(d, j.timeB)?.nome ?? 'B',
  )

/** Organizar › Jogos: data, hora e quadra de cada jogo, salvos linha a linha. */
export function OrganizarJogos({ campId, detalhe, aoFeito }: { campId: string; detalhe: Detalhe; aoFeito: () => void }) {
  if (detalhe.jogos.length === 0) return <p className="vazio-vg">Os jogos aparecem aqui depois do sorteio.</p>
  const fases = new Map<string, Jogo[]>()
  for (const j of [...detalhe.jogos].sort((a, b) => a.rodada - b.rodada || a.ordem - b.ordem)) {
    const nome = faseDoJogo(j.id, detalhe)
    fases.set(nome, [...(fases.get(nome) ?? []), j])
  }
  const sem = jogosSemMarcacao(detalhe.jogos).length
  return (
    <div className="og">
      {[...fases.entries()].map(([nome, jogos]) => (
        <section key={nome} className="og-sec">
          <h3>{nome}</h3>
          <ul className="og-l">
            {jogos.map((j) => <LinhaDoJogo key={j.id} campId={campId} j={j} d={detalhe} aoFeito={aoFeito} />)}
          </ul>
        </section>
      ))}
      {sem > 0 && <p className="aviso2">{sem} {sem === 1 ? 'jogo ainda está' : 'jogos ainda estão'} sem hora ou sem quadra.</p>}
    </div>
  )
}

function LinhaDoJogo({ campId, j, d, aoFeito }: { campId: string; j: Jogo; d: Detalhe; aoFeito: () => void }) {
  const id = useId()
  const [inicio, setInicio] = useState(paraOCampo(j.inicio, false))
  const [local, setLocal] = useState(j.localNome ?? '')
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string>()
  const mudou = inicio !== paraOCampo(j.inicio, false) || local.trim() !== (j.localNome ?? '')

  async function salvar() {
    setSalvando(true)
    setErro(undefined)
    try {
      await marcarJogo(campId, j.id, doCampo(inicio), local.trim() || null)
      aoFeito()
    } catch (e: unknown) {
      perdeuOPainel(e)
      setErro(erroDoCampo(e, 'inicio') ?? erroDoCampo(e, 'localNome') ?? erroDoCampo(e, 'lugarId') ?? mensagemDoErro(e))
    } finally {
      setSalvando(false)
    }
  }

  return (
    <li className="og-ln og-jogo">
      <div className="og-tx">
        <span className="og-dupla"><TimeNaLinha t={nomeDo(d, j.timeA)} /><em>×</em><TimeNaLinha t={nomeDo(d, j.timeB)} /></span>
        {temResultado(j) && <span>{placarDoJogo(j, d)}</span>}
      </div>
      {!temResultado(j) && (
        <div className="og-marca">
          <label className="so-leitor" htmlFor={`${id}-i`}>Data e hora</label>
          <input id={`${id}-i`} type="datetime-local" value={inicio} onChange={(e) => setInicio(e.target.value)} />
          <label className="so-leitor" htmlFor={`${id}-l`}>Quadra</label>
          <input id={`${id}-l`} value={local} maxLength={120} placeholder="Quadra" onChange={(e) => setLocal(e.target.value)} />
          <button type="button" className="bt sm pri" disabled={!mudou || salvando} onClick={() => void salvar()}>{salvando ? 'Salvando…' : 'Salvar'}</button>
        </div>
      )}
      {erro && <p className="erro" role="alert">{erro}</p>}
    </li>
  )
}

/** Organizar › Tabela e chave: os grupos, com quem passa marcado, e as rodadas do mata-mata. */
export function OrganizarTabela({ detalhe }: { detalhe: Detalhe }) {
  const rodadas = rodadasDoMataMata(detalhe.jogos)
  if (detalhe.classificacao.length === 0 && rodadas.length === 0) return <p className="vazio-vg">A tabela e a chave aparecem depois do sorteio.</p>
  const passam = detalhe.classificadosPorGrupo
  return (
    <div className="og">
      {detalhe.classificacao.length > 0 && (
        <div className="og-tabelas">
          {detalhe.classificacao.map((t) => (
            <section key={t.grupo ?? 'unica'} className="og-sec">
              <h3>{t.grupo ? `Grupo ${t.grupo}` : 'Classificação'}</h3>
              <table className="og-tab">
                <thead><tr><th scope="col">#</th><th scope="col">Time</th><th scope="col">P</th><th scope="col">J</th><th scope="col">SG</th></tr></thead>
                <tbody>
                  {t.linhas.map((l) => {
                    const passa = t.grupo !== null && passam !== null && l.posicao <= passam
                    return (
                      <tr key={l.timeId} className={passa ? 'passa' : undefined}>
                        <td>{l.posicao}</td>
                        <td><TimeNaLinha t={nomeDo(detalhe, l.timeId)} />{passa && <span className="so-leitor"> (passa)</span>}</td>
                        <td>{l.pontos}</td>
                        <td>{l.jogos}</td>
                        <td>{l.saldo > 0 ? `+${l.saldo}` : l.saldo}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </section>
          ))}
        </div>
      )}
      {rodadas.length > 0 && (
        <section className="og-sec">
          <h3>Chave</h3>
          <div className="og-chave">
            {rodadas.map((r) => (
              <div key={r.rodada} className="og-col">
                <b>{r.nome}</b>
                {r.jogos.map((j) => (
                  <div key={j.id} className="og-cj">
                    <TimeNaLinha t={nomeDo(detalhe, j.timeA)} />
                    <TimeNaLinha t={nomeDo(detalhe, j.timeB)} />
                    <span className="aj">{temResultado(j) ? placarDoJogo(j, detalhe) : 'Sem resultado'}</span>
                  </div>
                ))}
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  )
}

/** Organizar › Times: elenco, responsável e situação; tirar um time pede confirmação. */
export function OrganizarTimes({ campId, detalhe, aoFeito }: { campId: string; detalhe: Detalhe; aoFeito: () => void }) {
  const [tirando, setTirando] = useState<Time | null>(null)
  if (detalhe.times.length === 0) return <p className="vazio-vg">Nenhum time inscrito ainda.</p>
  return (
    <div className="og">
      <table className="og-tab og-times">
        <thead><tr><th scope="col">Time</th><th scope="col">Grupo</th><th scope="col">Elenco</th><th scope="col">Responsável</th><th scope="col">Situação</th><th scope="col"><span className="so-leitor">Ações</span></th></tr></thead>
        <tbody>
          {detalhe.times.map((t) => {
            const s = situacaoDoTime(t, detalhe)
            return (
              <tr key={t.id}>
                <td><TimeNaLinha t={t} /></td>
                <td>{t.grupo ?? '—'}</td>
                <td>{t.jogadores}</td>
                <td>{t.responsavel ? `@${t.responsavel}` : '—'}</td>
                <td><span className={`tag ${s.classe}`}>{s.texto}</span></td>
                <td><button type="button" className="bt sm vm" onClick={() => setTirando(t)}>Tirar time</button></td>
              </tr>
            )
          })}
        </tbody>
      </table>
      {tirando && (
        <JanelaTirar
          campId={campId}
          timeId={tirando.id}
          nome={tirando.nome}
          aoFechar={() => setTirando(null)}
          aoFeito={() => {
            setTirando(null)
            aoFeito()
          }}
        />
      )}
    </div>
  )
}
