import { useEffect, useState, type FormEvent } from 'react'
import { CampoSenha } from '../../core/CampoSenha'
import { codigoDoErro } from '../../core/api/erros.ts'
import { navegar, useCaminho } from '../../core/caminho.ts'
import { guardarSessao, limparSessao, quandoPerderSessao, tokenDaSessao } from '../../core/sessao.ts'
import { buscarFila, entrar, sair } from './api.ts'
import { CartaoDaFila } from './CartaoDaFila.tsx'
import { lerFila, mensagemDoErro, separarFila, tituloDaFila, tituloDasContestacoes, type Cartao } from './fila.ts'

const NAO_E_DA_EQUIPE = 'Esta conta não é da equipe da Squad.'
const SESSAO_ACABOU = 'Sua sessão acabou. Entre de novo.'

export function Admin() {
  const caminho = useCaminho().split('?')[0].replace(/\/+$/, '')
  const [logado, setLogado] = useState(() => tokenDaSessao() !== null)
  const [aviso, setAviso] = useState<string>()
  const [cartoes, setCartoes] = useState<Cartao[]>()
  const [avisoDaFila, setAvisoDaFila] = useState<string>()
  const [erro, setErro] = useState<string>()
  const [tentativa, setTentativa] = useState(0)
  const [saindo, setSaindo] = useState(false)

  useEffect(
    () =>
      quandoPerderSessao(() => {
        setLogado(false)
        setCartoes(undefined)
        setAviso(SESSAO_ACABOU)
      }),
    [],
  )

  useEffect(() => {
    if (logado && caminho !== '/admin') navegar('/admin', true)
    if (!logado && caminho !== '/admin/entrar') navegar('/admin/entrar', true)
  }, [logado, caminho])

  useEffect(() => {
    if (!logado || cartoes) return
    const controle = new AbortController()
    buscarFila(controle.signal)
      .then((corpo) => setCartoes(lerFila(corpo)))
      .catch((e: unknown) => {
        if (controle.signal.aborted) return
        if (codigoDoErro(e) === 'SO_ADMIN') void encerrar(NAO_E_DA_EQUIPE)
        else setErro(mensagemDoErro(e))
      })
    return () => controle.abort()
  }, [logado, cartoes, tentativa])

  async function encerrar(novoAviso?: string) {
    setSaindo(true)
    await sair().catch(() => undefined)
    limparSessao()
    setLogado(false)
    setCartoes(undefined)
    setAvisoDaFila(undefined)
    setErro(undefined)
    setAviso(novoAviso)
    setSaindo(false)
  }

  function aoEntrar() {
    setAviso(undefined)
    setErro(undefined)
    setLogado(true)
  }

  // A fila volta ao servidor só quando esvazia: pode haver mais alvos além dos que vieram.
  function aoResolver(cartao: Cartao, novoAviso?: string) {
    setAvisoDaFila(novoAviso)
    setCartoes((atuais) => {
      const resto = atuais?.filter((c) => c.alvo !== cartao.alvo || c.alvoId !== cartao.alvoId)
      return resto?.length ? resto : undefined
    })
  }

  function tentarDeNovo() {
    setErro(undefined)
    setTentativa((t) => t + 1)
  }

  if (!logado) return <EntrarNaEquipe aviso={aviso} aoEntrar={aoEntrar} />

  const fila = cartoes && separarFila(cartoes)
  const lista = (itens: Cartao[]) => (
    <ul className="lista">
      {itens.map((c) => (
        <CartaoDaFila key={`${c.alvo}-${c.alvoId}`} cartao={c} aoResolver={(a) => aoResolver(c, a)} />
      ))}
    </ul>
  )

  return (
    <main className="admin">
      <header className="topo">
        <strong>Squad · Equipe</strong>
        <button type="button" onClick={() => void encerrar()} disabled={saindo}>
          {saindo ? 'Saindo…' : 'Sair'}
        </button>
      </header>
      {erro ? (
        <>
          <p className="erro" role="alert">{erro}</p>
          <button type="button" onClick={tentarDeNovo}>Tentar de novo</button>
        </>
      ) : fila ? (
        <>
          <h1>{tituloDaFila(fila.denuncias)}</h1>
          {avisoDaFila && <p role="status">{avisoDaFila}</p>}
          {fila.contestacoes.length > 0 && (
            <section className="secao">
              <h2>{tituloDasContestacoes(fila.contestacoes)}</h2>
              {lista(fila.contestacoes)}
            </section>
          )}
          {fila.denuncias.length > 0 && lista(fila.denuncias)}
          {fila.contestacoes.length === 0 && fila.denuncias.length === 0 && (
            <p className="vazio">Nenhuma denúncia aberta.</p>
          )}
        </>
      ) : (
        <p role="status">Carregando…</p>
      )}
    </main>
  )
}

type EntrarProps = { aviso?: string; aoEntrar: () => void }

function EntrarNaEquipe({ aviso, aoEntrar }: EntrarProps) {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erro, setErro] = useState<string>()
  const [enviando, setEnviando] = useState(false)

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setErro(undefined)
    if (!email.trim() || !senha) {
      setErro('Informe o e-mail e a senha.')
      return
    }
    setEnviando(true)
    try {
      const resposta = await entrar(email.trim(), senha)
      if (typeof resposta?.token !== 'string') {
        setErro('Algo deu errado. Tenta de novo.')
        return
      }
      guardarSessao(resposta.token)
      aoEntrar()
    } catch (err) {
      setErro(mensagemDoErro(err))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <main>
      <h1>Equipe da Squad</h1>
      {aviso && <p role="status">{aviso}</p>}
      <form onSubmit={enviar} noValidate>
        <label htmlFor="email">
          E-mail
          <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </label>
        <CampoSenha rotulo="Senha" valor={senha} aoMudar={setSenha} autoComplete="current-password" />
        {erro && <p className="erro" role="alert">{erro}</p>}
        <button type="submit" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
      </form>
    </main>
  )
}
