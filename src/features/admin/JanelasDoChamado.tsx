import { useState, type FormEvent } from 'react'
import { denunciarPeloChamado, mudarAssunto, mudarResponsavel } from './api.ts'
import { alvosDaDenuncia, ASSUNTOS, type Assunto, type Conversa } from './regrasDoChamado.ts'
import type { Pessoa } from './busca.ts'
import { EscolherConta } from './EscolherConta'
import { erroDaTela } from './erros.ts'
import type { Eu } from './eu.ts'
import { Janela } from './Janela'
import { MOTIVOS } from './regrasDaConta.ts'

type Props = { conversa: Conversa; aoFechar: () => void; aoConcluir: (aviso: string) => void }

/** Junta o envio, o "ocupado" e o erro das três janelas do chamado. */
function useEnvio(aoConcluir: (aviso: string) => void) {
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string>()
  async function enviar(acao: () => Promise<unknown>, aviso: string) {
    setErro(undefined)
    setEnviando(true)
    try {
      await acao()
      aoConcluir(aviso)
    } catch (e) {
      setErro(erroDaTela(e))
      setEnviando(false)
    }
  }
  return { enviando, erro, setErro, enviar }
}

/** Passar o chamado para outra pessoa da equipe, pegar para mim ou largar. */
export function JanelaDePassar({ conversa, eu, aoFechar, aoConcluir }: Props & { eu: Eu }) {
  const [para, setPara] = useState<Pessoa | null>(null)
  const { enviando, erro, setErro, enviar } = useEnvio(aoConcluir)
  const comigo = eu.userId !== null && conversa.responsavel?.userId === eu.userId

  function passar(e: FormEvent) {
    e.preventDefault()
    if (!para) {
      setErro('Escolha para quem passar.')
      return
    }
    void enviar(() => mudarResponsavel(conversa.id, para.userId), `Chamado passado para ${para.nome ?? 'a pessoa escolhida'}.`)
  }

  return (
    <Janela titulo="Passar o chamado" aoFechar={aoFechar} ocupado={enviando}>
      <form onSubmit={passar} noValidate className="jan-form">
        <p className="mt">Quem pega o chamado aparece na lista e na conversa para o resto da equipe.</p>
        <EscolherConta rotulo="PARA QUEM DA EQUIPE" dica="Nome ou @ de quem é da equipe" escolhida={para} aoEscolher={setPara} />
        {erro && <p className="erro" role="alert">{erro}</p>}
        <div className="mb mb-q">
          {!comigo && eu.userId && (
            <button
              type="button"
              className="bt"
              disabled={enviando}
              onClick={() => void enviar(() => mudarResponsavel(conversa.id, eu.userId), 'O chamado está com você.')}
            >
              Pegar para mim
            </button>
          )}
          {conversa.responsavel && (
            <button
              type="button"
              className="bt"
              disabled={enviando}
              onClick={() => void enviar(() => mudarResponsavel(conversa.id, null), 'O chamado ficou sem responsável.')}
            >
              Largar
            </button>
          )}
          <button type="button" className="bt" onClick={aoFechar} disabled={enviando}>Cancelar</button>
          <button type="submit" className="bt pri" disabled={enviando}>{enviando ? 'Salvando…' : 'Passar'}</button>
        </div>
      </form>
    </Janela>
  )
}

