import { useEffect, useState } from 'react'
import { codigoDoErro } from '../../core/api/erros.ts'
import { navegar, useCaminho } from '../../core/caminho.ts'
import { Link } from '../../core/Link'
import { limparSessao, quandoPerderSessao, tokenDaSessao } from '../../core/sessao.ts'
import { AgendaPage } from './AgendaPage'
import { meusLocais, sair, type Local } from './api.ts'
import { EntrarPage } from './EntrarPage'
import { mensagemDoErro } from './erros.ts'
import { Icone } from './Icone'
import { LocalForm } from './LocalForm'
import { MeusLocais } from './MeusLocais'
import { QuadraForm } from './QuadraForm'
import { rotaDoPainel, type Rota } from './rotas.ts'
import marca from '../../assets/marca-squad.png'
import './painel.css'

const NAO_E_DONO =
  'Esta conta não é de dono de quadra. Se você tem uma quadra e quer receber reservas pela Squad, fale com a gente.'
const SESSAO_ACABOU = 'Sua sessão acabou. Entre de novo.'

export function Painel() {
  const rota = rotaDoPainel(useCaminho())
  const [logado, setLogado] = useState(() => tokenDaSessao() !== null)
  const [aviso, setAviso] = useState<string>()
  const [locais, setLocais] = useState<Local[]>()
  const [erro, setErro] = useState<string>()
  const [tentativa, setTentativa] = useState(0)
  const [saindo, setSaindo] = useState(false)

  useEffect(
    () =>
      quandoPerderSessao(() => {
        setLogado(false)
        setLocais(undefined)
        setAviso(SESSAO_ACABOU)
      }),
    [],
  )

  useEffect(() => {
    if (logado && rota.tela === 'entrar') navegar('/painel', true)
    if (!logado && rota.tela !== 'entrar') navegar('/painel/entrar', true)
  }, [logado, rota.tela])

  useEffect(() => {
    if (!logado || locais) return
    const controle = new AbortController()
    meusLocais(controle.signal)
      .then((resposta) => setLocais(Array.isArray(resposta) ? resposta : []))
      .catch((e: unknown) => {
        if (controle.signal.aborted) return
        if (codigoDoErro(e) === 'SO_O_DONO') void encerrar(NAO_E_DONO)
        else setErro(mensagemDoErro(e))
      })
    return () => controle.abort()
  }, [logado, locais, tentativa])

  async function encerrar(novoAviso?: string) {
    setSaindo(true)
    await sair().catch(() => undefined)
    limparSessao()
    setLogado(false)
    setLocais(undefined)
    setErro(undefined)
    setAviso(novoAviso)
    setSaindo(false)
  }

  function aoEntrar() {
    setAviso(undefined)
    setErro(undefined)
    setLogado(true)
  }

  function aoSalvar() {
    setLocais(undefined)
    navegar('/painel/locais')
  }

  function tentarDeNovo() {
    setErro(undefined)
    setTentativa((t) => t + 1)
  }

  if (!logado) return <EntrarPage aviso={aviso} aoEntrar={aoEntrar} />

  return (
    <div className="pd">
      <header className="barra">
        <Link para="/painel" classe="marca" rotulo="Squad, agenda"><img src={marca} alt="" /></Link>
        <nav aria-label="Painel">
          <Link para="/painel" atual={rota.tela === 'agenda'}><Icone nome="agenda" /> Agenda</Link>
          <Link para="/painel/locais" atual={rota.tela !== 'agenda'}><Icone nome="quadra" /> Quadras</Link>
        </nav>
        <button type="button" className="bt sair" aria-label="Sair" onClick={() => void encerrar()} disabled={saindo}>
          <Icone nome="sair" /> <span>{saindo ? 'Saindo…' : 'Sair'}</span>
        </button>
      </header>
      <main>
      {erro ? (
        <div className="vazio-cx">
          <p className="erro" role="alert">{erro}</p>
          <button type="button" className="bt" onClick={tentarDeNovo}>Tentar de novo</button>
        </div>
      ) : locais ? (
        <Tela rota={rota} locais={locais} aoSalvar={aoSalvar} aoMudar={() => setLocais(undefined)} />
      ) : (
        <div className="esqueleto" role="status" aria-label="Carregando" />
      )}
      </main>
    </div>
  )
}

type TelaProps = { rota: Rota; locais: Local[]; aoSalvar: () => void; aoMudar: () => void }

function Tela({ rota, locais, aoSalvar, aoMudar }: TelaProps) {
  switch (rota.tela) {
    case 'locais':
      return <MeusLocais locais={locais} aoMudar={aoMudar} />
    case 'novoLocal':
      return <LocalForm key="novo" aoSalvar={aoSalvar} />
    case 'local': {
      const local = locais.find((l) => l.id === rota.localId)
      return local ? <LocalForm key={local.id} local={local} aoSalvar={aoSalvar} /> : <NaoEncontrada />
    }
    case 'novaQuadra': {
      const local = locais.find((l) => l.id === rota.localId)
      return local ? <QuadraForm key={`nova-${local.id}`} local={local} aoSalvar={aoSalvar} /> : <NaoEncontrada />
    }
    case 'quadra': {
      const local = locais.find((l) => l.id === rota.localId)
      const quadra = local?.quadras.find((q) => q.id === rota.quadraId)
      return local && quadra ? (
        <QuadraForm key={quadra.id} local={local} quadra={quadra} aoSalvar={aoSalvar} />
      ) : (
        <NaoEncontrada />
      )
    }
    case 'agenda':
      // Sem nenhum local, a agenda não tem o que mostrar: começa pelo cadastro.
      return locais.length === 0 ? (
        <MeusLocais locais={locais} aoMudar={aoMudar} />
      ) : (
        <AgendaPage locais={locais} localId={rota.localId} dia={rota.dia} />
      )
    case 'entrar':
      return null
    default:
      return <NaoEncontrada />
  }
}

function NaoEncontrada() {
  return (
    <div className="vazio-cx">
      <h1>Página não encontrada</h1>
      <Link para="/painel" classe="bt pri">Voltar à agenda</Link>
    </div>
  )
}
