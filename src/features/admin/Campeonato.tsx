import { useCallback, useEffect, useState } from 'react'
import { navegar, segurarSaida } from '../../core/caminho.ts'
import { Link } from '../../core/Link'
import { AbaArte } from './AbaArte'
import { AbaDados } from './AbaDados'
import { AbaFeed } from './AbaFeed'
import { AbaOrganizar } from './AbaOrganizar'
import { AbaPremio } from './AbaPremio'
import { buscarCampeonato } from './api.ts'
import { etiquetaDaSituacao, textoDaFalta, type Falta } from './campeonatos.ts'
import { erroDaTela } from './erros.ts'
import type { Eu } from './eu.ts'
import { faltaParaPublicar, lerFicha, type Ficha } from './fichaDoCampeonato.ts'
import { Icone } from './Icone'
import { Janela } from './Janela'
import { JanelaPublicar } from './JanelasDaLista'
import { linkDaAba, type AbaDoCampeonato, type SubDeOrganizar } from './rotas.ts'
import './campeonatos.css'

/** O que a aba com alteração não salva entrega para o "Sair sem salvar?". */
export type Sujo = { oQue: string; salvar: () => Promise<boolean> } | null

const ABAS: { aba: AbaDoCampeonato; rotulo: string }[] = [
  { aba: 'dados', rotulo: 'Dados' },
  { aba: 'arte', rotulo: 'Arte e cores' },
  { aba: 'premio', rotulo: 'Prêmio de perfil' },
  { aba: 'feed', rotulo: 'No feed' },
  { aba: 'organizar', rotulo: 'Organizar' },
]

const PRONTO: { falta: Falta; rotulo: string }[] = [
  { falta: 'DATAS', rotulo: 'Datas' },
  { falta: 'DADOS', rotulo: 'Local no mapa' },
  { falta: 'ARTE', rotulo: 'Arte' },
  { falta: 'KIT_CAMPEAO', rotulo: 'Kit do campeão' },
]

type Props = { eu: Eu; id: string | null; aba: AbaDoCampeonato; sub: SubDeOrganizar; jogo: string | null }

