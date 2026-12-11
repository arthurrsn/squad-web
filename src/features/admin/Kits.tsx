import { useEffect, useState } from 'react'
import { Link } from '../../core/Link'
import { buscarKits } from './api.ts'
import { CabecaDoPerfil } from './CabecaDoPerfil'
import { erroDaTela } from './erros.ts'
import { Icone } from './Icone'
import { JanelaDeFontes } from './JanelaDeFontes'
import { JanelaDePasta } from './JanelaDePasta'
import {
  etiquetaDoKit, faixaDaPagina, lerListaDeKits, linhaDaOrigem, paginas, POR_PAGINA, rotuloDasPecas,
  type ItemDoKit, type ListaDeKits, type Situacao,
} from './regrasDosKits.ts'
import './kits.css'

const ABAS: [Situacao | null, string][] = [[null, 'Todos'], ['EM_USO', 'Em uso'], ['RASCUNHO', 'Rascunhos'], ['MODELO', 'Modelos']]

/** Kits de perfil (w13): a biblioteca de kits em cartões, com abas por situação, busca e 6 por página. */
export function Kits() {
  const [aba, setAba] = useState<Situacao | null>(null)
  const [termo, setTermo] = useState('')
  const [busca, setBusca] = useState('')
  const [pagina, setPagina] = useState(1)
  const [lista, setLista] = useState<ListaDeKits>()
  const [erro, setErro] = useState<string>()
  const [versao, setVersao] = useState(0)
  const [fontes, setFontes] = useState(false)
  const [pasta, setPasta] = useState<string | null>(null)
  const [movendo, setMovendo] = useState<ItemDoKit>()

  // A busca vai ao servidor só quando a pessoa para de digitar.
  useEffect(() => {
    const t = setTimeout(() => {
      setBusca(termo.trim())
      setPagina(1)
    }, 300)
    return () => clearTimeout(t)
  }, [termo])

  useEffect(() => {
    const controle = new AbortController()
    buscarKits(aba, busca, pasta, pagina, POR_PAGINA, controle.signal)
      .then((corpo) => {
        setLista(lerListaDeKits(corpo))
        setErro(undefined)
      })
      .catch((e: unknown) => {
        if (!controle.signal.aborted) setErro(erroDaTela(e))
      })
    return () => controle.abort()
  }, [aba, busca, pasta, pagina, versao])

  const contagem = lista?.porSituacao
  const todos = contagem ? contagem.EM_USO + contagem.RASCUNHO + contagem.MODELO : null
  const ultima = lista ? Math.max(1, Math.ceil(lista.total / POR_PAGINA)) : 1

  return (
    <>
      <div className="top">
        <div>
          <small>PRÊMIOS QUE VESTEM O PERFIL</small>
          <h1>Kits de perfil</h1>
        </div>
        <div className="kits-acs">
          <button type="button" className="bt" onClick={() => setFontes(true)}><Icone nome="fonte" />Fontes</button>
          <Link para="/admin/kits/novo" classe="bt pri"><Icone nome="mais" />Novo kit</Link>
        </div>
      </div>
      <div className="kits-filtro">
        <div className="kits-abas" role="group" aria-label="Situação do kit">
          {ABAS.map(([s, rotulo]) => {
            const n = s ? contagem?.[s] : todos
            return (
              <button
                key={rotulo}
                type="button"
                aria-pressed={aba === s}
                onClick={() => {
                  setAba(s)
                  setPagina(1)
                }}
              >
                {rotulo}
                {n !== undefined && n !== null && <i>{n}</i>}
              </button>
            )
          })}
        </div>
        <label className="busca kits-busca">
          <Icone nome="busca" />
          <span className="so-leitor">Buscar kit</span>
          <input type="search" value={termo} placeholder="Buscar kit" maxLength={60} onChange={(e) => setTermo(e.target.value)} />
        </label>
      </div>
      {lista && (lista.pastas.length > 0 || pasta) && (
        <div className="kits-pastas" role="group" aria-label="Pasta">
          {[null, ...lista.pastas.map((p) => p.nome)].map((nome) => {
            const n = nome === null ? null : lista.pastas.find((p) => p.nome === nome)?.kits
            return (
              <button
                key={nome ?? ''}
                type="button"
                className="kch"
                aria-pressed={pasta === nome}
                onClick={() => {
                  setPasta(nome)
                  setPagina(1)
                }}
              >
                {nome === null ? 'Todas as pastas' : <><Icone nome="pasta" />{nome}</>}
                {n !== null && n !== undefined && <i>{n}</i>}
              </button>
            )
          })}
        </div>
      )}
      {erro ? (
        <div className="cx estado" role="alert">
          <p>{erro}</p>
          <button type="button" className="bt" onClick={() => setVersao((v) => v + 1)}>Tentar de novo</button>
        </div>
      ) : !lista ? (
        <p className="cx estado" role="status">Carregando os kits…</p>
      ) : lista.itens.length === 0 ? (
        <div className="cx vazio-vg">
          <div className="ok-g"><Icone nome="coroa" /></div>
          <h2>{busca ? 'Nenhum kit achado' : 'Nenhum kit aqui'}</h2>
          <p>{busca ? `Nenhum kit com “${busca}”.` : 'Monte um kit com capa, moldura, selo, cores, fonte e efeito para virar prêmio de campeonato.'}</p>
          {!busca && <Link para="/admin/kits/novo" classe="bt pri"><Icone nome="mais" />Novo kit</Link>}
        </div>
      ) : (
        <>
          <ul className="kg">
            {lista.itens.map((k) => {
              const tag = etiquetaDoKit(k.situacao)
              return (
                <li key={k.id} className="kli">
                  <Link para={`/admin/kits/${encodeURIComponent(k.id)}`} classe="kc">
                    <CabecaDoPerfil capaUrl={k.miniaturaUrl} classe="kcab-card" />
                    <span className="kc-t">
                      <span className="l1"><b>{k.nome}</b><span className={`tag ${tag.classe}`}>{tag.texto}</span></span>
                      <span>{linhaDaOrigem(k)}</span>
                      <small>{rotuloDasPecas(k.pecas) || 'SEM PEÇAS: TUDO NO PADRÃO'}</small>
                    </span>
                  </Link>
                  <button type="button" className="kc-pasta" onClick={() => setMovendo(k)} aria-label={`Pasta de ${k.nome}`}>
                    <Icone nome="pasta" />{k.pasta ?? 'Pôr na pasta'}
                  </button>
                </li>
              )
            })}
          </ul>
          <nav className="kits-pag" aria-label="Páginas de kits">
            <span>{faixaDaPagina(pagina, lista.total)}</span>
            <div className="pgs">
              <button type="button" aria-label="Página anterior" disabled={pagina <= 1} onClick={() => setPagina(pagina - 1)}>‹</button>
              {paginas(pagina, lista.total).map((n) => (
                <button key={n} type="button" aria-current={n === pagina ? 'page' : undefined} onClick={() => setPagina(n)}>{n}</button>
              ))}
              <button type="button" aria-label="Próxima página" disabled={pagina >= ultima} onClick={() => setPagina(pagina + 1)}>›</button>
            </div>
          </nav>
        </>
      )}
      {fontes && <JanelaDeFontes aoFechar={() => setFontes(false)} />}
      {movendo && lista && (
        <JanelaDePasta
          kit={movendo}
          pastas={lista.pastas.map((p) => p.nome)}
          aoFechar={() => setMovendo(undefined)}
          aoMover={(nova) => {
            setMovendo(undefined)
            // Saiu da pasta aberta e ela ficou vazia: volta para todas.
            if (pasta && nova !== pasta && lista.pastas.find((p) => p.nome === pasta)?.kits === 1) setPasta(null)
            setVersao((v) => v + 1)
          }}
        />
      )}
    </>
  )
}
