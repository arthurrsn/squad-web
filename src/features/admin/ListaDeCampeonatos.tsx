import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { navegar } from '../../core/caminho.ts'
import { Link } from '../../core/Link'
import { buscarCampeonatos } from './api.ts'
import {
  ABAS_DA_LISTA,
  contagemDaAba,
  corDoEsporte,
  datasDaLinha,
  etiquetaDaSituacao,
  linkDoCampeonato,
  lerLista,
  nomeDoEsporte,
  opcoesDoMenu,
  precisaDeVoce,
  premioDaLinha,
  timesDaLinha,
  type AcaoDoMenu,
  type ItemDaLista,
  type ListaDeCampeonatos,
  type SituacaoDoCampeonato,
} from './campeonatos.ts'
import { erroDaTela } from './erros.ts'
import type { Eu } from './eu.ts'
import { Icone } from './Icone'
import { JanelaCancelar, JanelaDuplicar, JanelaPublicar } from './JanelasDaLista'
import { Paginacao } from './Paginacao'
import { faixaDaPagina, paginaNoNovoTamanho, tamanhoDaPagina, totalDePaginas } from './posts.ts'
import './campeonatos.css'

const ESPERA_DA_BUSCA_MS = 300

function assinarLargura(aviso: () => void) {
  addEventListener('resize', aviso)
  return () => removeEventListener('resize', aviso)
}
const tamanhoAgora = () => tamanhoDaPagina(innerWidth)

type Resultado = { chave: string; lista?: ListaDeCampeonatos; erro?: string }
type Aberta = { tipo: 'publicar' | 'duplicar' | 'cancelar'; item: ItemDaLista } | null

/** Campeonatos da Squad (w02): abas por situação, busca, página de 10/8/5 e as janelas de cada linha. */
export function Campeonatos({ eu, buscaInicial }: { eu: Eu; buscaInicial: string | null }) {
  const tamanho = useSyncExternalStore(assinarLargura, tamanhoAgora)
  const [tamanhoUsado, setTamanhoUsado] = useState(tamanho)
  const [situacao, setSituacao] = useState<SituacaoDoCampeonato | null>(null)
  const [digitada, setDigitada] = useState(buscaInicial ?? '')
  const [busca, setBusca] = useState(buscaInicial ?? '')
  const [pagina, setPagina] = useState(1)
  const [versao, setVersao] = useState(0)
  const [resultado, setResultado] = useState<Resultado>()
  const [aberta, setAberta] = useState<Aberta>(null)
  const [aviso, setAviso] = useState<string>()
  const podeCriar = eu.podeCriarCampeonato

  if (tamanho !== tamanhoUsado) {
    setTamanhoUsado(tamanho)
    setPagina(paginaNoNovoTamanho(pagina, tamanhoUsado, tamanho))
  }

  useEffect(() => {
    const nova = digitada.trim()
    if (nova === busca) return
    const espera = setTimeout(() => {
      setBusca(nova)
      setPagina(1)
    }, ESPERA_DA_BUSCA_MS)
    return () => clearTimeout(espera)
  }, [digitada, busca])

  const chave = JSON.stringify([situacao, busca, pagina, tamanho, versao])
  useEffect(() => {
    const controle = new AbortController()
    buscarCampeonatos({ situacao, busca, pagina, tamanho }, controle.signal)
      .then((corpo) => setResultado({ chave, lista: lerLista(corpo) }))
      .catch((e: unknown) => {
        if (!controle.signal.aborted) setResultado((r) => ({ chave, lista: r?.lista, erro: erroDaTela(e) }))
      })
    return () => controle.abort()
  }, [chave, situacao, busca, pagina, tamanho])

  const dados = resultado?.lista
  const carregando = resultado?.chave !== chave
  const paginas = dados ? totalDePaginas(dados.total, tamanho) : 1
  if (dados && !carregando && dados.itens.length === 0 && pagina > paginas) setPagina(paginas)

  function aoMudou(mensagem: string) {
    setAberta(null)
    setAviso(mensagem)
    setVersao((v) => v + 1)
  }

  function agir(acao: AcaoDoMenu | 'publicar', item: ItemDaLista) {
    setAviso(undefined)
    if (acao === 'abrir') navegar(linkDoCampeonato(item.id))
    else if (acao === 'publicar' || acao === 'duplicar' || acao === 'cancelar') setAberta({ tipo: acao, item })
  }

  return (
    <>
      <div className="top cl-top">
        <div>
          <small>CAMPEONATOS DA SQUAD</small>
          <h1>Campeonatos</h1>
        </div>
        {podeCriar ? (
          <Link para="/admin/campeonatos/novo" classe="bt pri cl-novo"><Icone nome="mais" /> Novo campeonato</Link>
        ) : (
          <span className="bt off cl-novo" aria-disabled="true"><Icone nome="cadeado" /> Criar é com administrador</span>
        )}
      </div>
      <div className="cl-filtros">
        <div className="abas" role="group" aria-label="Situação">
          {ABAS_DA_LISTA.map((a) => (
            <button
              key={a.rotulo}
              type="button"
              aria-pressed={situacao === a.situacao}
              onClick={() => {
                setSituacao(a.situacao)
                setPagina(1)
              }}
            >
              {a.rotulo} {dados && <em>{contagemDaAba(dados.porSituacao, a.situacao)}</em>}
            </button>
          ))}
        </div>
        <label className="busca">
          <Icone nome="busca" />
          <span className="so-leitor">Buscar campeonato</span>
          <input type="search" value={digitada} maxLength={100} placeholder="Buscar campeonato" onChange={(e) => setDigitada(e.target.value)} />
        </label>
      </div>
      {aviso && <p className="aviso-ok" role="status">{aviso}</p>}
      <Lista
        dados={dados}
        erro={resultado?.erro}
        carregando={carregando}
        busca={busca}
        podeCriar={podeCriar}
        agir={agir}
        aoTentar={() => setVersao((v) => v + 1)}
        rodape={
          dados && dados.total > 0 ? (
            <Paginacao
              pagina={pagina}
              paginas={paginas}
              faixa={`${faixaDaPagina(pagina, tamanho, dados.total)} · rascunhos e o que precisa de você primeiro`}
              irPara={setPagina}
            />
          ) : null
        }
      />
      <p className="aj cl-nota">
        Só campeonato da Squad nasce aqui. O da galera continua sendo criado no app e não entra na vitrine do perfil.
        Rascunho não aparece no app.
      </p>
      {aberta?.tipo === 'publicar' && (
        <JanelaPublicar id={aberta.item.id} aoFechar={() => setAberta(null)} aoPublicado={() => aoMudou(`${aberta.item.nome} foi publicado.`)} />
      )}
      {aberta?.tipo === 'duplicar' && <JanelaDuplicar item={aberta.item} aoFechar={() => setAberta(null)} />}
      {aberta?.tipo === 'cancelar' && (
        <JanelaCancelar item={aberta.item} aoFechar={() => setAberta(null)} aoCancelado={() => aoMudou(`${aberta.item.nome} foi cancelado.`)} />
      )}
    </>
  )
}

