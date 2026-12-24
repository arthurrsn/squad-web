import { useId, useState, type ReactNode } from 'react'
import {
  adicionarDia,
  DIAS,
  MARCACOES,
  SEM_LUGAR,
  tirarDia,
  trocarData,
  trocarLugar,
  trocarMarcacao,
  type Dia,
} from './diasDoCampeonato.ts'
import { doCampo, type FormDeDados } from './fichaDoCampeonato.ts'
import { Icone } from './Icone'
import { LocalDoCampeonato, type Local } from './LocalDoCampeonato'
import { partesDoDia } from './tempo.ts'

type Props = {
  f: FormDeDados
  esporte: string
  raioKm: number
  /** Depois do sorteio a opção e os dias não mudam. */
  travado: boolean
  trava: ReactNode
  erros: { local?: string; comecaEm?: string; dias?: string }
  aoMudar: (parte: Partial<FormDeDados>) => void
}

/** Onde e quando, com as três opções da etapa 3 do app (varios-dias.html): um dia só, vários dias ou jogo a jogo. */
export function OndeEQuando({ f, esporte, raioKm, travado, trava, erros, aoMudar }: Props) {
  const nome = useId()
  const jogoAJogo = f.marcacao === 'JOGO_A_JOGO'
  const dia = f.comecaEm.slice(0, 10)
  return (
    <>
      <fieldset className="cmp">
        <legend className="rot">QUANDO SÃO OS JOGOS {trava}</legend>
        <div className={travado ? 'cp-seg trv' : 'cp-seg'}>
          {MARCACOES.map((m) => (
            <label key={m.marcacao} className={f.marcacao === m.marcacao ? 'on' : undefined}>
              <input type="radio" name={nome} checked={f.marcacao === m.marcacao} disabled={travado} onChange={() => aoMudar(trocarMarcacao(f, m.marcacao, new Date()))} />
              {m.rotulo}
            </label>
          ))}
        </div>
      </fieldset>

      {f.marcacao === 'VARIOS_DIAS' && (
        <VariosDias dias={f.dias} esporte={esporte} raioKm={raioKm} travado={travado} erro={erros.dias ?? erros.comecaEm ?? erros.local} aoMudar={(dias) => aoMudar({ dias })} />
      )}

      {f.marcacao === 'UM_DIA' && (
        <>
          <LocalDoCampeonato
            valor={{ localNome: f.localNome, endereco: f.endereco, latitude: f.latitude, longitude: f.longitude, quadraId: f.quadraId }}
            esporte={esporte}
            raioKm={raioKm}
            erro={erros.local}
            aoMudar={aoMudar}
          />
          <fieldset className="cmp">
            <legend className="rot">QUANDO COMEÇA</legend>
            <div className="cp-dia-hora tres">
              <label>
                <span className="cp-mini">Dia</span>
                <input
                  type="date"
                  value={dia}
                  aria-invalid={erros.comecaEm ? true : undefined}
                  onChange={(e) => {
                    const novo = e.target.value
                    // O fim acompanha o dia; só o campeonato antigo, com fim noutro dia, guarda o seu.
                    const segue = !f.terminaEm || f.terminaEm === dia
                    aoMudar({ comecaEm: novo && `${novo}T${f.comecaEm.slice(11, 16) || '09:00'}`, ...(segue && { terminaEm: novo }) })
                  }}
                />
              </label>
              <label><span className="cp-mini">Hora</span><input type="time" value={f.comecaEm.slice(11, 16)} disabled={!dia} onChange={(e) => e.target.value && aoMudar({ comecaEm: `${dia}T${e.target.value}` })} /></label>
              {dia && f.terminaEm !== dia && (
                <label><span className="cp-mini">Termina</span><input type="date" value={f.terminaEm} min={dia} aria-invalid={erros.comecaEm ? true : undefined} onChange={(e) => aoMudar({ terminaEm: e.target.value || dia })} /></label>
              )}
            </div>
            {erros.comecaEm ? <p className="erro">{erros.comecaEm}</p> : <p className="aj">Começa depois que as inscrições fecham.</p>}
          </fieldset>
        </>
      )}

      {jogoAJogo && (
        <>
          <LocalDoCampeonato
            rotulo="EM QUE CIDADE"
            soCidade
            valor={{ ...f.cidade, quadraId: null }}
            esporte={esporte}
            raioKm={raioKm}
            erro={erros.local}
            aoMudar={(l) => aoMudar({ cidade: { ...f.cidade, ...semQuadra(l) } })}
          />
          <fieldset className="cmp">
            <legend className="rot">QUANDO COMEÇA</legend>
            <div className="cp-dia-hora">
              <label><span className="cp-mini">Começa</span><input type="date" value={dia} aria-invalid={erros.comecaEm ? true : undefined} onChange={(e) => aoMudar({ comecaEm: e.target.value })} /></label>
              <label><span className="cp-mini">Termina até</span><input type="date" value={f.terminaEm} min={dia || undefined} aria-invalid={erros.comecaEm ? true : undefined} onChange={(e) => aoMudar({ terminaEm: e.target.value })} /></label>
            </div>
            {erros.comecaEm ? <p className="erro">{erros.comecaEm}</p> : <p className="aj">Nenhum jogo é marcado antes do dia em que começa.</p>}
          </fieldset>
          <p className="aj">Depois do sorteio, todo jogo nasce “A marcar”. Você põe o dia, a hora e o lugar de cada um em Organizar, e os dois times recebem o aviso.</p>
        </>
      )}
    </>
  )
}

