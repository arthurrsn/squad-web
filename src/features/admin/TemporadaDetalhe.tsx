import { useEffect, useState, type ReactNode } from 'react'
import { navegar } from '../../core/caminho.ts'
import { Link } from '../../core/Link'
import { buscarTabelaDaTemporada, buscarTemporada, editarTemporada, excluirTemporada } from './apiDaLiga.ts'
import { erroDaTela } from './erros.ts'
import { FecharTemporada } from './FecharTemporada'
import { FinaisDaTemporada } from './FinaisDaTemporada'
import { FormDaTemporada } from './FormDaTemporada'
import { Icone } from './Icone'
import { Janela } from './Janela'
import { esportesDaTemporada, ESPORTES, type Esporte } from './liga.ts'
import { TabelaDaTemporada } from './TabelaDaTemporada'
import {
  diasPara, digitadoDe, lerTabela, lerUma, linhaDaFinal, periodoEmTexto, podeFechar, situacaoEmTexto,
  type Fechada, type Tabela, type Temporada,
} from './dadosDaTemporada.ts'
import { diaEMes } from './tempo.ts'

type Props = { id: string; pode: boolean }

/** A temporada: tabela por esporte com o corte da final, editar finalistas, fechar e excluir (só antes de abrir). */
export function TemporadaDetalhe({ id, pode }: Props) {
  const [t, setT] = useState<Temporada | null>()
  const [erro, setErro] = useState<string>()
  const [tentativa, setTentativa] = useState(0)
  const [editando, setEditando] = useState(false)
  const [fechando, setFechando] = useState(false)
  const [excluindo, setExcluindo] = useState(false)
  const [fechada, setFechada] = useState<Fechada>()
  const [agora] = useState(() => new Date())

  useEffect(() => {
    const c = new AbortController()
    buscarTemporada(id, c.signal)
      .then((corpo) => {
        setT(lerUma(corpo))
        setErro(undefined)
      })
      .catch((e: unknown) => {
        if (!c.signal.aborted) setErro(erroDaTela(e))
      })
    return () => c.abort()
  }, [id, tentativa])

  if (erro) {
    return (
      <div className="tp">
        <div className="estado cx" role="alert">
          <p className="erro">{erro}</p>
          <button type="button" className="bt sm" onClick={() => setTentativa((n) => n + 1)}>Tentar de novo</button>
          <Link para="/admin/liga/temporadas" classe="bt sm">Voltar às temporadas</Link>
        </div>
      </div>
    )
  }
  if (t === undefined) return <div className="tp"><p className="estado cx" role="status">Carregando…</p></div>
  if (t === null) {
    return (
      <div className="tp">
        <div className="estado cx" role="alert">
          <p className="erro">Não deu para ler essa temporada.</p>
          <Link para="/admin/liga/temporadas" classe="bt sm">Voltar às temporadas</Link>
        </div>
      </div>
    )
  }

  const liberaFechar = podeFechar(t, agora)
  return (
    <div className="tp">
      <header className="tp-topo">
        <div>
          <small className="tp-rot">{t.nome} · {periodoEmTexto(t)}</small>
          <h1>{t.nome}</h1>
        </div>
        <div className="tp-acoes">
          <span className={`tp-sit ${t.situacao}`}>{situacaoEmTexto(t, agora)}</span>
          {t.situacao !== 'FECHADA' && (
            <button type="button" className="bt" disabled={!pode} onClick={() => setEditando(true)}>Editar</button>
          )}
          {t.situacao === 'AGENDADA' && (
            <button type="button" className="bt vm" disabled={!pode} onClick={() => setExcluindo(true)}>Excluir</button>
          )}
          {t.situacao === 'ABERTA' && (liberaFechar ? (
            <button type="button" className="bt vm pri" disabled={!pode} onClick={() => setFechando(true)}>Fechar temporada</button>
          ) : (
            <button type="button" className="bt off" disabled><Icone nome="cadeado" /> Fechar libera em {diaEMes(t.terminaEm)}</button>
          ))}
        </div>
      </header>
      <Link para="/admin/liga/temporadas" classe="link tp-volta">← Todas as temporadas</Link>
      {!pode && <p className="tp-aj">Só ADMIN e DONO mexem nas temporadas. Você vê tudo.</p>}
      {fechada && (
        <p className="tp-ok" role="status">
          Temporada fechada: {fechada.convidados} {fechada.convidados === 1 ? 'pessoa convidada' : 'pessoas convidadas'} para as finais e {fechada.marcas} {fechada.marcas === 1 ? 'marca' : 'marcas'} de elo geradas. Crie a final em Campeonatos, como oficial.
        </p>
      )}

      {t.situacao === 'ABERTA' ? <Tabelas t={t} agora={agora} lado={<Dados t={t} />} /> : t.situacao === 'FECHADA' ? <FinaisDaTemporada t={t} pode={pode} lado={<Dados t={t} />} /> : <div className="tp-corpo solo"><Dados t={t} /></div>}

      {editando && (
        <Janela titulo={`Editar ${t.nome}`} aoFechar={() => setEditando(false)}>
          <div className="jan-form">
            <FormDaTemporada
              modo={t.situacao === 'ABERTA' ? 'aberta' : 'agendada'} inicial={digitadoDe(t)} pode={pode} rotulo="Salvar"
              descartar={<button type="button" className="bt" onClick={() => setEditando(false)}>Voltar</button>}
              salvar={async (corpo) => {
                setT(lerUma(await editarTemporada(t.id, corpo)) ?? t)
                setEditando(false)
              }}
            />
          </div>
        </Janela>
      )}
      {fechando && (
        <FecharTemporada
          temporada={t} aoFechar={() => setFechando(false)}
          aoTerminar={(r) => {
            setFechada(r)
            setFechando(false)
            setTentativa((n) => n + 1)
          }}
        />
      )}
      {excluindo && <ExcluirTemporada t={t} aoFechar={() => setExcluindo(false)} />}
    </div>
  )
}

