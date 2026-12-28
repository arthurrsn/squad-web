import { useState, type FormEvent } from 'react'
import { CampoSenha } from '../../core/CampoSenha'
import { codigoDoErro } from '../../core/api/erros.ts'
import { guardarSessao } from '../../core/sessao.ts'
import { entrar } from './api.ts'
import { mensagemDoErro } from './erros.ts'
import marca from '../../assets/marca-squad.png'
import './painel.css'

// O que falta na conta só se resolve no app: aqui a pessoa fica sabendo onde ir.
const SO_NO_APP: Record<string, string> = {
  EMAIL_NAO_VERIFICADO: 'Falta confirmar seu e-mail. Entre no app da Squad, digite o código que enviamos e volte aqui.',
  NASCIMENTO_PENDENTE: 'Falta sua data de nascimento. Entre no app da Squad, preencha e volte aqui.',
}

type Props = { aviso?: string; aoEntrar: () => void }

export function EntrarPage({ aviso, aoEntrar }: Props) {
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
      setErro(SO_NO_APP[codigoDoErro(err) ?? ''] ?? mensagemDoErro(err))
    } finally {
      setEnviando(false)
    }
  }

  return (
    <main className="pd entrada">
      <section className="cartaz-dono">
        <Quadra />
        <img src={marca} alt="Squad" />
        <p>Sua quadra cheia, sem planilha.</p>
      </section>
      <section className="porta">
      <p className="olho">Para quem tem quadra</p>
      <h1>Entrar no painel</h1>
      {aviso && <p className="aviso" role="status">{aviso}</p>}
      <form onSubmit={enviar} noValidate>
        <label htmlFor="email">
          E-mail
          <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </label>
        <CampoSenha rotulo="Senha" valor={senha} aoMudar={setSenha} autoComplete="current-password" />
        {erro && <p className="erro" role="alert">{erro}</p>}
        <button type="submit" className="bt pri" disabled={enviando}>{enviando ? 'Entrando…' : 'Entrar'}</button>
      </form>
      <p className="apoio">Use a mesma conta do app da Squad. Esqueceu a senha? Troque pelo app.</p>
      </section>
    </main>
  )
}

/** As linhas de uma quadra vista de cima, atrás da frase. */
function Quadra() {
  return (
    <svg viewBox="0 0 400 640" preserveAspectRatio="xMidYMid slice" aria-hidden="true" focusable="false">
      <path d="M30 30h340v580H30zM30 320h340M200 320m-62 0a62 62 0 1 0 124 0 62 62 0 1 0-124 0M110 30v96h180V30M110 610v-96h180v96M160 126a40 40 0 0 0 80 0M160 514a40 40 0 0 1 80 0" />
    </svg>
  )
}
