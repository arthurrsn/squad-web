import { useState, type FormEvent } from 'react'
import { erroDoCampo } from '../../core/api/erros.ts'
import { bloquear, type Quadra } from './api.ts'
import { Campo } from './Campo'
import { diaValido, nomeDoDia } from './datas.ts'
import { instanteDoMinuto } from './dia.ts'
import { mensagemDoErro } from './erros.ts'
import { FIM_DO_DIA, hora, opcoesDeHora } from './grade.ts'
import { Janela } from './Janela'

type Props = {
  quadra: Quadra
  quadras: Quadra[]
  dia: string
  inicio: number
  fim: number
  aoFechar: () => void
  aoSalvar: (aviso: string) => void
}
type Erros = { cliente?: string; motivo?: string; fim?: string; geral?: string }

/** Um horário livre: anotar quem reservou fora do app ou fechar a quadra. */
export function JanelaDoHorario({ quadra, quadras, dia, inicio, fim, aoFechar, aoSalvar }: Props) {
  const [modo, setModo] = useState<'cliente' | 'bloqueio'>('cliente')
  const [cliente, setCliente] = useState('')
  const [motivo, setMotivo] = useState('')
  const [de, setDe] = useState(inicio)
  const [ate, setAte] = useState(fim)
  const [ateODia, setAteODia] = useState(dia)
  const [todas, setTodas] = useState(false)
  const [erros, setErros] = useState<Erros>({})
  const [enviando, setEnviando] = useState(false)
  const bloqueio = modo === 'bloqueio'

  async function enviar(e: FormEvent) {
    e.preventDefault()
    const diaFinal = bloqueio ? ateODia : dia
    const novos: Erros = {}
    if (!bloqueio && !cliente.trim()) novos.cliente = 'Escreva o nome de quem reservou.'
    if (!diaValido(diaFinal) || diaFinal < dia || (diaFinal === dia && ate <= de)) novos.fim = 'O fim vem depois do início.'
    setErros(novos)
    if (Object.keys(novos).length > 0) return

    setEnviando(true)
    const pedido = {
      inicio: instanteDoMinuto(dia, de),
      fim: instanteDoMinuto(diaFinal, ate),
      motivo: bloqueio ? motivo.trim() || null : null,
      cliente: bloqueio ? null : cliente.trim(),
    }
    const alvos = bloqueio && todas ? quadras : [quadra]
    const feitas: string[] = []
    try {
      // Uma por vez: repetir o pedido não duplica, então tentar de novo depois de uma falha é seguro.
      for (const alvo of alvos) {
        await bloquear(alvo.id, pedido)
        feitas.push(alvo.nome)
      }
      aoSalvar(bloqueio ? `${feitas.join(', ')}: horário bloqueado.` : `Reserva de ${pedido.cliente} anotada.`)
    } catch (err) {
      const nome = alvos[feitas.length].nome
      const doServidor: Erros = {
        cliente: erroDoCampo(err, 'cliente'),
        motivo: erroDoCampo(err, 'motivo'),
        fim: erroDoCampo(err, 'fim') ?? erroDoCampo(err, 'inicio'),
      }
      if (!Object.values(doServidor).some(Boolean)) doServidor.geral = mensagemDoErro(err)
      if (alvos.length > 1) {
        doServidor.geral = `${nome}: ${doServidor.geral ?? doServidor.fim ?? 'não deu para bloquear.'}${
          feitas.length > 0 ? ` Já bloqueadas: ${feitas.join(', ')}.` : ''
        }`
      }
      setErros(doServidor)
      setEnviando(false)
    }
  }

  return (
    <Janela titulo={quadra.nome} apoio={`${nomeDoDia(dia)} · ${hora(inicio)} às ${hora(fim)}`} aoFechar={aoFechar}>
      <form onSubmit={enviar} noValidate>
        <div className="seg" role="group" aria-label="O que fazer com o horário">
          <button type="button" aria-pressed={!bloqueio} onClick={() => setModo('cliente')}>Anotar reserva</button>
          <button type="button" aria-pressed={bloqueio} onClick={() => setModo('bloqueio')}>Bloquear</button>
        </div>
        {bloqueio ? (
          <Campo
            id="bloqueio-motivo"
            rotulo="Motivo (opcional)"
            valor={motivo}
            aoMudar={setMotivo}
            erro={erros.motivo}
            maxLength={120}
            placeholder="Manutenção, feriado, chuva"
            ajuda="Só você vê."
          />
        ) : (
          <Campo
            id="reserva-cliente"
            rotulo="Quem reservou"
            valor={cliente}
            aoMudar={setCliente}
            erro={erros.cliente}
            maxLength={60}
            autoComplete="off"
            placeholder="Nome do cliente"
            ajuda="Reserva por telefone ou no balcão. Só você vê o nome."
          />
        )}
        <div className="linha">
          <label htmlFor="horario-de">
            Das
            <select id="horario-de" value={de} onChange={(e) => setDe(Number(e.target.value))}>
              {opcoesDeHora(0, FIM_DO_DIA - 30, de).map((m) => <option key={m} value={m}>{hora(m)}</option>)}
            </select>
          </label>
          <label htmlFor="horario-ate">
            Até
            <select id="horario-ate" value={ate} onChange={(e) => setAte(Number(e.target.value))}>
              {opcoesDeHora(30, FIM_DO_DIA, ate).map((m) => <option key={m} value={m}>{hora(m)}</option>)}
            </select>
          </label>
          {bloqueio && (
            <label htmlFor="horario-dia">
              Do dia
              <input id="horario-dia" type="date" min={dia} value={ateODia} onChange={(e) => setAteODia(e.target.value)} />
            </label>
          )}
        </div>
        {erros.fim && <p className="erro" role="alert">{erros.fim}</p>}
        {bloqueio && quadras.length > 1 && (
          <label className="opcao">
            <input type="checkbox" checked={todas} onChange={(e) => setTodas(e.target.checked)} />
            Em todas as {quadras.length} quadras
          </label>
        )}
        {erros.geral && <p className="erro" role="alert">{erros.geral}</p>}
        <button type="submit" className="bt pri" disabled={enviando}>
          {enviando ? 'Salvando…' : bloqueio ? 'Bloquear horário' : 'Anotar reserva'}
        </button>
      </form>
    </Janela>
  )
}