function Tabelas({ t, agora, lado }: { t: Temporada; agora: Date; lado: ReactNode }) {
  const [esporte, setEsporte] = useState<Esporte>('FUTEBOL')
  const [tabela, setTabela] = useState<Tabela | null>()
  const [erro, setErro] = useState<string>()
  const [tentativa, setTentativa] = useState(0)

  useEffect(() => {
    const c = new AbortController()
    setTabela(undefined)
    setErro(undefined)
    buscarTabelaDaTemporada(esporte, c.signal)
      .then((corpo) => setTabela(lerTabela(corpo)))
      .catch((e: unknown) => {
        if (!c.signal.aborted) setErro(erroDaTela(e))
      })
    return () => c.abort()
    // Mudar os finalistas muda a linha da final: recarrega junto com a temporada.
  }, [esporte, tentativa, t.finalistas])

  const rotulo = ESPORTES.find((e) => e.valor === esporte)?.rotulo ?? ''
  const linha = tabela ? linhaDaFinal(tabela, t.finalistas) : null
  const dias = diasPara(t.terminaEm, agora)
  return (
    <>
      <div className="tp-abas" role="tablist" aria-label="Esporte">
        {ESPORTES.map((e) => (
          <button key={e.valor} type="button" role="tab" aria-selected={e.valor === esporte} className={`tp-esp ${e.valor}`} onClick={() => setEsporte(e.valor)}>
            <i aria-hidden="true" />{e.rotulo}
          </button>
        ))}
      </div>
      <div className="tp-cartoes">
        <div className="cx"><small className="tp-rot">LINHA DAS FINAIS</small><b>{linha === null ? '—' : linha}</b><span>Pontos do {t.finalistas}º colocado</span></div>
        <div className="cx"><small className="tp-rot">FINALISTAS</small><b>{t.finalistas}</b><span>por esporte</span></div>
        <div className="cx"><small className="tp-rot">FALTAM</small><b>{dias}</b><span>{dias === 1 ? 'dia' : 'dias'} para fechar</span></div>
      </div>
      <div className="tp-corpo">
        <div>
          {erro && (
            <div className="estado cx" role="alert">
              <p className="erro">{erro}</p>
              <button type="button" className="bt sm" onClick={() => setTentativa((n) => n + 1)}>Tentar de novo</button>
            </div>
          )}
          {!erro && tabela === undefined && <p className="estado cx" role="status">Carregando a tabela…</p>}
          {!erro && tabela === null && <p className="estado cx">A tabela dessa temporada não está disponível agora.</p>}
          {tabela && <TabelaDaTemporada linhas={tabela.jogadores} finalistas={t.finalistas} minimoDeJogos={tabela.minimoDeJogos} esporte={rotulo} />}
        </div>
        {lado}
      </div>
    </>
  )
}

function Dados({ t }: { t: Temporada }) {
  return (
    <aside className="tp-dados cx" aria-label="Dados">
      <h2>Dados</h2>
      <dl>
        <div><dt>Esportes</dt><dd>{esportesDaTemporada}</dd></div>
        <div><dt>Onde vale</dt><dd>O app inteiro</dd></div>
        <div><dt>Finalistas</dt><dd>{t.finalistas} por esporte</dd></div>
        <div><dt>Começa</dt><dd>{diaEMes(t.comecaEm)}</dd></div>
        <div><dt>Termina</dt><dd>{diaEMes(t.terminaEm)}</dd></div>
      </dl>
      <p className="tp-premio">Prêmio: {t.premio.trim() || 'sem prêmio definido'}</p>
      {t.situacao === 'FECHADA' ? (
        <Link para="/admin/campeonatos" classe="bt pri">Criar a final em Campeonatos</Link>
      ) : (
        <>
          <small className="tp-rot">QUANDO FECHAR</small>
          <ul className="tp-efeitos">
            <li><Icone nome="ok" /><span><b>Convida os {t.finalistas} finalistas de cada esporte</b>Os Ídolos; sobrando vaga, os próximos em pontos.</span></li>
            <li><Icone nome="ok" /><span><b>Gera as marcas do elo em que cada um terminou</b></span></li>
            <li><Icone nome="ok" /><span><b>Puxa todo mundo para o meio e recalibra as faixas</b></span></li>
          </ul>
        </>
      )}
    </aside>
  )
}

function ExcluirTemporada({ t, aoFechar }: { t: Temporada; aoFechar: () => void }) {
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string>()

  async function excluir() {
    if (enviando) return
    setEnviando(true)
    setErro(undefined)
    try {
      await excluirTemporada(t.id)
      navegar('/admin/liga/temporadas', true)
    } catch (e) {
      setErro(erroDaTela(e))
      setEnviando(false)
    }
  }

  return (
    <Janela titulo={`Excluir a ${t.nome}?`} aoFechar={aoFechar} ocupado={enviando}>
      <div className="jan-form">
        <p className="mt">Ela ainda não abriu, então nada foi contado. Depois de aberta, não dá mais para excluir.</p>
        {erro && <p className="erro" role="alert">{erro}</p>}
        <div className="mb">
          <button type="button" className="bt" onClick={aoFechar} disabled={enviando}>Voltar</button>
          <button type="button" className="bt vm pri" onClick={() => void excluir()} disabled={enviando}>{enviando ? 'Excluindo…' : 'Excluir temporada'}</button>
        </div>
      </div>
    </Janela>
  )
}
