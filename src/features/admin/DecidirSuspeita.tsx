import { useState, type FormEvent } from 'react'
import { dispensarSuspeita, suspenderSuspeita } from './apiDaLiga.ts'
import { erroDaTela } from './erros.ts'
import { Janela } from './Janela'
import {
  corpoDaSuspensao, DIAS_MAX, DIAS_PRONTOS, errosDaDecisao, MOTIVO_MAX, nomeDe, type Suspeita,
} from './suspeitas.ts'
import { fimDaSuspensao } from './tempo.ts'

type Props = { suspeita: Suspeita; pode: boolean; aoDecidir: () => void }

/** O painel "Decidir": dispensar com motivo ou suspender da Liga por N dias (confirmação antes de suspender). */
export function DecidirSuspeita({ suspeita, pode, aoDecidir }: Props) {
  const [acao, setAcao] = useState<'dispensar' | 'suspender'>('suspender')
  const [dias, setDias] = useState<number | 'outro'>(90)
  const [outro, setOutro] = useState('')
  const [quem, setQuem] = useState<string | null>(null)
  const [motivo, setMotivo] = useState('')
  const [erros, setErros] = useState<{ motivo?: string; dias?: string }>({})
  const [erro, setErro] = useState<string>()
  const [confirmando, setConfirmando] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [agora] = useState(() => new Date())

  const diasValor = dias === 'outro' ? (outro.trim() === '' ? null : Number(outro)) : dias
  const alvos = quem ? suspeita.pessoas.filter((p) => p.userId === quem) : suspeita.pessoas
  const nomeDosAlvos = alvos.map(nomeDe).join(' e ')

  function pedir(e: FormEvent) {
    e.preventDefault()
    const achados = errosDaDecisao({ acao, motivo, dias: diasValor })
    setErros(achados)
    setErro(undefined)
    if (Object.keys(achados).length > 0) return
    if (acao === 'suspender') setConfirmando(true)
    else void enviar()
  }

  async function enviar() {
    if (enviando) return
    setEnviando(true)
    try {
      if (acao === 'dispensar') await dispensarSuspeita(suspeita.id, motivo.trim())
      else await suspenderSuspeita(suspeita.id, corpoDaSuspensao(diasValor ?? 0, motivo, quem ? [quem] : null))
      aoDecidir()
    } catch (e) {
      setConfirmando(false)
      setErro(erroDaTela(e))
      setEnviando(false)
    }
  }

  const suspende = acao === 'suspender'
  return (
    <form className="sp-decidir" onSubmit={pedir} noValidate aria-label="Decidir">
      <small className="sp-rot">DECIDIR</small>
      <fieldset disabled={!pode || enviando} className="sp-fs">
        <legend className="sp-so-leitor">O que fazer com esta conta</legend>
        <label className={`sp-op${acao === 'dispensar' ? ' on' : ''}`}>
          <input type="radio" name="acao" checked={!suspende} onChange={() => setAcao('dispensar')} />
          <span>
            <b>Dispensar</b>
            <small>Sai da fila. O que já é automático continua.{suspeita.ehPar ? ' Os jogos continuam valendo.' : ''}</small>
          </span>
        </label>
        <label className={`sp-op${suspende ? ' on' : ''}`}>
          <input type="radio" name="acao" checked={suspende} onChange={() => setAcao('suspender')} />
          <span>
            <b>Suspender da Liga</b>
            <small>Sem ranqueada pelo tempo escolhido, a contar de hoje.</small>
          </span>
        </label>

        {suspende && (
          <div className="sp-sub">
            {suspeita.ehPar && (
              <div role="group" aria-label="Quem">
                <small className="sp-rot">QUEM</small>
                <div className="chs">
                  <label className={quem === null ? 'on' : undefined}>
                    <input type="radio" name="quem" checked={quem === null} onChange={() => setQuem(null)} />
                    Os dois
                  </label>
                  {suspeita.pessoas.map((p) => (
                    <label key={p.userId} className={quem === p.userId ? 'on' : undefined}>
                      <input type="radio" name="quem" checked={quem === p.userId} onChange={() => setQuem(p.userId)} />
                      Só {nomeDe(p)}
                    </label>
                  ))}
                </div>
              </div>
            )}
            <div role="group" aria-label="Por quanto tempo">
              <small className="sp-rot">POR QUANTO TEMPO</small>
              <div className="chs">
                {DIAS_PRONTOS.map((d) => (
                  <label key={d} className={dias === d ? 'on' : undefined}>
                    <input type="radio" name="dias" checked={dias === d} onChange={() => setDias(d)} />
                    {d} dias
                  </label>
                ))}
                <label className={dias === 'outro' ? 'on' : undefined}>
                  <input type="radio" name="dias" checked={dias === 'outro'} onChange={() => setDias('outro')} />
                  Outro
                </label>
              </div>
              {dias === 'outro' && (
                <>
                  <label className="sp-rot" htmlFor="sp-outro">QUANTOS DIAS (1 A {DIAS_MAX})</label>
                  <input
                    id="sp-outro" className="sp-campo" type="number" inputMode="numeric" min={1} max={DIAS_MAX}
                    value={outro} onChange={(e) => setOutro(e.target.value)} aria-invalid={erros.dias ? true : undefined}
                  />
                </>
              )}
              {erros.dias && <p className="erro" role="alert">{erros.dias}</p>}
              {diasValor !== null && diasValor >= 1 && diasValor <= DIAS_MAX && (
                <p className="sp-aj">Até {fimDaSuspensao(diasValor, agora)}.</p>
              )}
            </div>
          </div>
        )}

        <label className="sp-rot" htmlFor="sp-motivo">{suspende ? 'MOTIVO · A PESSOA LÊ' : 'MOTIVO · SÓ A EQUIPE VÊ'}</label>
        <textarea
          id="sp-motivo" className="sp-campo" value={motivo} maxLength={MOTIVO_MAX} rows={3}
          placeholder={suspende ? 'Por que a Liga suspende esta conta' : 'Por que esta conta não precisa de ação'}
          onChange={(e) => setMotivo(e.target.value)} aria-invalid={erros.motivo ? true : undefined}
        />
        {erros.motivo && <p className="erro" role="alert">{erros.motivo}</p>}
      </fieldset>

      {erro && <p className="erro" role="alert">{erro}</p>}
      {!pode && <p className="sp-aj">Só ADMIN e DONO decidem. Você vê a fila.</p>}
      <button type="submit" className={`bt vm pri${suspende ? ' perigo' : ''}`} disabled={!pode || enviando}>
        {enviando ? 'Enviando…' : suspende ? 'Suspender da Liga' : 'Dispensar'}
      </button>
      {suspende && <p className="sp-aj">Para suspender a conta inteira, use Contas. A pessoa recebe a decisão e o motivo nas Novidades.</p>}

      {confirmando && (
        <Janela titulo={`Suspender ${nomeDosAlvos} da Liga?`} aoFechar={() => setConfirmando(false)} ocupado={enviando}>
          <div className="jan-form">
            <p className="mt">{diasValor} dias sem ranqueada, até {fimDaSuspensao(diasValor ?? 0, agora)}. A conta continua no app.</p>
            <ul className="sp-efeitos">
              <li>Não lança nem aceita desafio, e não entra em campeonato novo que vale pra Liga.</li>
              <li>Se já está num campeonato, segue jogando; os pontos ficam congelados até o fim da suspensão.</li>
              <li>Recebe a decisão e o motivo nas Novidades.</li>
              <li>Os jogos que já valeram não mudam.</li>
            </ul>
            {erro && <p className="erro" role="alert">{erro}</p>}
            <div className="mb">
              <button type="button" className="bt" onClick={() => setConfirmando(false)} disabled={enviando}>Voltar</button>
              <button type="button" className="bt vm pri perigo" onClick={() => void enviar()} disabled={enviando}>
                {enviando ? 'Suspendendo…' : 'Suspender da Liga'}
              </button>
            </div>
          </div>
        </Janela>
      )}
    </form>
  )
}
