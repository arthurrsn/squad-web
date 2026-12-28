import { useState } from 'react'
import { codigoDoErro, erroDoCampo } from '../../core/api/erros.ts'
import { intervaloDoBloqueio, quemReservou } from './agenda.ts'
import { cancelarReserva, desbloquear, type Bloqueio, type Quadra, type ReservaNaAgenda } from './api.ts'
import { Campo } from './Campo'
import { dataHoraCurta } from './datas.ts'
import { mensagemDoErro } from './erros.ts'
import { Janela } from './Janela'

type Comum = { quadra: Quadra; agora: number; aoFechar: () => void; aoMudar: (aviso?: string) => void }

export function JanelaDaReserva({ quadra, reserva, horario, agora, aoFechar, aoMudar }: Comum & {
  reserva: ReservaNaAgenda
  horario: string
}) {
  const [cancelando, setCancelando] = useState(false)
  const [motivo, setMotivo] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string>()
  const cancelavel = Date.parse(reserva.inicio) > agora

  async function cancelar() {
    setErro(undefined)
    setEnviando(true)
    try {
      await cancelarReserva(reserva.id, motivo.trim() || null)
      aoMudar('Reserva cancelada. Quem ia jogar recebeu o aviso.')
    } catch (err) {
      setErro(erroDoCampo(err, 'motivo') ?? mensagemDoErro(err))
      setEnviando(false)
      if (codigoDoErro(err) === 'HORARIO_PASSOU') setCancelando(false)
    }
  }

  return (
    <Janela titulo={horario} apoio={quadra.nome} aoFechar={aoFechar}>
      <dl className="dados">
        <div><dt>Quem reservou</dt><dd>{quemReservou(reserva.reservadoPor)}</dd></div>
        <div><dt>Pelo app</dt><dd>{reserva.origem === 'JOGO' ? 'Jogo de campeonato' : 'Partida'}</dd></div>
        <div><dt>Reservado em</dt><dd>{dataHoraCurta(reserva.criadaEm)}</dd></div>
      </dl>
      {cancelando ? (
        <>
          <Campo
            id="cancelar-motivo"
            rotulo="Motivo (opcional)"
            valor={motivo}
            aoMudar={setMotivo}
            maxLength={120}
            autoFocus
            ajuda={reserva.origem === 'JOGO' ? 'O jogo volta a ficar sem horário. Os jogadores veem o motivo.' : 'A partida é cancelada junto. Quem ia jogar vê o motivo.'}
          />
          {erro && <p className="erro" role="alert">{erro}</p>}
          <div className="acoes">
            <button type="button" className="bt vm" onClick={() => void cancelar()} disabled={enviando}>
              {enviando ? 'Cancelando…' : 'Cancelar reserva'}
            </button>
            <button type="button" className="bt" onClick={() => setCancelando(false)} disabled={enviando}>Voltar</button>
          </div>
        </>
      ) : (
        <>
          {erro && <p className="erro" role="alert">{erro}</p>}
          {cancelavel ? (
            <button type="button" className="bt vm" onClick={() => setCancelando(true)}>Cancelar reserva</button>
          ) : (
            <p className="apoio">Esse horário já começou.</p>
          )}
        </>
      )}
    </Janela>
  )
}

export function JanelaDoBloqueio({ quadra, bloqueio, agora, aoFechar, aoMudar }: Comum & { bloqueio: Bloqueio }) {
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string>()
  const cliente = bloqueio.cliente

  async function remover() {
    setErro(undefined)
    setEnviando(true)
    try {
      await desbloquear(quadra.id, bloqueio.id)
      aoMudar(cliente ? `Reserva de ${cliente} cancelada.` : 'Horário liberado.')
    } catch (err) {
      // Já removido em outra aba: a agenda recarrega e mostra como está.
      if (codigoDoErro(err) === 'BLOQUEIO_NAO_ENCONTRADO') return aoMudar()
      setErro(mensagemDoErro(err))
      setEnviando(false)
    }
  }

  return (
    <Janela titulo={cliente ?? 'Bloqueado'} apoio={`${quadra.nome} · ${intervaloDoBloqueio(bloqueio)}`} aoFechar={aoFechar}>
      <p className="apoio">{cliente ? 'Reserva feita fora do app, anotada por você.' : (bloqueio.motivo ?? 'Sem motivo anotado.')}</p>
      {erro && <p className="erro" role="alert">{erro}</p>}
      {Date.parse(bloqueio.fim) > agora && (
        <button type="button" className="bt vm" onClick={() => void remover()} disabled={enviando}>
          {enviando ? 'Liberando…' : cliente ? 'Cancelar e liberar o horário' : 'Liberar o horário'}
        </button>
      )}
    </Janela>
  )
}
