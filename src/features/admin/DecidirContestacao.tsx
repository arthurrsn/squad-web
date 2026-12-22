import { useState, type FormEvent } from 'react'
import { decidirContestacao } from './apiDaLiga.ts'
import {
  erroDoPorque, PORQUE_MAX, placarEmTexto, type Contestacao, type Vale,
} from './contestacoes.ts'
import { erroDaTela } from './erros.ts'
import { Janela } from './Janela'
import { diaCurto, horaCurta } from './tempo.ts'

type Props = { caso: Contestacao; pode: boolean; aoDecidir: () => void }

/** Decidir: vale o lançado ou o contestado, com o porquê que os dois times leem e a confirmação antes de gravar. */
export function DecidirContestacao({ caso, pode, aoDecidir }: Props) {
  const [vale, setVale] = useState<Vale | null>(null)
  const [porque, setPorque] = useState('')
  const [erros, setErros] = useState<{ vale?: string; porque?: string }>({})
  const [erro, setErro] = useState<string>()
  const [confirmando, setConfirmando] = useState(false)
  const [enviando, setEnviando] = useState(false)

  if (caso.situacao === 'DECIDIDA' && caso.decisao) return <Decidida caso={caso} />

  const contestado = caso.versoes[0]?.placar ?? null
  // Dentro do prazo e com uma versão só: dá para decidir, mas a confirmação avisa quem ainda não falou.
  const semVersao = caso.situacao === 'ESPERANDO_OUTRO_LADO'
  const calado = caso.versoes[0]?.lado === 'A' ? caso.timeB : caso.versoes[0]?.lado === 'B' ? caso.timeA : 'outro time'
  const opcoes: { v: Vale; titulo: string; placar: string }[] = [
    { v: 'LANCADO', titulo: 'Vale o placar lançado', placar: placarEmTexto(caso.lancado) },
    { v: 'CONTESTADO', titulo: 'Vale o placar contestado', placar: placarEmTexto(contestado) },
  ]
  const nomeDe = (placar: string) => placar.replace(/^(\S+) × (\S+)/, `${caso.timeA} $1 × $2 ${caso.timeB}`)

  function pedir(e: FormEvent) {
    e.preventDefault()
    const achados = { ...(vale ? {} : { vale: 'Escolha o placar que vale.' }), ...(erroDoPorque(porque) && { porque: erroDoPorque(porque) as string }) }
    setErros(achados)
    setErro(undefined)
    if (Object.keys(achados).length === 0) setConfirmando(true)
  }

  async function enviar() {
    if (enviando || !vale) return
    setEnviando(true)
    try {
      await decidirContestacao(caso.id, vale, porque.trim())
      aoDecidir()
    } catch (e) {
      setConfirmando(false)
      setErro(erroDaTela(e))
      setEnviando(false)
    }
  }

  return (
    <form className="sp-decidir" onSubmit={pedir} noValidate aria-label="Decidir">
      <small className="sp-rot">DECIDIR</small>
      <fieldset disabled={!pode || enviando} className="sp-fs">
        <legend className="sp-so-leitor">Qual placar vale</legend>
        {opcoes.map((o) => (
          <label key={o.v} className={`sp-op${vale === o.v ? ' on' : ''}`}>
            <input type="radio" name="vale" checked={vale === o.v} onChange={() => { setVale(o.v); setErros((x) => ({ ...x, vale: undefined })) }} />
            <span><b>{o.titulo}</b><small>{nomeDe(o.placar)}</small></span>
          </label>
        ))}
        {erros.vale && <p className="erro" role="alert">{erros.vale}</p>}
        <label className="sp-rot" htmlFor="ct-porque">POR QUÊ · OS DOIS TIMES LEEM</label>
        <textarea
          id="ct-porque" className="sp-campo" rows={5} maxLength={PORQUE_MAX} value={porque}
          onChange={(e) => setPorque(e.target.value)} aria-invalid={erros.porque ? true : undefined}
        />
        {erros.porque && <p className="erro" role="alert">{erros.porque}</p>}
      </fieldset>
      {erro && <p className="erro" role="alert">{erro}</p>}
      {!pode && <p className="sp-aj">Só ADMIN e DONO decidem. Você vê a fila.</p>}
      <button type="submit" className="bt vm pri" disabled={!pode || enviando}>{enviando ? 'Enviando…' : 'Decidir'}</button>
      <p className="sp-aj">Os dois times recebem a decisão e o porquê nas Novidades.</p>

      {confirmando && vale && (
        <Janela titulo={semVersao ? 'Decidir sem a versão do outro time?' : 'Decidir esta contestação?'} aoFechar={() => setConfirmando(false)} ocupado={enviando}>
          <div className="jan-form">
            {semVersao && (
              <div className="sp-alerta ct-espera" role="note">
                <b>{calado === 'outro time' ? 'O outro time' : calado} ainda não mandou a versão.</b>
                <p>
                  {caso.respostaAte && `O prazo vai até ${diaCurto(caso.respostaAte).toLowerCase()}, ${horaCurta(caso.respostaAte)}. `}
                  Se decidir agora, esse time não responde mais. Quer prosseguir mesmo assim?
                </p>
              </div>
            )}
            <p className="mt">Vale o placar {vale === 'LANCADO' ? 'lançado' : 'contestado'}: {nomeDe(opcoes.find((o) => o.v === vale)?.placar ?? '')}.</p>
            <ul className="sp-efeitos">
              <li>A chave e a tabela do campeonato não mudam.</li>
              <li>Os pontos da Liga são refeitos com o placar decidido.</li>
              <li>Quem defendeu o placar errado recebe castigo na hora; quem ficou calado, não.</li>
              <li>A decisão é final e não se desfaz.</li>
            </ul>
            {erro && <p className="erro" role="alert">{erro}</p>}
            <div className="mb">
              <button type="button" className="bt" onClick={() => setConfirmando(false)} disabled={enviando}>{semVersao ? 'Esperar a versão' : 'Voltar'}</button>
              <button type="button" className="bt vm pri" onClick={() => void enviar()} disabled={enviando}>
                {enviando ? 'Decidindo…' : semVersao ? 'Decidir mesmo assim' : 'Decidir'}
              </button>
            </div>
          </div>
        </Janela>
      )}
    </form>
  )
}

function Decidida({ caso }: { caso: Contestacao }) {
  const d = caso.decisao
  if (!d) return null
  return (
    <div className="sp-decidir">
      <small className="sp-rot">DECIDIDA{d.em ? ` · ${diaCurto(d.em).toLowerCase()}` : ''}</small>
      <p><b>Valeu o placar {d.vale === 'LANCADO' ? 'lançado' : 'contestado'}</b></p>
      <small className="sp-rot">POR QUÊ · OS DOIS TIMES LEEM</small>
      <p className="ct-porque">{d.porque}</p>
      <small className="sp-rot">CASTIGADOS</small>
      {d.castigados.length === 0 ? (
        <p className="sp-aj">Ninguém levou castigo.</p>
      ) : (
        <ul className="ct-historico">
          {d.castigados.map((c) => (
            <li key={c.userId}><b>{c.nome ?? 'Responsável'}</b><span>sem ranqueada{c.ate ? ` até ${diaCurto(c.ate).toLowerCase()}` : ''}</span></li>
          ))}
        </ul>
      )}
    </div>
  )
}