/** Um campeonato da Squad (w03–w07): cabeçalho, o que falta para publicar e as cinco abas. */
export function Campeonato({ eu, id, aba, sub, jogo }: Props) {
  const [ficha, setFicha] = useState<Ficha | null | undefined>(id ? undefined : null)
  const [erro, setErro] = useState<string>()
  const [versao, setVersao] = useState(0)
  const [sujo, setSujo] = useState<Sujo>(null)
  const [saindoPara, setSaindoPara] = useState<string | null>(null)
  const [salvandoParaSair, setSalvandoParaSair] = useState(false)
  const [publicando, setPublicando] = useState(false)
  const [aviso, setAviso] = useState<string>()

  useEffect(() => {
    if (!id) return
    const controle = new AbortController()
    buscarCampeonato(id, controle.signal)
      .then((corpo) => {
        setFicha(lerFicha(corpo))
        setErro(undefined)
      })
      .catch((e: unknown) => {
        if (!controle.signal.aborted) setErro(erroDaTela(e))
      })
    return () => controle.abort()
  }, [id, versao])

  // Com alteração não salva, sair da aba ou do campeonato pergunta antes; fechar a aba do navegador também.
  useEffect(() => {
    if (!sujo) return
    const soltar = segurarSaida((para) => {
      if (para === location.pathname + location.search) return true
      setSaindoPara(para)
      return false
    })
    const antesDeFechar = (e: BeforeUnloadEvent) => e.preventDefault()
    addEventListener('beforeunload', antesDeFechar)
    return () => {
      soltar()
      removeEventListener('beforeunload', antesDeFechar)
    }
  }, [sujo])

  const aoMudarSujo = useCallback((s: Sujo) => setSujo(s), [])
  const aoSalvo = useCallback((nova: Ficha) => {
    setFicha(nova)
    setSujo(null)
  }, [])

  async function salvarESair() {
    if (!sujo || !saindoPara) return
    setSalvandoParaSair(true)
    const ok = await sujo.salvar()
    setSalvandoParaSair(false)
    const para = saindoPara
    setSaindoPara(null)
    if (ok) navegar(para, false, true)
  }

  if (erro && !ficha) {
    return (
      <div className="cx estado" role="alert">
        <p>{erro}</p>
        <button type="button" className="bt" onClick={() => setVersao((v) => v + 1)}>Tentar de novo</button>
        <Link para="/admin/campeonatos" classe="bt">Voltar aos campeonatos</Link>
      </div>
    )
  }
  if (ficha === undefined) return <p className="cx estado" role="status">Carregando o campeonato…</p>
  if (id && ficha === null) {
    return (
      <div className="cx estado" role="alert">
        <p>Não deu para ler este campeonato.</p>
        <Link para="/admin/campeonatos" classe="bt">Voltar aos campeonatos</Link>
      </div>
    )
  }

  const rascunho = !ficha || ficha.situacao === 'RASCUNHO'
  const falta = ficha ? faltaParaPublicar(ficha) : null
  const etiqueta = etiquetaDaSituacao(ficha?.situacao ?? 'RASCUNHO')
  const nome = ficha?.dados.nome || 'Novo campeonato'
  return (
    <>
      <div className="top cp-top">
        <div>
          <small>
            <Link para="/admin/campeonatos" classe="cp-volta">CAMPEONATOS</Link> · {rascunho ? 'RASCUNHO' : nome.toUpperCase()}
          </small>
          <h1>{nome}</h1>
        </div>
        <div className="cp-acs">
          <span className={`tag ${etiqueta.classe}`}>{etiqueta.texto}</span>
          {rascunho && ficha && (eu.podeCriarCampeonato ? (
            <button type="button" className="bt pri" disabled={(falta?.length ?? 1) > 0} onClick={() => setPublicando(true)}>Publicar</button>
          ) : (
            <span className="bt off" aria-disabled="true"><Icone nome="cadeado" /> Publicar é com administrador</span>
          ))}
        </div>
      </div>
      {rascunho && ficha && falta && falta.length > 0 && (
        <div className="cp-falta" role="status">
          <span className="cp-falta-t"><Icone nome="x" /><b>Para publicar falta:</b> {textoDaFalta(falta)}.</span>
          <span className="cp-pronto">
            {PRONTO.filter((p) => !falta.includes(p.falta)).map((p) => (
              <span key={p.falta}><Icone nome="ok" /> {p.rotulo}</span>
            ))}
          </span>
        </div>
      )}
      {aviso && <p className="aviso-ok" role="status">{aviso}</p>}
      <nav className="abas cp-abas" aria-label="Partes do campeonato">
        {ABAS.map((a) => {
          const on = a.aba === aba
          const pendentes = a.aba === 'organizar' && ficha && !rascunho && ficha.pendentes > 0 ? ficha.pendentes : 0
          if (!id) {
            return (
              <span key={a.aba} className={on ? 'cp-aba on' : 'cp-aba off'} aria-disabled={!on || undefined} title={on ? undefined : 'Salve os dados primeiro'}>
                {a.rotulo}
              </span>
            )
          }
          return (
            <Link key={a.aba} para={linkDaAba(id, a.aba)} classe={on ? 'cp-aba on' : 'cp-aba'} atual={on}>
              {a.rotulo}
              {pendentes > 0 && <em>{pendentes} PENDENTES</em>}
            </Link>
          )
        })}
      </nav>
      {aba === 'dados' && <AbaDados ficha={ficha} aoSalvo={aoSalvo} aoMudarSujo={aoMudarSujo} />}
      {ficha && aba === 'arte' && <AbaArte key={ficha.id} ficha={ficha} aoSalvo={aoSalvo} aoMudarSujo={aoMudarSujo} />}
      {ficha && aba === 'premio' && <AbaPremio key={ficha.id} ficha={ficha} aoSalvo={aoSalvo} aoMudarSujo={aoMudarSujo} />}
      {ficha && aba === 'feed' && <AbaFeed key={ficha.id} ficha={ficha} aoSalvo={aoSalvo} aoMudarSujo={aoMudarSujo} />}
      {ficha && aba === 'organizar' && (
        <AbaOrganizar ficha={ficha} sub={sub} jogo={jogo} aoMudar={() => setVersao((v) => v + 1)} />
      )}
      {saindoPara && sujo && (
        <Janela titulo="Sair sem salvar?" aoFechar={() => setSaindoPara(null)} ocupado={salvandoParaSair}>
          <p className="mt">Você mudou {sujo.oQue} {ficha ? `do ${ficha.dados.nome}` : ''}. Se sair agora, essas mudanças se perdem.</p>
          <div className="mb">
            <button type="button" className="bt" disabled={salvandoParaSair} onClick={() => { const para = saindoPara; setSaindoPara(null); setSujo(null); navegar(para, false, true) }}>
              Sair sem salvar
            </button>
            <button type="button" className="bt pri" disabled={salvandoParaSair} onClick={() => void salvarESair()}>
              {salvandoParaSair ? 'Salvando…' : 'Salvar e sair'}
            </button>
          </div>
        </Janela>
      )}
      {publicando && ficha && (
        <JanelaPublicar
          id={ficha.id}
          ficha={ficha}
          aoFechar={() => setPublicando(false)}
          aoPublicado={() => {
            setPublicando(false)
            setAviso(`${ficha.dados.nome} foi publicado. Já aparece no app.`)
            setVersao((v) => v + 1)
          }}
        />
      )}
    </>
  )
}
