import { useEffect, useRef, useState, type FormEvent } from 'react'
import { codigoDoErro } from '../../core/api/erros.ts'
import { adicionarAEquipe, mudarNivel, pedirCodigoDaEquipe, type NivelDaEquipe } from './api.ts'
import { CampoDoCodigo } from './CampoDoCodigo'
import { quem, type Ficha } from './regrasDaConta.ts'
import { aguardar, erroDaTela, erroDoCodigo } from './erros.ts'
import type { Eu } from './eu.ts'
import { Icone } from './Icone'
import { Janela } from './Janela'
import { objeto, texto } from './ler.ts'
import { contagem } from './tempo.ts'
import { useSegundosAte } from './useSegundosAte.ts'

type Acao = 'equipe' | 'tornarAdmin' | 'tornarMembro'

type Props = { acao: Acao; ficha: Ficha; eu: Eu; aoFechar: () => void; aoConcluir: (feito: string) => void }

const NIVEIS: { nivel: NivelDaEquipe; titulo: string; pode: string; naoPode: string | null }[] = [
  {
    nivel: 'MEMBRO_EQUIPE',
    titulo: 'Membro da equipe',
    pode:
      'Atende chamados, decide denúncias, suspende e bane contas, organiza campeonatos (inscrições, jogos, ' +
      'resultados), mexe em Posts da Squad e kits.',
    naoPode: 'Não cria, duplica, publica nem cancela campeonato pago pela Squad. Não mexe na equipe.',
  },
  {
    nivel: 'ADMIN',
    titulo: 'Administrador',
    pode:
      'Tudo que o membro faz, mais criar, duplicar, publicar e cancelar campeonatos da Squad e adicionar ou tirar ' +
      'membros.',
    naoPode: null,
  },
]