type ListaProps = {
  dados?: ListaDeCampeonatos
  erro?: string
  carregando: boolean
  busca: string
  podeCriar: boolean
  agir: (acao: AcaoDoMenu | 'publicar', item: ItemDaLista) => void
  aoTentar: () => void
  rodape: ReactNode
}

function Lista({ dados, erro, carregando, busca, podeCriar, agir, aoTentar, rodape }: ListaProps) {
  if (erro && !carregando) {
    return (
      <div className="cx estado" role="alert">
        <p>{erro}</p>
        <button type="button" className="bt" onClick={aoTentar}>Tentar de novo</button>
      </div>
    )
  }
  if (!dados) return <p className="cx estado" role="status">Carregando os campeonatos…</p>
  if (dados.itens.length === 0 && !carregando) {
    return (
      <div className="cx vazio-vg">
        <div className="ok-g"><Icone nome="trofeu" /></div>
        <h2>{busca ? 'Nada achado' : 'Nenhum campeonato aqui'}</h2>
        <p>{busca ? `Nenhum campeonato com “${busca}” no nome ou no local.` : 'Os campeonatos nesta situação aparecem aqui.'}</p>
      </div>
    )
  }
  return (
    <div className="cx cl-tab" aria-busy={carregando}>
      <div className="cl-cab" aria-hidden="true">
        <span className="c-camp">CAMPEONATO</span>
        <span>DATAS</span>
        <span>TIMES</span>
        <span>PRECISA DE VOCÊ</span>
        <span className="c-pre">PRÊMIO DE PERFIL</span>
        <span>SITUAÇÃO</span>
      </div>
      <ul>
        {dados.itens.map((i) => (
          <Linha key={i.id} item={i} podeCriar={podeCriar} agir={agir} />
        ))}
      </ul>
      <div className="cl-pe">{rodape}</div>
    </div>
  )
}

export function ArteDaLinha({ item }: { item: Pick<ItemDaLista, 'arteUrl' | 'esporte'> }) {
  if (!item.arteUrl) return <span className="cl-arte sem" aria-label="Sem arte">SEM<br />ARTE</span>
  return (
    <span className="cl-arte" style={{ borderBottomColor: corDoEsporte(item.esporte) }}>
      <img src={item.arteUrl} alt="" loading="lazy" />
    </span>
  )
}