/** O dia guarda só o endereço e o ponto: a quadra da Squad não fica reservada nos vários dias. */
function semQuadra(l: Partial<Local>): Partial<Omit<Local, 'quadraId'>> {
  const { quadraId: _, ...resto } = l
  return resto
}

type VariosProps = { dias: Dia[]; esporte: string; raioKm: number; travado: boolean; erro?: string; aoMudar: (dias: Dia[]) => void }

/** Um dia = um canhoto do ingresso, com a data, a hora e o lugar; a busca do lugar abre logo abaixo. */
function VariosDias({ dias, esporte, raioKm, travado, erro, aoMudar }: VariosProps) {
  const [aberto, setAberto] = useState<number | null>(null)
  return (
    <div className="cmp">
      <ol className="cp-dias">
        {dias.map((d, i) => {
          const n = i + 1
          const p = partesDoDia(doCampo(d.inicio))
          return (
            <li key={i} className={aberto === i ? 'aberto' : undefined}>
              <div className="cp-dia">
                <label className="cp-canh">
                  <span aria-hidden="true">{p.semana}<b>{p.dia}</b>{p.mes}</span>
                  <input
                    type="date"
                    aria-label={`Data do dia ${n}`}
                    value={d.inicio.slice(0, 10)}
                    disabled={travado}
                    onClick={(e) => e.currentTarget.showPicker?.()}
                    onChange={(e) => e.target.value >= '2000' && aoMudar(trocarData(dias, i, e.target.value))}
                  />
                </label>
                <div className="cp-dia-d">
                  <div className="cp-dia-cab">
                    <span>DIA {n}</span>
                    {!travado && dias.length > DIAS.min && (
                      <button type="button" aria-label={`Tirar o dia ${n}`} onClick={() => { setAberto(null); aoMudar(tirarDia(dias, i)) }}><Icone nome="x" /></button>
                    )}
                  </div>
                  <input
                    className="cp-dia-h"
                    type="time"
                    aria-label={`Hora do dia ${n}`}
                    value={d.inicio.slice(11, 16)}
                    disabled={travado}
                    onChange={(e) => e.target.value && aoMudar(dias.map((x, k) => (k === i ? { ...x, inicio: `${x.inicio.slice(0, 10)}T${e.target.value}` } : x)))}
                  />
                  <button type="button" className="cp-dia-l" disabled={travado} aria-expanded={aberto === i} aria-label={`Lugar do dia ${n}: ${d.localNome || 'escolher'}`} onClick={() => setAberto(aberto === i ? null : i)}>
                    <span>{d.localNome || 'Onde é?'}</span>
                    {!travado && <u>{aberto === i ? 'Fechar' : d.localNome ? 'Trocar' : 'Escolher'}</u>}
                  </button>
                </div>
              </div>
              {aberto === i && !travado && (
                <LocalDoCampeonato
                  rotulo={`ONDE É O DIA ${n}`}
                  valor={{ ...SEM_LUGAR, ...d, quadraId: null }}
                  esporte={esporte}
                  raioKm={raioKm}
                  aoMudar={(l) => aoMudar(trocarLugar(dias, i, semQuadra(l)))}
                />
              )}
            </li>
          )
        })}
      </ol>
      {!travado && dias.length < DIAS.max && (
        <button type="button" className="cp-mais-dia" onClick={() => aoMudar(adicionarDia(dias))}>+ Adicionar outro dia</button>
      )}
      {erro ? <p className="erro" role="status">{erro}</p> : <p className="aj">Os jogos são divididos entre os dias no sorteio.</p>}
    </div>
  )
}