/** Adicionar à equipe ou mudar o nível: pede o @ digitado e o código que chega no e-mail de quem está no painel. */
export function JanelaDaEquipe({ acao, ficha, eu, aoFechar, aoConcluir }: Props) {
  const dono = eu.nivel === 'DONO'
  const [nivel, setNivel] = useState<NivelDaEquipe>(acao === 'tornarAdmin' ? 'ADMIN' : 'MEMBRO_EQUIPE')
  const [arroba, setArroba] = useState('')
  const [codigo, setCodigo] = useState('')
  const [email, setEmail] = useState<string | null>(null)
  const [reenviarEm, setReenviarEm] = useState<string | null>(null)
  const [erro, setErro] = useState<string>()
  const [erroDoArroba, setErroDoArroba] = useState<string>()
  const [erroDoCodigoCampo, setErroDoCodigo] = useState<string>()
  const [enviando, setEnviando] = useState(false)
  const pedido = useRef(false)
  const restam = useSegundosAte(reenviarEm)
  const alvo = quem(ficha.arroba)

  async function pedirCodigo() {
    setErroDoCodigo(undefined)
    try {
      const enviado = objeto(await pedirCodigoDaEquipe())
      setEmail(texto(enviado?.emailMascarado))
      setReenviarEm(texto(enviado?.reenviarEm))
    } catch (e) {
      const segundos = aguardar(e)
      if (segundos !== null) setReenviarEm(new Date(Date.now() + segundos * 1000).toISOString())
      else setErroDoCodigo(erroDaTela(e))
    }
  }

  // Abrir a janela manda o código; o StrictMode roda o efeito duas vezes e o segundo pedido daria 429.
  useEffect(() => {
    if (pedido.current) return
    pedido.current = true
    void pedirCodigo()
  }, [])

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setErro(undefined)
    setErroDoArroba(undefined)
    setErroDoCodigo(undefined)
    if (!arroba.trim()) {
      setErroDoArroba('Digite o @ da conta.')
      return
    }
    if (codigo.length !== 6) {
      setErroDoCodigo('Digite os 6 números do código.')
      return
    }
    setEnviando(true)
    const digitado = arroba.trim().replace(/^@/, '')
    try {
      if (acao === 'equipe') await adicionarAEquipe(ficha.userId, nivel, digitado, codigo)
      else await mudarNivel(ficha.userId, nivel, digitado, codigo)
      aoConcluir(
        acao === 'equipe'
          ? `${alvo} entrou na equipe como ${nivel === 'ADMIN' ? 'administrador' : 'membro'}.`
          : `${alvo} agora é ${nivel === 'ADMIN' ? 'administrador' : 'membro da equipe'}.`,
      )
    } catch (err) {
      const c = codigoDoErro(err)
      if (c === 'ARROBA_NAO_CONFERE') setErroDoArroba('Esse não é o @ desta conta. Confira e digite de novo.')
      else if (c === 'CODIGO_INVALIDO' || c === 'CODIGO_VENCIDO') {
        setErroDoCodigo(erroDoCodigo(err))
        setCodigo('')
      } else setErro(erroDaTela(err))
      setEnviando(false)
    }
  }

  const titulo =
    acao === 'equipe' ? `Adicionar ${alvo} à equipe` : acao === 'tornarAdmin' ? `Tornar ${alvo} administrador?` : `Tornar ${alvo} membro?`
  const botao =
    acao === 'equipe'
      ? `Adicionar como ${nivel === 'ADMIN' ? 'administrador' : 'membro'}`
      : acao === 'tornarAdmin' ? 'Tornar administrador' : 'Tornar membro'

  return (
    <Janela titulo={titulo} aoFechar={aoFechar} ocupado={enviando}>
      <form onSubmit={enviar} noValidate className="jan-form">
        {acao === 'equipe' ? (
          <fieldset>
            <legend>COMO</legend>
            <div className="niv">
              {NIVEIS.map((n) => {
                const travado = n.nivel === 'ADMIN' && !dono
                return (
                  <label key={n.nivel} className={[n.nivel === nivel && 'on', travado && 'trv'].filter(Boolean).join(' ') || undefined}>
                    <input
                      type="radio"
                      name="nivel"
                      checked={n.nivel === nivel}
                      disabled={travado}
                      onChange={() => setNivel(n.nivel)}
                    />
                    <span>
                      <b>{n.titulo}</b>
                      <span>{n.pode}</span>
                      {(travado || n.naoPode) && (
                        <em>
                          <Icone nome="cadeado" />
                          {travado ? 'Só o Dono da Squad promove a administrador.' : n.naoPode}
                        </em>
                      )}
                    </span>
                  </label>
                )
              })}
            </div>
          </fieldset>
        ) : (
          <p className="mt">
            {acao === 'tornarAdmin'
              ? 'A conta passa a poder criar, publicar e cancelar campeonatos da Squad e a adicionar e tirar membros. ' +
                'Mudar ou tirar administrador continua só com você, o Dono.'
              : 'A conta deixa de criar, duplicar, publicar e cancelar campeonatos da Squad e de mexer na equipe. ' +
                'Continua atendendo, moderando e organizando.'}
          </p>
        )}
        {acao === 'equipe' && (
          <div className="aviso2">
            <Icone nome="cadeado" />
            <span>Só faça isso com quem trabalha na Squad. A pessoa recebe um e-mail avisando, e fica no histórico das duas contas.</span>
          </div>
        )}
        <label className="rotulo" htmlFor="arroba">PARA CONFIRMAR, DIGITE O @ DA CONTA</label>
        <input
          id="arroba"
          value={arroba}
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          onChange={(e) => setArroba(e.target.value)}
          aria-invalid={erroDoArroba ? true : undefined}
          aria-describedby={erroDoArroba ? 'arroba-erro' : undefined}
        />
        {erroDoArroba && <p id="arroba-erro" className="erro">{erroDoArroba}</p>}
        <CampoDoCodigo
          id="codigo-equipe"
          rotulo={<>CÓDIGO QUE CHEGOU NO SEU E-MAIL {email && <em>{email}</em>}</>}
          valor={codigo}
          aoMudar={setCodigo}
          erro={erroDoCodigoCampo}
          desabilitado={enviando}
        />
        <p className="aj">
          {restam > 0 ? (
            <>Mandar outro código em {contagem(restam)}</>
          ) : (
            <button type="button" className="link" onClick={() => void pedirCodigo()}>Mandar outro código</button>
          )}
        </p>
        {erro && <p className="erro" role="alert">{erro}</p>}
        <div className="mb">
          <button type="button" className="bt" onClick={aoFechar} disabled={enviando}>Cancelar</button>
          <button type="submit" className="bt pri" disabled={enviando}>{enviando ? 'Confirmando…' : botao}</button>
        </div>
      </form>
    </Janela>
  )
}
