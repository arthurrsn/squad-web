import { useEffect, useRef, useState } from 'react'
import { navegar } from '../../core/caminho.ts'
import { Link } from '../../core/Link'
import { quemReservou, textoDoCancelamento } from './agenda.ts'
import { agendaDoDia, type AgendaDaQuadra, type Local, type Quadra } from './api.ts'
import { diaValido, hojeEmSaoPaulo, horaEmSaoPaulo, nomeDoDia, segundaDaSemana, somarDias } from './datas.ts'
import { canceladasDoDia, colunaDoDia, faixaDoDia, intervalo, minutoNoDia, resumoDoDia, type Espaco } from './dia.ts'
import { mensagemDoErro } from './erros.ts'
import { reais, tempo } from './formato.ts'
import { hora } from './grade.ts'
import { Icone } from './Icone'
import { JanelaDaReserva, JanelaDoBloqueio } from './JanelaDoMarcado'
import { JanelaDoHorario } from './JanelaDoHorario'
import { enderecoDaAgenda } from './rotas.ts'

/** 30 minutos dão 44 px, já sem o respiro: a menor faixa ainda cabe no dedo. */
const PIXELS_POR_MINUTO = 1.6
/** Abaixo disso só cabe uma linha de texto. */
const CURTO_MINUTOS = 45
/** A busca costuma levar um piscar de olhos: sem um mínimo, o giro do botão nem seria visto. */
const GIRO_MINIMO_MS = 600
const CONFIRMACAO_MS = 2000
const SEMANA = ['SEG', 'TER', 'QUA', 'QUI', 'SEX', 'SÁB', 'DOM']

type Props = { locais: Local[]; localId: string | null; dia: string | null }

