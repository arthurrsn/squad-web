import { useState, type FormEvent } from 'react'
import { CampoSenha } from '../../core/CampoSenha'
import { codigoDoErro } from '../../core/api/erros.ts'
import { guardarSessao, limparSessao } from '../../core/sessao.ts'
import icone from '../../assets/icone-squad.png'
import foto from '../../assets/jogo-futebol-campo.jpg'
import { confirmarEntrada, entrar, meuPerfil, pedirEntrada, sair } from './api.ts'
import { CampoDoCodigo } from './CampoDoCodigo'
import { aguardar, erroDoCodigo, erroDoLogin, mensagemDoErro } from './erros.ts'
import { guardarEu, lerEntrada, montarEu, type Entrada, type Eu } from './eu.ts'
import { Icone } from './Icone'
import { contagem } from './tempo.ts'
import { useSegundosAte } from './useSegundosAte.ts'

type Props = { voltaPara: string | null; aoEntrar: (eu: Eu) => void }

type Etapa = 'senha' | 'codigo' | 'negado'

export function Entrar({ voltaPara, aoEntrar }: Props) {
  const [etapa, setEtapa] = useState<Etapa>('senha')
  const [entrada, setEntrada] = useState<Entrada>()

  async function outraConta() {
    await sair().catch(() => undefined)
    limparSessao()
    setEntrada(undefined)
    setEtapa('senha')
  }

  return (
    <div className="en">
      <main className="en-c">
        <img className="en-s" src={icone} alt="Squad" width={56} height={56} />
        <small className="en-k">PAINEL DA SQUAD</small>
        {etapa === 'senha' && (
          <Senha
            voltaPara={voltaPara}
            aoPassar={(e) => {
              setEntrada(e)
              setEtapa('codigo')
            }}
            aoNegar={() => setEtapa('negado')}
          />
        )}
        {etapa === 'codigo' && entrada && (
          <Codigo entrada={entrada} aoMudarEntrada={setEntrada} aoEntrar={aoEntrar} aoTrocar={() => void outraConta()} />
        )}
        {etapa === 'negado' && (
          <>
            <div className="en-ic"><Icone nome="cadeado" /></div>
            <h1>Essa conta não é da equipe</h1>
            <p className="en-p">
              O painel é só para quem trabalha na Squad. Se você é da equipe, peça para alguém da equipe te adicionar em
              Contas.
            </p>
            <button type="button" className="bt pri en-b" onClick={() => setEtapa('senha')}>Entrar com outra conta</button>
            <p className="en-p peq">Queria usar o app? <a href="/">Abrir a Squad</a></p>
          </>
        )}
      </main>
      <div className="en-f" aria-hidden="true">
        <img src={foto} alt="" />
        <div>
          <small>QUEM ENTRA AQUI</small>
          <b>Cuida da galera que joga</b>
          <span>Chamados, denúncias, campeonatos e posts da Squad, num lugar só.</span>
        </div>
      </div>
    </div>
  )
}

type SenhaProps = { voltaPara: string | null; aoPassar: (e: Entrada) => void; aoNegar: () => void }

function Senha({ voltaPara, aoPassar, aoNegar }: SenhaProps) {
  const [email, setEmail] = useState('')
  const [senha, setSenha] = useState('')
  const [erroDaSenha, setErroDaSenha] = useState<string>()
  const [erro, setErro] = useState<string>()
  const [enviando, setEnviando] = useState(false)
  const [ajuda, setAjuda] = useState(false)

  async function enviar(ev: FormEvent) {
    ev.preventDefault()
    setErro(undefined)
    setErroDaSenha(undefined)
    if (!email.trim() || !senha) {
      setErro('Informe o e-mail e a senha.')
      return
    }
    setEnviando(true)
    try {
      const resposta = await entrar(email.trim(), senha)
      if (typeof resposta?.token !== 'string') throw new Error('sem token')
      guardarSessao(resposta.token)
    } catch (e) {
      const { campo, texto } = erroDoLogin(e)
      if (campo) setErroDaSenha(texto)
      else setErro(texto)
      setEnviando(false)
      return
    }
    try {
      const lida = lerEntrada(await pedirEntrada())
      if (!lida) throw new Error('entrada sem nível')
      aoPassar(lida)
    } catch (e) {
      // Sem a entrada no painel, a sessão do app aberta aqui não serve para nada: sai dela.
      await sair().catch(() => undefined)
      limparSessao()
      if (codigoDoErro(e) === 'SO_EQUIPE') aoNegar()
      else setErro(mensagemDoErro(e))
      setEnviando(false)
    }
  }

  return (
    <>
      {voltaPara && (
        <div className="en-av" role="status">
          <Icone nome="relogio" />
          <span>Sua sessão acabou. Entra de novo que você volta para <b>{voltaPara}</b>.</span>
        </div>
      )}
      <h1>{voltaPara ? 'Entra de novo' : 'Entrar no painel'}</h1>
      <p className="en-p">Com o mesmo e-mail e senha do app. Só contas da equipe entram.</p>
      <form onSubmit={enviar} noValidate className="en-form">
        <label htmlFor="email">
          E-mail
          <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="email" />
        </label>
        <CampoSenha rotulo="Senha" valor={senha} aoMudar={setSenha} erro={erroDaSenha} autoComplete="current-password" />
        {erro && <p className="erro" role="alert">{erro}</p>}
        <button type="submit" className="bt pri en-b" disabled={enviando}>{enviando ? 'Entrando…' : 'Continuar'}</button>
      </form>
      <p className="en-p peq">
        <button type="button" className="link" onClick={() => setAjuda(!ajuda)} aria-expanded={ajuda}>
          Esqueci a senha
        </button>{' '}
        · depois da senha, a gente manda um código para o teu e-mail
      </p>
      {ajuda && (
        <p className="en-p peq en-ajuda">
          A senha é a mesma do app, e a troca é feita por lá: abra a Squad no celular, toque em Entrar e depois em
          Esqueci a senha. Com a senha nova, volte aqui.
        </p>
      )}
    </>
  )
}

