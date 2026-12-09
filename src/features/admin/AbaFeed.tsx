import { useEffect, useRef, useState } from 'react'
import icone from '../../assets/icone-squad.png'
import { mandarMelhoresMomentos, salvarFeed } from './api.ts'
import type { Sujo } from './Campeonato'
import { EditorDoMomento } from './EditorDoMomento'
import { erroDoCampo } from '../../core/api/erros.ts'
import { mensagemDoErro, perdeuOPainel } from './erros.ts'
import type { Ficha } from './fichaDoCampeonato.ts'
import { Icone } from './Icone'
import { objeto } from './ler.ts'
import {
  corpoDoFeed,
  erroDoMomento,
  etiquetaDoMomento,
  lerMomentos,
  MOMENTOS,
  numerosDoMomento,
  textoDeExemplo,
  type Momento,
  type TipoDeMomento,
} from './momentos.ts'
import { ROXO, textoSobre, VERDE } from './posts.ts'

type Props = { ficha: Ficha; aoSalvo: (f: Ficha) => void; aoMudarSujo: (s: Sujo) => void }

/** No feed (w06): os cinco momentos do campeonato que saem como Post da Squad, cada um ligado ou não. */
export function AbaFeed({ ficha, aoSalvo, aoMudarSujo }: Props) {
  const [inicial, setInicial] = useState(ficha.momentos)
  const [momentos, setMomentos] = useState(ficha.momentos)
  const [aberto, setAberto] = useState<TipoDeMomento | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [mandando, setMandando] = useState(false)
  const [erro, setErro] = useState<string>()
  const [salvo, setSalvo] = useState<string>()
  const [agora] = useState(() => new Date())

  const corpo = corpoDoFeed(momentos)
  const mudou = JSON.stringify(corpo) !== JSON.stringify(corpoDoFeed(inicial))
  const erros = new Map(momentos.map((m) => [m.tipo, erroDoMomento(m)]))
  const comErro = [...erros.values()].filter(Boolean).length
  const rascunho = ficha.situacao === 'RASCUNHO'

  function guardar(corpoDaResposta: unknown) {
    const lidos = lerMomentos(objeto(corpoDaResposta)?.momentos)
    setInicial(lidos)
    setMomentos(lidos)
    aoSalvo({ ...ficha, momentos: lidos })
  }

  const salvarRef = useRef<() => Promise<boolean>>(async () => false)
  async function salvar() {
    if (comErro > 0) {
      setErro('Arrume os momentos marcados antes de salvar.')
      return false
    }
    setSalvando(true)
    setErro(undefined)
    try {
      guardar(await salvarFeed(ficha.id, corpo))
      setSalvo('Salvo.')
      return true
    } catch (e: unknown) {
      perdeuOPainel(e)
      setErro(erroDoCampo(e, 'texto') ?? mensagemDoErro(e))
      return false
    } finally {
      setSalvando(false)
    }
  }
  useEffect(() => {
    salvarRef.current = salvar
  })

  useEffect(() => {
    aoMudarSujo(mudou ? { oQue: 'os momentos do feed', salvar: () => salvarRef.current() } : null)
  }, [mudou, aoMudarSujo])
  useEffect(() => () => aoMudarSujo(null), [aoMudarSujo])

  function mudar(tipo: TipoDeMomento, parte: Partial<Momento>) {
    setMomentos((ms) => ms.map((m) => (m.tipo === tipo ? { ...m, ...parte } : m)))
    setSalvo(undefined)
  }

  async function mandar() {
    if (mudou && !(await salvar())) return
    setMandando(true)
    setErro(undefined)
    try {
      guardar(await mandarMelhoresMomentos(ficha.id))
      setSalvo('Melhores momentos no ar.')
    } catch (e: unknown) {
      perdeuOPainel(e)
      setErro(mensagemDoErro(e))
    } finally {
      setMandando(false)
    }
  }

  const naPrevia = momentos.find((m) => m.tipo === aberto) ?? momentos.find((m) => m.ligado) ?? momentos[0]
  return (
    <div className="cp-corpo">
      <form className="pds-form cfm" noValidate onSubmit={(e) => { e.preventDefault(); void salvar() }}>
        {rascunho ? (
          <p className="aviso2">Rascunho: nenhum momento sai até você publicar o campeonato. Dá para deixar tudo pronto.</p>
        ) : (
          <p className="cp-nota-vd">
            <b>Cada momento ligado sai como Post da Squad</b> no topo da Resenha de quem joga o esporte na região do
            campeonato. Desligado, não sai.
          </p>
        )}
        <ul className="fd-l">
          {MOMENTOS.map((info) => {
            const m = momentos.find((x) => x.tipo === info.tipo)
            if (!m) return null
            const etiqueta = etiquetaDoMomento(m, agora)
            const numeros = numerosDoMomento(m)
            const aberta = aberto === m.tipo
            const erroDele = erros.get(m.tipo) ?? null
            return (
              <li key={m.tipo} className={aberta ? 'fd-ln on' : 'fd-ln'}>
                <div className="fd-cab">
                  {m.arteUrl ? (
                    <img className="fd-capa" src={m.arteUrl} alt="" loading="lazy" />
                  ) : (
                    <span className="fd-capa" style={{ background: info.corDaCapa }}>{info.capa}</span>
                  )}
                  <div className="fd-tx">
                    <b>{info.titulo}{erroDele && <span className="tag vm">ARRUMAR</span>}</b>
                    <span>{info.quando}</span>
                    <span>
                      <span className={`tag ${etiqueta.classe}`}>{etiqueta.texto}</span>
                      {numeros && <span className="aj"> {numeros}</span>}
                    </span>
                  </div>
                  <label className="tgl">
                    <span className="so-leitor">Ligar {info.titulo}</span>
                    <input type="checkbox" role="switch" checked={m.ligado} onChange={(e) => mudar(m.tipo, { ligado: e.target.checked })} />
                    <i aria-hidden="true" />
                  </label>
                  <button type="button" className="bt sm" aria-expanded={aberta} onClick={() => setAberto(aberta ? null : m.tipo)}>
                    {aberta ? 'Fechar' : 'Editar'} <Icone nome="dir" />
                  </button>
                </div>
                {aberta && (
                  <>
                    <EditorDoMomento m={m} erro={erroDele} aoMudar={(p) => mudar(m.tipo, p)} />
                    {m.tipo === 'MELHORES_MOMENTOS' && (
                      <div className="fd-mandar">
                        <span className="aj">Sai uma vez, quando você mandar. As fotos precisam estar salvas.</span>
                        <button type="button" className="bt pri" disabled={mandando || salvando || rascunho || m.fotos.length === 0} onClick={() => void mandar()}>
                          {mandando ? 'Mandando…' : 'Mandar agora'}
                        </button>
                      </div>
                    )}
                  </>
                )}
              </li>
            )
          })}
        </ul>
        <div className="pf-pe cp-pe">
          {erro && <p className="erro" role="alert">{erro}</p>}
          <div className="cp-pe-l">
            <span className={mudou ? 'cp-sujo' : 'aj'} role="status">
              {comErro > 0 ? `${comErro} ${comErro === 1 ? 'momento para arrumar' : 'momentos para arrumar'}` : mudou ? 'Alterações não salvas' : salvo ?? `${momentos.filter((m) => m.ligado).length} de 5 momentos ligados`}
            </span>
            <div className="pf-b">
              {mudou && <button type="button" className="bt" disabled={salvando} onClick={() => { setMomentos(inicial); setErro(undefined) }}>Descartar</button>}
              <button type="submit" className="bt pri" disabled={salvando || !mudou}>{salvando ? 'Salvando…' : aberto === 'MELHORES_MOMENTOS' ? 'Salvar rascunho' : 'Salvar'}</button>
            </div>
          </div>
        </div>
      </form>
      {naPrevia && <CardDoMomento m={naPrevia} local={ficha.dados.localNome ?? ''} />}
    </div>
  )
}

