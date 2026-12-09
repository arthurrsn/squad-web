import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { buscarPosts } from './api.ts'
import { erroDaTela } from './erros.ts'
import { FormDoPost } from './FormDoPost'
import { Icone } from './Icone'
import {
  ABAS,
  contagemDaAba,
  etiquetaDoPost,
  faixaDaPagina,
  lerPagina,
  numerosDoPost,
  paginaNoNovoTamanho,
  paginasVisiveis,
  periodoDoPost,
  publicoDoPost,
  ROXO,
  tamanhoDaPagina,
  textoSobre,
  totalDePaginas,
  type PaginaDePosts,
  type PostNaLista,
  type SituacaoDoPost,
} from './posts.ts'
import './posts.css'

const ESPERA_DA_BUSCA_MS = 300

function assinarLargura(aviso: () => void) {
  addEventListener('resize', aviso)
  return () => removeEventListener('resize', aviso)
}

const tamanhoAgora = () => tamanhoDaPagina(innerWidth)

type Resultado = { chave: string; pagina?: PaginaDePosts; erro?: string }

/** Posts da Squad (w08): a lista por situação com busca e paginação, o formulário de novo ou editar e a prévia. */
export function PostsDaSquad({ aoMudar }: { aoMudar: () => void }) {
  const tamanho = useSyncExternalStore(assinarLargura, tamanhoAgora)
  const [tamanhoUsado, setTamanhoUsado] = useState(tamanho)
  const [situacao, setSituacao] = useState<SituacaoDoPost | null>(null)
  const [digitada, setDigitada] = useState('')
  const [busca, setBusca] = useState('')
  const [pagina, setPagina] = useState(1)
  const [versao, setVersao] = useState(0)
  const [resultado, setResultado] = useState<Resultado>()
  const [editando, setEditando] = useState<PostNaLista | null>(null)
  const [chaveDoForm, setChaveDoForm] = useState(0)
  const [aviso, setAviso] = useState<string>()
  const formRef = useRef<HTMLElement>(null)

  // Mudou de celular para tablet (ou girou a tela): a página continua mostrando o primeiro post que estava nela.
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
    buscarPosts({ situacao, busca, pagina, tamanho }, controle.signal)
      .then((corpo) => setResultado({ chave, pagina: lerPagina(corpo) }))
      .catch((e: unknown) => {
        if (!controle.signal.aborted) setResultado((r) => ({ chave, pagina: r?.pagina, erro: erroDaTela(e) }))
      })
    return () => controle.abort()
  }, [chave, situacao, busca, pagina, tamanho])

  const dados = resultado?.pagina
  const carregando = resultado?.chave !== chave
  const paginas = dados ? totalDePaginas(dados.total, tamanho) : 1
  // Um post saiu e a última página ficou vazia: volta para a última que tem post.
  if (dados && !carregando && dados.itens.length === 0 && pagina > paginas) setPagina(paginas)

  function abrirForm(post: PostNaLista | null) {
    // "Novo post" com um post novo já começado só rola até o formulário, sem apagar o que foi digitado.
    if (post !== null || editando !== null) {
      setEditando(post)
      setChaveDoForm((k) => k + 1)
    }
    setAviso(undefined)
    requestAnimationFrame(() => {
      formRef.current?.scrollIntoView({ block: 'start' })
      formRef.current?.querySelector<HTMLInputElement>('input, button')?.focus({ preventScroll: true })
    })
  }

  // Depois de salvar ou tirar do ar: o formulário volta a ser um post novo e a lista recarrega na mesma página.
  function aoSalvo(mensagem: string) {
    setAviso(mensagem)
    setEditando(null)
    setChaveDoForm((k) => k + 1)
    setVersao((v) => v + 1)
    aoMudar()
  }

  return (
    <>
      <div className="top">
        <div>
          <small>NO INÍCIO DE TODO MUNDO</small>
          <h1>Posts da Squad</h1>
        </div>
        <button type="button" className="bt pri novo-post" onClick={() => abrirForm(null)}>
          <Icone nome="mais" /> Novo post
        </button>
      </div>
      <div className="pds">
        <section className="pds-lista" aria-label="Posts">
          <div className="pds-filtros">
            <div className="abas" role="group" aria-label="Situação">
              {ABAS.map((a) => (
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
              <span className="so-leitor">Buscar post</span>
              <input
                type="search"
                value={digitada}
                maxLength={100}
                placeholder="Buscar pelo título ou texto"
                onChange={(e) => setDigitada(e.target.value)}
              />
            </label>
          </div>
          {aviso && <p className="aviso-ok" role="status">{aviso}</p>}
          <Lista
            dados={dados}
            erro={resultado?.erro}
            carregando={carregando}
            busca={busca}
            editando={editando?.id ?? null}
            aoEditar={abrirForm}
            aoTentar={() => setVersao((v) => v + 1)}
          />
          {dados && dados.total > 0 && (
            <Paginacao pagina={pagina} paginas={paginas} faixa={faixaDaPagina(pagina, tamanho, dados.total)} irPara={setPagina} />
          )}
        </section>
        <FormDoPost key={chaveDoForm} ref={formRef} post={editando} aoSalvo={aoSalvo} aoCancelar={() => abrirForm(null)} />
      </div>
    </>
  )
}

type ListaProps = {
  dados?: PaginaDePosts
  erro?: string
  carregando: boolean
  busca: string
  editando: string | null
  aoEditar: (p: PostNaLista) => void
  aoTentar: () => void
}

function Lista({ dados, erro, carregando, busca, editando, aoEditar, aoTentar }: ListaProps) {
  const [agora] = useState(() => new Date())
  if (erro && !carregando) {
    return (
      <div className="cx estado" role="alert">
        <p>{erro}</p>
        <button type="button" className="bt" onClick={aoTentar}>Tentar de novo</button>
      </div>
    )
  }
  if (!dados) return <p className="cx estado" role="status">Carregando os posts…</p>
  if (dados.itens.length === 0 && !carregando) {
    return (
      <div className="cx vazio-vg">
        <div className="ok-g"><Icone nome="feed" /></div>
        <h2>{busca ? 'Nada achado' : 'Nenhum post aqui'}</h2>
        <p>{busca ? `Nenhum post com “${busca}” no título ou no texto.` : 'Crie um post no formulário abaixo. O post entra no topo da Resenha, uma vez por pessoa.'}</p>
      </div>
    )
  }
  return (
    <div className="cx pds-tab" aria-busy={carregando}>
      <div className="pds-cab" aria-hidden="true">
        <span className="c-post">POST</span>
        <span>QUEM VÊ</span>
        <span>PERÍODO</span>
        <span>VISTO</span>
        <span>TOQUES</span>
        <span />
      </div>
      <ul>
        {dados.itens.map((p) => {
          const etiqueta = etiquetaDoPost(p, agora)
          const n = numerosDoPost(p)
          const fundo = p.corDaBorda ?? ROXO
          return (
            <li key={p.id}>
              <button type="button" className={p.id === editando ? 'pds-ln on' : 'pds-ln'} onClick={() => aoEditar(p)}>
                <span className="c-s" style={{ background: fundo, color: textoSobre(fundo) }} aria-hidden="true">S</span>
                <span className="c-tit">{p.titulo}</span>
                <span className="c-pub"><span className="rotc">Quem vê: </span>{publicoDoPost(p.quemVe)}</span>
                <span className="c-per"><span className="rotc">Período: </span>{periodoDoPost(p.inicio, p.fim, agora)}</span>
                <span className="c-vis"><span className="rotc">VISTO </span><b>{n.vistos}</b></span>
                <span className="c-toq"><span className="rotc">TOQUES </span><b>{n.toques}</b></span>
                <span className="c-st"><span className={`tag ${etiqueta.classe}`}>{etiqueta.texto}</span></span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}

type PaginacaoProps = { pagina: number; paginas: number; faixa: string; irPara: (n: number) => void }

function Paginacao({ pagina, paginas, faixa, irPara }: PaginacaoProps) {
  return (
    <nav className="pag" aria-label="Páginas">
      <span className="pag-f">{faixa} · mais recentes primeiro</span>
      <button type="button" className="pag-b" disabled={pagina <= 1} onClick={() => irPara(pagina - 1)} aria-label="Página anterior">‹</button>
      <span className="pag-n">
        {paginasVisiveis(pagina, paginas).map((n, i) =>
          n === '…' ? (
            <span key={`r${i}`} className="pag-r" aria-hidden="true">…</span>
          ) : (
            <button key={n} type="button" className="pag-b" aria-current={n === pagina ? 'page' : undefined} onClick={() => irPara(n)}>
              {n}
            </button>
          ),
        )}
      </span>
      <span className="pag-cel">Página {pagina} de {paginas}</span>
      <button type="button" className="pag-b" disabled={pagina >= paginas} onClick={() => irPara(pagina + 1)} aria-label="Próxima página">›</button>
    </nav>
  )
}