function Linha({ item, podeCriar, agir }: { item: ItemDaLista; podeCriar: boolean; agir: ListaProps['agir'] }) {
  const precisa = precisaDeVoce(item)
  const premio = premioDaLinha(item)
  const etiqueta = etiquetaDaSituacao(item.situacao)
  const rascunho = item.situacao === 'RASCUNHO'
  const publicavel = rascunho && item.falta.length === 0
  return (
    <li className="cl-ln">
      <ArteDaLinha item={item} />
      <div className="c-nome">
        <Link para={linkDoCampeonato(item.id)} classe="cl-tit">{item.nome}</Link>
        <span className="cl-esp">
          <i style={{ background: corDoEsporte(item.esporte) }} aria-hidden="true" />
          <b>{nomeDoEsporte(item.esporte)}</b> {item.local}
        </span>
      </div>
      <span className="c-dat"><span className="rotc">DATAS </span>{datasDaLinha(item)}</span>
      <span className="c-tim"><span className="rotc">TIMES </span>{timesDaLinha(item)}</span>
      <span className="c-pv">
        {precisa.tipo === 'atalhos'
          ? precisa.atalhos.map((a) => <Link key={a.texto} para={a.para} classe="cl-atalho">{a.texto}</Link>)
          : <span className={precisa.tipo === 'falta' ? 'cl-falta' : precisa.tipo === 'pronto' ? 'cl-pronto' : 'cl-nada'}>{precisa.texto}</span>}
      </span>
      <span className={premio.alerta ? 'c-pre cl-falta' : 'c-pre'}><span className="rotc">PRÊMIO </span>{premio.texto}</span>
      <span className="c-st"><span className={`tag ${etiqueta.classe}`}>{etiqueta.texto}</span></span>
      <span className="c-ac">
        {rascunho && podeCriar && (
          <button
            type="button"
            className="bt sm cl-pub"
            disabled={!publicavel}
            title={publicavel ? undefined : 'Falta preencher para publicar'}
            onClick={() => agir('publicar', item)}
          >
            Publicar
          </button>
        )}
        <MenuDaLinha item={item} podeCriar={podeCriar} agir={agir} />
      </span>
    </li>
  )
}

/** O ⋯ da linha (w02-campeonatos-menu). No tablet o Publicar do rascunho entra aqui. */
function MenuDaLinha({ item, podeCriar, agir }: { item: ItemDaLista; podeCriar: boolean; agir: ListaProps['agir'] }) {
  const [aberto, setAberto] = useState(false)
  const ref = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!aberto) return
    const fora = (e: PointerEvent) => {
      if (!ref.current?.contains(e.target as Node)) setAberto(false)
    }
    addEventListener('pointerdown', fora)
    return () => removeEventListener('pointerdown', fora)
  }, [aberto])

  const opcoes = opcoesDoMenu(item.situacao, podeCriar)
  const algumaTravada = opcoes.some((o) => o.travada && o.acao !== 'ver-no-app')
  const publicavel = item.situacao === 'RASCUNHO' && item.falta.length === 0
  return (
    <div
      className="cl-menu"
      ref={ref}
      onKeyDown={(e) => {
        if (e.key === 'Escape' && aberto) {
          e.stopPropagation()
          setAberto(false)
        }
      }}
    >
      <button type="button" className="cl-mais" aria-haspopup="menu" aria-expanded={aberto} aria-label={`Mais ações de ${item.nome}`} onClick={() => setAberto(!aberto)}>
        <span aria-hidden="true">•••</span>
      </button>
      {aberto && (
        <div className="cl-pop" role="menu">
          {item.situacao === 'RASCUNHO' && podeCriar && (
            <button type="button" role="menuitem" className="so-tablet" disabled={!publicavel} onClick={() => { setAberto(false); agir('publicar', item) }}>
              <Icone nome="enviar" /> Publicar
            </button>
          )}
          {opcoes.map((o) => (
            <button
              key={o.acao}
              type="button"
              role="menuitem"
              className={o.acao === 'cancelar' && !o.travada ? 'vm' : undefined}
              aria-disabled={o.travada || undefined}
              onClick={() => {
                if (o.travada) return
                setAberto(false)
                agir(o.acao, item)
              }}
            >
              <Icone nome={o.travada ? 'cadeado' : o.acao === 'abrir' ? 'dir' : o.acao === 'ver-no-app' ? 'olho' : o.acao === 'duplicar' ? 'mais' : 'x'} />
              {o.rotulo}
              {o.acao === 'ver-no-app' && <em>DEPOIS</em>}
            </button>
          ))}
          {algumaTravada && <p className="cl-pop-nota">Duplicar e cancelar são com administrador.</p>}
        </div>
      )}
    </div>
  )
}