export function AgendaPage({ locais, localId, dia: pedido }: Props) {
  const local = locais.find((l) => l.id === localId) ?? locais[0]
  const [agora, setAgora] = useState(() => Date.now())
  const hoje = hojeEmSaoPaulo(new Date(agora))
  const dia = diaValido(pedido) ? pedido : hoje
  const chave = `${local.id} ${dia}`
  const [carregada, setCarregada] = useState<{ chave: string; agendas: AgendaDaQuadra[] }>()
  const [falha, setFalha] = useState<{ chave: string; mensagem: string }>()
  const [versao, setVersao] = useState(0)
  const [aberto, setAberto] = useState<{ quadra: Quadra; espaco: Espaco }>()
  const [aviso, setAviso] = useState<string>()
  const [atualizacao, setAtualizacao] = useState<'indo' | 'feita'>()
  const pedidaEm = useRef(0)
  const agendas = carregada?.chave === chave ? carregada.agendas : undefined
  const erro = falha?.chave === chave ? falha.mensagem : undefined

  useEffect(() => {
    const controle = new AbortController()
    let espera: number | undefined
    const terminar = (resultado?: 'feita') => {
      const falta = Math.max(0, pedidaEm.current + GIRO_MINIMO_MS - Date.now())
      espera = window.setTimeout(() => setAtualizacao((a) => (a === 'indo' ? resultado : a)), falta)
    }
    agendaDoDia(local.id, dia, controle.signal)
      .then((r) => {
        setCarregada({ chave: `${local.id} ${dia}`, agendas: Array.isArray(r?.quadras) ? r.quadras : [] })
        setFalha(undefined)
        terminar('feita')
      })
      .catch((e: unknown) => {
        if (controle.signal.aborted) return
        setFalha({ chave: `${local.id} ${dia}`, mensagem: mensagemDoErro(e) })
        terminar()
      })
    return () => {
      controle.abort()
      window.clearTimeout(espera)
    }
  }, [local.id, dia, versao])

  useEffect(() => {
    if (atualizacao !== 'feita') return
    const volta = window.setTimeout(() => setAtualizacao(undefined), CONFIRMACAO_MS)
    return () => window.clearTimeout(volta)
  }, [atualizacao])

  // Reservas entram pelo app a qualquer hora: voltar para a aba traz o que mudou, sem ficar perguntando ao servidor.
  useEffect(() => {
    const aoVoltar = () => {
      if (document.visibilityState === 'visible') recarregar()
    }
    document.addEventListener('visibilitychange', aoVoltar)
    return () => document.removeEventListener('visibilitychange', aoVoltar)
  }, [])

  function recarregar() {
    setAgora(Date.now())
    setVersao((v) => v + 1)
  }

  function atualizar() {
    if (atualizacao === 'indo') return
    pedidaEm.current = Date.now()
    setAtualizacao('indo')
    aoMudar()
  }

  function aoMudar(novoAviso?: string) {
    setAberto(undefined)
    setAviso(novoAviso)
    recarregar()
  }

  function irPara(outroDia: string, outroLocal = local.id) {
    setAviso(undefined)
    navegar(enderecoDaAgenda(outroLocal, outroDia))
  }

  const quadras = local.quadras.filter((q) => q.ativa || agendas?.some((a) => a.quadraId === q.id && a.reservas.some((r) => !r.canceladaEm)))
  const colunas = quadras.map((q) => colunaDoDia(q, agendas?.find((a) => a.quadraId === q.id), dia, agora))
  const resumo = resumoDoDia(quadras, colunas)
  const canceladas = canceladasDoDia(agendas ?? [])
  const segunda = segundaDaSemana(dia)

  return (
    <>
      <div className="cabeca">
        <div>
          <p className="olho">{dia === hoje ? 'Hoje' : 'Agenda'}</p>
          <h1>{nomeDoDia(dia)}</h1>
        </div>
        <button type="button" className={`bt atualizar ${atualizacao ?? ''}`} aria-disabled={atualizacao === 'indo'} onClick={atualizar}>
          <Icone nome={atualizacao === 'feita' ? 'feito' : 'atualizar'} />{' '}
          {atualizacao === 'indo' ? 'Atualizando…' : atualizacao === 'feita' ? 'Atualizado' : 'Atualizar'}
        </button>
        <span className="so-leitor" role="status">
          {atualizacao === 'indo' ? 'Atualizando a agenda' : atualizacao === 'feita' ? 'Agenda atualizada' : ''}
        </span>
      </div>

      {locais.length > 1 && (
        <div className="abas" role="group" aria-label="Local">
          {locais.map((l) => (
            <button key={l.id} type="button" aria-pressed={l.id === local.id} onClick={() => irPara(dia, l.id)}>{l.nome}</button>
          ))}
        </div>
      )}

      <nav className="semana" aria-label="Dias da semana">
        <button type="button" className="bt so-ic" onClick={() => irPara(somarDias(dia, -7))} aria-label="Semana anterior"><Icone nome="antes" /></button>
        {SEMANA.map((nome, i) => {
          const d = somarDias(segunda, i)
          return (
            <button key={d} type="button" className={d === hoje ? 'dia-b hoje' : 'dia-b'} aria-current={d === dia ? 'date' : undefined}
              aria-label={nomeDoDia(d)} onClick={() => irPara(d)}>
              <small>{nome}</small>
              <b>{Number(d.slice(8))}</b>
            </button>
          )
        })}
        <button type="button" className="bt so-ic" onClick={() => irPara(somarDias(dia, 7))} aria-label="Próxima semana"><Icone nome="depois" /></button>
      </nav>

      {aviso && <p className="aviso-ok" role="status">{aviso}</p>}

      {quadras.length === 0 && !erro ? (
        <div className="vazio-cx">
          <h2>Nenhuma quadra recebendo reserva</h2>
          <p>Cadastre uma quadra com os horários de funcionamento e ela aparece no app na hora.</p>
          <Link para={`/painel/locais/${local.id}/quadras/nova`} classe="bt pri"><Icone nome="mais" /> Cadastrar quadra</Link>
        </div>
      ) : erro ? (
        <div className="vazio-cx">
          <p className="erro" role="alert">{erro}</p>
          <button type="button" className="bt" aria-disabled={atualizacao === 'indo'} onClick={atualizar}>
            {atualizacao === 'indo' ? 'Tentando…' : 'Tentar de novo'}
          </button>
        </div>
      ) : !agendas ? (
        <div className="esqueleto" role="status" aria-label="Carregando a agenda" />
      ) : (
        <>
          <dl className="numeros">
            <div><dt>Reservas</dt><dd>{resumo.reservas}</dd></div>
            <div><dt>Tempo livre</dt><dd>{resumo.minutosLivres === 0 ? '0h' : tempo(resumo.minutosLivres)}</dd></div>
            <div><dt>Valor estimado</dt><dd>{reais(resumo.centavos)}</dd></div>
          </dl>
          <Grade quadras={quadras} colunas={colunas} linhaDoAgora={dia === hoje ? minutoNoDia(agora, dia) : null}
            aoAbrir={(quadra, espaco) => { setAviso(undefined); setAberto({ quadra, espaco }) }} />
          {canceladas.length > 0 && (
            <section className="canceladas">
              <h2>Canceladas</h2>
              <ul>
                {canceladas.map(({ quadraId, reserva }) => (
                  <li key={reserva.id}>
                    <b>{horaEmSaoPaulo(reserva.inicio)} · {local.quadras.find((q) => q.id === quadraId)?.nome}</b>
                    <span>{quemReservou(reserva.reservadoPor)}, {textoDoCancelamento(reserva)}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </>
      )}

      {(aberto?.espaco.tipo === 'livre' || aberto?.espaco.tipo === 'sobra') && (
        <JanelaDoHorario quadra={aberto.quadra} quadras={local.quadras.filter((q) => q.ativa)} dia={dia} inicio={aberto.espaco.inicio}
          fim={aberto.espaco.fim} aoFechar={() => setAberto(undefined)} aoSalvar={aoMudar} />
      )}
      {aberto?.espaco.tipo === 'reserva' && (
        <JanelaDaReserva quadra={aberto.quadra} reserva={aberto.espaco.reserva} horario={intervalo(aberto.espaco)} agora={agora}
          aoFechar={() => setAberto(undefined)} aoMudar={aoMudar} />
      )}
      {aberto?.espaco.tipo === 'bloqueio' && (
        <JanelaDoBloqueio quadra={aberto.quadra} bloqueio={aberto.espaco.bloqueio} agora={agora}
          aoFechar={() => setAberto(undefined)} aoMudar={aoMudar} />
      )}
    </>
  )
}

type GradeProps = { quadras: Quadra[]; colunas: Espaco[][]; linhaDoAgora: number | null; aoAbrir: (quadra: Quadra, espaco: Espaco) => void }

/** As quadras lado a lado, na mesma escala de horas. No celular, as colunas rolam para o lado e as horas ficam. */
function Grade({ quadras, colunas, linhaDoAgora, aoAbrir }: GradeProps) {
  const { abre, fecha } = faixaDoDia(colunas)
  const altura = (fecha - abre) * PIXELS_POR_MINUTO
  const horas = Array.from({ length: (fecha - abre) / 60 + 1 }, (_, i) => abre + i * 60)
  const topo = (minuto: number) => (minuto - abre) * PIXELS_POR_MINUTO
  return (
    <div className="grade-dia" tabIndex={0} role="region" aria-label="Horários por quadra">
      <div className="horas" aria-hidden="true">
        <div className="col-topo" />
        <div className="trilho" style={{ height: altura }}>
          {horas.map((m) => <span key={m} style={{ top: topo(m) }}>{hora(m)}</span>)}
        </div>
      </div>
      {quadras.map((quadra, i) => (
        <section key={quadra.id} className="coluna" aria-label={quadra.nome}>
          <h2 className="col-topo">{quadra.nome}{!quadra.ativa && <small>Desativada</small>}</h2>
          <div className="trilho" style={{ height: altura }}>
            {horas.map((m) => <i key={m} className="risco" style={{ top: topo(m) }} />)}
            {colunas[i].map((espaco) => {
              const de = Math.max(espaco.inicio, abre)
              const ate = Math.min(espaco.fim, fecha)
              if (ate <= de) return null
              const estilo = { top: topo(de) + 2, height: (ate - de) * PIXELS_POR_MINUTO - 4 }
              const texto = textoDoEspaco(espaco)
              if (espaco.tipo === 'passou') return <div key={`p${espaco.inicio}`} className="esp passou" style={estilo} />
              return (
                <button key={`${espaco.tipo}${espaco.inicio}`} type="button" className={`esp ${classeDoEspaco(espaco)}${ate - de < CURTO_MINUTOS ? ' curto' : ''}`} style={estilo}
                  aria-label={`${quadra.nome}, ${intervalo(espaco)}: ${texto.titulo}`} onClick={() => aoAbrir(quadra, espaco)}>
                  <b>{texto.titulo}</b>
                  <span>{texto.apoio}</span>
                </button>
              )
            })}
            {linhaDoAgora !== null && linhaDoAgora > abre && linhaDoAgora < fecha && <i className="agora" style={{ top: topo(linhaDoAgora) }} />}
          </div>
        </section>
      ))}
    </div>
  )
}

function classeDoEspaco(espaco: Espaco): string {
  if (espaco.tipo === 'bloqueio') return espaco.bloqueio.cliente ? 'cliente' : 'bloqueio'
  return espaco.tipo
}

function textoDoEspaco(espaco: Espaco): { titulo: string; apoio: string } {
  const horario = intervalo(espaco)
  switch (espaco.tipo) {
    case 'reserva': {
      const { nome, sobrenome } = espaco.reserva.reservadoPor
      const quem = [nome, sobrenome].filter(Boolean).join(' ') || 'Conta apagada'
      return { titulo: quem, apoio: `${horario} · ${espaco.reserva.origem === 'JOGO' ? 'campeonato' : 'app'}` }
    }
    case 'bloqueio':
      return espaco.bloqueio.cliente
        ? { titulo: espaco.bloqueio.cliente, apoio: `${horario} · por fora` }
        : { titulo: espaco.bloqueio.motivo ?? 'Bloqueado', apoio: horario }
    case 'sobra':
      return { titulo: `Sobra ${tempo(espaco.fim - espaco.inicio)}`, apoio: horario }
    default:
      return { titulo: 'Livre', apoio: horario }
  }
}
