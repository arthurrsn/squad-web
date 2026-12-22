import { useEffect, useState, type ReactNode } from 'react'
import { Link } from '../../core/Link'
import { buscarCampeonatos } from './api.ts'
import { buscarFinais, ligarFinal } from './apiDaLiga.ts'
import { Avatar } from './Avatar'
import { lerLista, linkDoCampeonato, type ItemDaLista } from './campeonatos.ts'
import { lerFinais, type FinalDoEsporte, type Temporada } from './dadosDaTemporada.ts'
import { erroDaTela } from './erros.ts'
import { Janela } from './Janela'
import { ESPORTES, type Esporte } from './liga.ts'

type Props = { t: Temporada; pode: boolean; lado: ReactNode }

/** Depois de fechada: quem foi chamado para a final de cada esporte e, com a final encerrada, o título da campeã. */
export function FinaisDaTemporada({ t, pode, lado }: Props) {
  const [esporte, setEsporte] = useState<Esporte>('FUTEBOL')
  const [finais, setFinais] = useState<FinalDoEsporte[]>()
  const [encerrados, setEncerrados] = useState<ItemDaLista[]>([])
  const [erro, setErro] = useState<string>()
  const [tentativa, setTentativa] = useState(0)

  useEffect(() => {
    const c = new AbortController()
    // ponytail: os 50 encerrados mais recentes; com mais que isso, trocar o seletor por busca.
    Promise.all([
      buscarFinais(t.id, c.signal),
      buscarCampeonatos({ situacao: 'ENCERRADO', busca: '', pagina: 1, tamanho: 50 }, c.signal),
    ])
      .then(([f, l]) => {
        setFinais(lerFinais(f))
        setEncerrados(lerLista(l).itens)
        setErro(undefined)
      })
      .catch((e: unknown) => {
        if (!c.signal.aborted) setErro(erroDaTela(e))
      })
    return () => c.abort()
  }, [t.id, tentativa])

  const rotulo = ESPORTES.find((e) => e.valor === esporte)?.rotulo ?? ''
  const final = finais?.find((f) => f.esporte === esporte)
  return (
    <>
      <div className="tp-abas" role="tablist" aria-label="Esporte">
        {ESPORTES.map((e) => (
          <button key={e.valor} type="button" role="tab" aria-selected={e.valor === esporte} className={`tp-esp ${e.valor}`} onClick={() => setEsporte(e.valor)}>
            <i aria-hidden="true" />{e.rotulo}
          </button>
        ))}
      </div>
      <div className="tp-corpo">
        <div>
          {erro && (
            <div className="estado cx" role="alert">
              <p className="erro">{erro}</p>
              <button type="button" className="bt sm" onClick={() => setTentativa((n) => n + 1)}>Tentar de novo</button>
            </div>
          )}
          {!erro && !final && <p className="estado cx" role="status">Carregando os finalistas…</p>}
          {!erro && final && (
            <section className="tp-tabela cx" aria-label="Finalistas">
              <h2>Finalistas <span>{rotulo}</span></h2>
              {final.finalistas.length === 0 ? (
                <p className="estado">Ninguém jogou ranqueada neste esporte na temporada.</p>
              ) : (
                <table>
                  <thead><tr><th scope="col">Vaga</th><th scope="col">Pessoa</th><th scope="col">Usuário</th></tr></thead>
                  <tbody>
                    {final.finalistas.map((f) => (
                      <tr key={f.userId}>
                        <td className="tp-pos">{f.posicao}</td>
                        <th scope="row"><Avatar fotoUrl={f.fotoUrl} nome={f.nome} /> <span>{f.nome ?? 'Conta sem nome'}</span></th>
                        <td className="tp-sem">{f.arroba ? `@${f.arroba.replace(/^@/, '')}` : ''}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
          )}
        </div>
        <div className="tp-lado">
          {lado}
          {!erro && final && (
            <Titulo
              key={esporte} t={t} pode={pode} rotulo={rotulo} campeonatoId={final.campeonatoId}
              opcoes={encerrados.filter((i) => i.esporte === esporte)} aoLigar={() => setTentativa((n) => n + 1)}
            />
          )}
        </div>
      </div>
    </>
  )
}

type TituloProps = { t: Temporada; pode: boolean; rotulo: string; campeonatoId: string | null; opcoes: ItemDaLista[]; aoLigar: () => void }

function Titulo({ t, pode, rotulo, campeonatoId, opcoes, aoLigar }: TituloProps) {
  const [escolhido, setEscolhido] = useState('')
  const [confirmando, setConfirmando] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string>()
  const nome = opcoes.find((o) => o.id === escolhido)?.nome

  async function ligar() {
    if (enviando) return
    setEnviando(true)
    setErro(undefined)
    try {
      await ligarFinal(t.id, escolhido)
      setConfirmando(false)
      aoLigar()
    } catch (e) {
      setErro(erroDaTela(e))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <aside className="tp-dados cx" aria-label="Título da temporada">
      <h2>Título de {rotulo.toLowerCase()}</h2>
      {campeonatoId ? (
        <>
          <p className="tp-aj">O time campeão da final já tem o título da {t.nome} no perfil.</p>
          <Link para={linkDoCampeonato(campeonatoId)} classe="bt">Ver a final</Link>
        </>
      ) : opcoes.length === 0 ? (
        <p className="tp-aj">Quando a final de {rotulo.toLowerCase()} for encerrada em Campeonatos, ela aparece aqui para você dar o título ao time campeão.</p>
      ) : (
        <>
          <label htmlFor="tp-final" className="tp-rot">QUAL CAMPEONATO FOI A FINAL</label>
          <select id="tp-final" className="tp-in" value={escolhido} disabled={!pode} onChange={(e) => setEscolhido(e.target.value)}>
            <option value="">Escolha</option>
            {opcoes.map((o) => <option key={o.id} value={o.id}>{o.nome}</option>)}
          </select>
          <button type="button" className="bt pri" disabled={!pode || !nome} onClick={() => setConfirmando(true)}>Dar o título</button>
        </>
      )}
      {confirmando && (
        <Janela titulo={`Dar o título de ${rotulo.toLowerCase()}?`} aoFechar={() => setConfirmando(false)} ocupado={enviando}>
          <div className="jan-form">
            <p className="mt">O time campeão de <b>{nome}</b> ganha o título da {t.nome} no perfil. Cada esporte tem uma final só, e não dá para trocar depois.</p>
            {erro && <p className="erro" role="alert">{erro}</p>}
            <div className="mb">
              <button type="button" className="bt" onClick={() => setConfirmando(false)} disabled={enviando}>Voltar</button>
              <button type="button" className="bt pri" onClick={() => void ligar()} disabled={enviando}>{enviando ? 'Salvando…' : 'Dar o título'}</button>
            </div>
          </div>
        </Janela>
      )}
    </aside>
  )
}