type CodigoProps = {
  entrada: Entrada
  aoMudarEntrada: (e: Entrada) => void
  aoEntrar: (eu: Eu) => void
  aoTrocar: () => void
}

function Codigo({ entrada, aoMudarEntrada, aoEntrar, aoTrocar }: CodigoProps) {
  const [codigo, setCodigo] = useState('')
  const [erro, setErro] = useState<string>()
  const [enviando, setEnviando] = useState(false)
  const [reenviando, setReenviando] = useState(false)
  const [reenviado, setReenviado] = useState(false)
  const restam = useSegundosAte(entrada.reenviarEm)

  async function confirmar(valor: string) {
    if (valor.length !== 6 || enviando) return
    setErro(undefined)
    setEnviando(true)
    try {
      await confirmarEntrada(valor)
    } catch (e) {
      setErro(erroDoCodigo(e))
      setCodigo('')
      setEnviando(false)
      return
    }
    // O nome e o id só servem para o rodapé do menu e para a ficha saber quem é você: sem eles, o painel entra igual.
    const perfil = await meuPerfil().catch(() => null)
    const eu = montarEu(entrada, perfil)
    guardarEu(eu)
    aoEntrar(eu)
  }

  function mudar(valor: string) {
    setCodigo(valor)
    if (valor.length === 6) void confirmar(valor)
  }

  async function reenviar() {
    setErro(undefined)
    setReenviando(true)
    try {
      const nova = lerEntrada(await pedirEntrada())
      if (nova) aoMudarEntrada(nova)
      setReenviado(true)
    } catch (e) {
      const segundos = aguardar(e)
      if (segundos !== null) aoMudarEntrada({ ...entrada, reenviarEm: new Date(Date.now() + segundos * 1000).toISOString() })
      else setErro(mensagemDoErro(e))
    } finally {
      setReenviando(false)
    }
  }

  return (
    <form
      className="en-form"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        void confirmar(codigo)
      }}
    >
      <h1>Confere teu e-mail</h1>
      <p className="en-p">
        Mandamos um código de 6 dígitos para <b>{entrada.emailMascarado ?? 'o e-mail da conta'}</b>. Vale por 10 minutos.
      </p>
      <CampoDoCodigo
        id="codigo"
        rotulo={<span className="so-leitor">Código de 6 dígitos</span>}
        valor={codigo}
        aoMudar={mudar}
        erro={erro}
        grande
        desabilitado={enviando}
      />
      <button type="submit" className="bt pri en-b" disabled={enviando || codigo.length !== 6}>
        {enviando ? 'Entrando…' : 'Entrar'}
      </button>
      <p className="en-p peq" role="status">
        {reenviado && restam > 0 ? 'Mandamos outro código. ' : 'Não chegou? '}
        {restam > 0 ? (
          <>Mandar de novo em {contagem(restam)}</>
        ) : (
          <button type="button" className="link" onClick={() => void reenviar()} disabled={reenviando}>
            {reenviando ? 'Mandando…' : 'Mandar de novo'}
          </button>
        )}
        {' · '}
        <button type="button" className="link" onClick={aoTrocar}>Usar outra conta</button>
      </p>
    </form>
  )
}