/** O card do momento como sai no topo da Resenha; as chaves aparecem com um dia de exemplo. */
function CardDoMomento({ m, local }: { m: Momento; local: string }) {
  const info = MOMENTOS.find((x) => x.tipo === m.tipo)
  const borda = m.corDaBorda ?? ROXO
  const corDoBotao = m.corBotao ?? VERDE
  const texto = textoDeExemplo(m.texto.trim(), local)
  const capa = m.tipo === 'MELHORES_MOMENTOS' ? m.fotos[0]?.url ?? m.arteUrl : m.arteUrl
  return (
    <aside className="pv" aria-label="Prévia do momento no app">
      <small className="pv-k">ASSIM APARECE NO APP · {info?.titulo.toUpperCase()}</small>
      <div className="pv-cel">
        <article className="pv-card" style={{ borderColor: borda, boxShadow: `0 0 32px ${borda}40` }}>
          <header>
            <img src={icone} alt="" width={30} height={30} />
            <div>
              <b>Squad</b>
              <small>CAMPEONATO OFICIAL</small>
            </div>
          </header>
          {capa ? (
            <img className="pv-arte" src={capa} alt="A imagem do momento" />
          ) : (
            <div className="pv-arte vazia" style={{ background: info?.corDaCapa }}>{info?.capa}</div>
          )}
          <div className="pv-pe">
            {texto && <p>{texto}</p>}
            <span className="pv-bot" style={{ background: corDoBotao, color: textoSobre(corDoBotao) }}>
              {m.botaoTexto.trim() || 'Ver campeonato'}
            </span>
          </div>
        </article>
      </div>
      <p className="aj">{m.texto.includes('{') ? 'As chaves aparecem com um dia de exemplo.' : 'O card muda junto com o formulário.'}</p>
    </aside>
  )
}