export function JanelaDoAssunto({ conversa, aoFechar, aoConcluir }: Props) {
  const [assunto, setAssunto] = useState<Assunto>(conversa.assunto)
  const { enviando, erro, enviar } = useEnvio(aoConcluir)

  function salvar(e: FormEvent) {
    e.preventDefault()
    if (assunto === conversa.assunto) aoFechar()
    else void enviar(() => mudarAssunto(conversa.id, assunto), 'Assunto mudado.')
  }

  return (
    <Janela titulo="Mudar assunto" aoFechar={aoFechar} ocupado={enviando}>
      <form onSubmit={salvar} noValidate className="jan-form">
        <fieldset>
          <legend>DO QUE É O CHAMADO</legend>
          <div className="chs">
            {ASSUNTOS.map((a) => (
              <label key={a.assunto} className={a.assunto === assunto ? 'on' : undefined}>
                <input type="radio" name="assunto" checked={a.assunto === assunto} onChange={() => setAssunto(a.assunto)} />
                {a.rotulo}
              </label>
            ))}
          </div>
        </fieldset>
        {erro && <p className="erro" role="alert">{erro}</p>}
        <div className="mb">
          <button type="button" className="bt" onClick={aoFechar} disabled={enviando}>Cancelar</button>
          <button type="submit" className="bt pri" disabled={enviando}>{enviando ? 'Salvando…' : 'Salvar'}</button>
        </div>
      </form>
    </Janela>
  )
}

/** Abre uma denúncia em nome de quem abriu o chamado, contra uma conta ou a partida ou o campeonato ligado ao chamado. */
export function JanelaDeDenuncia({ conversa, aoFechar, aoConcluir }: Props) {
  const alvos = alvosDaDenuncia(conversa.ligadoA)
  const [alvo, setAlvo] = useState(alvos[alvos.length - 1].alvo)
  const [conta, setConta] = useState<Pessoa | null>(null)
  const [motivo, setMotivo] = useState('')
  const { enviando, erro, setErro, enviar } = useEnvio(aoConcluir)
  const escolhido = alvos.find((a) => a.alvo === alvo)

  function denunciar(e: FormEvent) {
    e.preventDefault()
    const alvoId = alvo === 'PERFIL' ? conta?.userId : escolhido?.id
    if (!alvoId) {
      setErro('Escolha a conta denunciada.')
      return
    }
    if (conta && alvo === 'PERFIL' && conta.userId === conversa.pessoa.userId) {
      setErro('A denúncia sai em nome de quem abriu o chamado: escolha outra conta.')
      return
    }
    if (!motivo) {
      setErro('Escolha o motivo.')
      return
    }
    void enviar(() => denunciarPeloChamado(conversa.id, alvo, alvoId, motivo), 'Denúncia aberta. Ela já está na fila de Denúncias.')
  }

  return (
    <Janela titulo="Virar denúncia" aoFechar={aoFechar} ocupado={enviando}>
      <form onSubmit={denunciar} noValidate className="jan-form">
        <p className="mt">
          A denúncia sai em nome de quem abriu o chamado, com o texto do chamado como relato. O chamado continua aberto.
        </p>
        <fieldset>
          <legend>O QUE DENUNCIAR</legend>
          <div className="chs">
            {alvos.map((a) => (
              <label key={a.alvo} className={a.alvo === alvo ? 'on' : undefined}>
                <input type="radio" name="alvo" checked={a.alvo === alvo} onChange={() => setAlvo(a.alvo)} />
                {a.rotulo}
              </label>
            ))}
          </div>
        </fieldset>
        {alvo === 'PERFIL' && (
          <EscolherConta rotulo="QUAL CONTA" dica="Nome, @ ou e-mail" escolhida={conta} aoEscolher={setConta} />
        )}
        <fieldset>
          <legend>MOTIVO</legend>
          <div className="chs">
            {MOTIVOS.map((m) => (
              <label key={m.valor} className={m.valor === motivo ? 'on' : undefined}>
                <input type="radio" name="motivo" checked={m.valor === motivo} onChange={() => setMotivo(m.valor)} />
                {m.rotulo}
              </label>
            ))}
          </div>
        </fieldset>
        {erro && <p className="erro" role="alert">{erro}</p>}
        <div className="mb">
          <button type="button" className="bt" onClick={aoFechar} disabled={enviando}>Cancelar</button>
          <button type="submit" className="bt vm pri" disabled={enviando}>{enviando ? 'Abrindo…' : 'Abrir denúncia'}</button>
        </div>
      </form>
    </Janela>
  )
}
