import { useId, useRef, useState, type FormEvent } from 'react'
import { anotarChamado, enviarAnexo, responderChamado } from './api.ts'
import {
  avisoDosOutros,
  chamadoMudou,
  conferirAnexos,
  respostaFechada,
  respostasProntas,
  TEXTO_MAX,
  TIPOS_DE_ANEXO,
  type Conversa,
} from './regrasDoChamado.ts'
import { erroDaTela } from './erros.ts'
import { Icone } from './Icone'

type Modo = 'resposta' | 'nota'

type Props = { conversa: Conversa; aoEnviar: (aviso: string) => void; aoMudar: () => void }

/** O campo do chamado: Responder a pessoa (com anexo e respostas prontas) ou Nota interna, que só a equipe vê. */
export function CaixaDeResposta({ conversa, aoEnviar, aoMudar }: Props) {
  const [modo, setModo] = useState<Modo>('resposta')
  const [resposta, setResposta] = useState('')
  const [nota, setNota] = useState('')
  const [anexos, setAnexos] = useState<File[]>([])
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string>()
  const [mudou, setMudou] = useState(false)
  const campo = useRef<HTMLTextAreaElement>(null)
  const id = useId()
  const outros = avisoDosOutros(conversa.outrosAbrindo)
  const ehResposta = modo === 'resposta'
  const texto = ehResposta ? resposta : nota
  const fechado = ehResposta ? respostaFechada(conversa) : null

  async function chavesDosAnexos(): Promise<string[] | null> {
    const chaves: string[] = []
    try {
      for (const a of anexos) chaves.push(await enviarAnexo(a))
      return chaves
    } catch {
      setErro('Não deu pra enviar a imagem. Confere a conexão e tenta de novo, ou tira o anexo.')
      return null
    }
  }

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (!texto.trim()) {
      setErro(ehResposta ? 'Escreva a resposta.' : 'Escreva a nota.')
      return
    }
    setErro(undefined)
    setMudou(false)
    setEnviando(true)
    try {
      if (ehResposta) {
        // Os anexos sobem de novo a cada tentativa: a chave de um envio recusado já foi apagada pelo backend.
        const chaves = await chavesDosAnexos()
        if (chaves === null) return
        await responderChamado(conversa.id, resposta.trim(), chaves, conversa.ultimaMensagemId)
        setResposta('')
        setAnexos([])
        aoEnviar('Resposta enviada. A pessoa recebe no app, em Ajuda.')
      } else {
        await anotarChamado(conversa.id, nota.trim())
        setNota('')
        aoEnviar('Nota salva. Só a equipe vê.')
      }
    } catch (err) {
      if (chamadoMudou(err)) {
        setMudou(true)
        aoMudar()
      } else {
        setErro(erroDaTela(err))
      }
    } finally {
      setEnviando(false)
    }
  }

  function anexar(lista: FileList | null) {
    const novos = Array.from(lista ?? [])
    if (novos.length === 0) return
    const recusa = conferirAnexos(anexos.length, novos)
    setErro(recusa ?? undefined)
    if (!recusa) setAnexos([...anexos, ...novos])
  }

  return (
    <form className="resp" onSubmit={enviar} noValidate>
      {outros && <p className="aviso"><Icone nome="olho" />{outros}</p>}
      {mudou && (
        <p className="aviso" role="alert">
          <Icone nome="relogio" />
          {conversa.situacao === 'RESOLVIDO'
            ? 'Outra pessoa da equipe resolveu este chamado enquanto você escrevia. A resposta não foi enviada.'
            : 'Chegou mensagem nova neste chamado. A conversa foi atualizada e o seu texto continua aqui.'}
        </p>
      )}
      <div className="modo" role="group" aria-label="O que escrever">
        {(['resposta', 'nota'] as const).map((m) => (
          <button
            key={m}
            type="button"
            aria-pressed={modo === m}
            onClick={() => {
              setModo(m)
              setErro(undefined)
            }}
          >
            {m === 'resposta' ? 'Responder a pessoa' : 'Nota interna'}
          </button>
        ))}
      </div>
      {fechado ? (
        <p className="aj fechado">{fechado}</p>
      ) : (
        <>
          {ehResposta && (
            <div className="rapidas" role="group" aria-label="Respostas prontas">
              {respostasProntas(conversa.pessoa.nome).map((r) => (
                <button
                  key={r.rotulo}
                  type="button"
                  onClick={() => {
                    setResposta(r.texto)
                    campo.current?.focus()
                  }}
                >
                  {r.rotulo}
                </button>
              ))}
            </div>
          )}
          <label className="so-leitor" htmlFor={id}>{ehResposta ? 'Resposta para a pessoa' : 'Nota interna, só a equipe vê'}</label>
          <textarea
            id={id}
            ref={campo}
            className={ehResposta ? 'in' : 'in int'}
            value={texto}
            maxLength={TEXTO_MAX}
            placeholder={ehResposta ? 'Escreva para a pessoa' : 'Anote para a equipe. A pessoa não vê.'}
            aria-invalid={erro ? true : undefined}
            onChange={(e) => (ehResposta ? setResposta(e.target.value) : setNota(e.target.value))}
          />
          {ehResposta && anexos.length > 0 && (
            <ul className="anexos" aria-label="Anexos">
              {anexos.map((a, i) => (
                <li key={`${a.name}-${i}`}>
                  <span>{a.name}</span>
                  <button
                    type="button"
                    aria-label={`Tirar ${a.name}`}
                    disabled={enviando}
                    onClick={() => setAnexos(anexos.filter((_, j) => j !== i))}
                  >
                    <Icone nome="x" />
                  </button>
                </li>
              ))}
            </ul>
          )}
          {erro && <p className="erro" role="alert">{erro}</p>}
          <div className="lin">
            {ehResposta && (
              <label className="bt sm anexar">
                <Icone nome="clipe" />Anexar
                <input
                  className="so-leitor"
                  type="file"
                  accept={TIPOS_DE_ANEXO.join(',')}
                  multiple
                  disabled={enviando}
                  onChange={(e) => {
                    anexar(e.target.files)
                    e.target.value = ''
                  }}
                />
              </label>
            )}
            <span className="aj">
              {ehResposta
                ? 'A pessoa recebe no app, em Ajuda, com notificação. Se ela responder depois de resolvido, o chamado reabre.'
                : 'Só a equipe vê. Não muda a situação nem avisa a pessoa.'}
            </span>
            <button type="submit" className="bt pri" disabled={enviando}>
              {enviando ? 'Enviando…' : ehResposta ? 'Responder' : 'Salvar nota'}
            </button>
          </div>
        </>
      )}
    </form>
  )
}
