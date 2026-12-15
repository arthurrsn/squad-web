import { useState, type FormEvent } from 'react'
import { DIAS_DE_SUSPENSAO, MOTIVOS, quem } from './regrasDaConta.ts'
import { erroDaTela } from './erros.ts'
import { Janela } from './Janela'
import { fimDaSuspensao } from './tempo.ts'

type Props = {
  tipo: 'suspender' | 'banir'
  arroba: string | null
  motivoInicial?: string
  aoConfirmar: (dias: number, motivo: string, nota: string | null) => Promise<void>
  aoFechar: () => void
}

const NOTA_MAX = 500

/** Suspender (1, 7 ou 30 dias e o motivo) ou banir (o motivo), com nota opcional para a equipe. */
export function JanelaDePunicao({ tipo, arroba, motivoInicial, aoConfirmar, aoFechar }: Props) {
  const [dias, setDias] = useState(7)
  const [motivo, setMotivo] = useState(motivoInicial ?? '')
  const [nota, setNota] = useState('')
  const [erro, setErro] = useState<string>()
  const [enviando, setEnviando] = useState(false)
  const [agora] = useState(() => new Date())
  const suspender = tipo === 'suspender'

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (!motivo) {
      setErro('Escolha o motivo.')
      return
    }
    setErro(undefined)
    setEnviando(true)
    try {
      await aoConfirmar(dias, motivo, nota.trim() || null)
    } catch (err) {
      setErro(erroDaTela(err))
      setEnviando(false)
    }
  }

  return (
    <Janela titulo={suspender ? `Suspender ${quem(arroba)}` : `Banir ${quem(arroba)}?`} aoFechar={aoFechar} ocupado={enviando}>
      <form onSubmit={enviar} noValidate className="jan-form">
        {suspender ? (
          <fieldset>
            <legend>POR QUANTO TEMPO</legend>
            <div className="chs">
              {DIAS_DE_SUSPENSAO.map((d) => (
                <label key={d} className={d === dias ? 'on' : undefined}>
                  <input type="radio" name="dias" checked={d === dias} onChange={() => setDias(d)} />
                  {d === 1 ? '1 dia' : `${d} dias`}
                </label>
              ))}
            </div>
            <p className="mt">
              Até {fimDaSuspensao(dias, agora)}. A conta não entra no app nesse tempo, e a pessoa recebe um e-mail com
              o motivo.
            </p>
          </fieldset>
        ) : (
          <p className="mt">
            A conta sai da Squad e os dados dela são apagados. A pessoa recebe um e-mail com o motivo e não consegue criar
            outra conta com este e-mail. Depois dá para liberar o e-mail pela ficha, mas a conta não volta.
          </p>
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
        <label className="rotulo" htmlFor="nota">
          NOTA PARA A EQUIPE <em>OPCIONAL</em>
        </label>
        <textarea
          id="nota"
          value={nota}
          maxLength={NOTA_MAX}
          placeholder="O que aconteceu, para quem olhar depois"
          onChange={(e) => setNota(e.target.value)}
        />
        {erro && <p className="erro" role="alert">{erro}</p>}
        <div className="mb">
          <button type="button" className="bt" onClick={aoFechar} disabled={enviando}>Cancelar</button>
          <button type="submit" className="bt vm pri" disabled={enviando}>
            {enviando
              ? suspender ? 'Suspendendo…' : 'Banindo…'
              : suspender ? `Suspender por ${dias === 1 ? '1 dia' : `${dias} dias`}` : `Banir ${quem(arroba)}`}
          </button>
        </div>
      </form>
    </Janela>
  )
}
