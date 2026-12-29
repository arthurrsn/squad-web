import type { CSSProperties, ReactNode } from 'react'
import icone from '../../assets/icone-squad.png'
import { Icone } from './Icone'
import type { Esporte } from './campeonatos.ts'
import type { Dados } from './fichaDoCampeonato.ts'
import { ladrilhos } from './local.ts'
import { diaEMes, horaDoRelogio, partesDoDia } from './tempo.ts'
import { TIMES_DE_EXEMPLO } from './timesDeExemplo.ts'

export type LugarNoApp = { esporte: Esporte | null } & Pick<Dados, 'localNome' | 'endereco' | 'latitude' | 'longitude' | 'marcacao' | 'dias' | 'comecaEm'>

/** As cores do esporte na página do app (visualDoEsporte), que não são as do painel. */
const COR_NO_APP: Record<Esporte, string> = { FUTEBOL: '#22c55e', VOLEI: '#facc15', FUTEVOLEI: '#ff8a3d', BEACH_TENNIS: '#38bdf8' }

/**
 * A tela do campeonato no app em volta do cartaz, como fica de verdade (desenho campeonato-app, inscrições abertas):
 * a personalidade (fundo, foto, textura, arte) fica só no cartaz e se funde no preto do app logo depois do organizador;
 * das abas para baixo é tudo escuro, igual em todo campeonato. Os times são de exemplo.
 */
export function TelaDoApp({ cartaz, maxTimes, lugar }: { cartaz: ReactNode; maxTimes: number; lugar: LugarNoApp }) {
  const vagas = Math.min(Math.max(maxTimes, 2), 16)
  const inscritos = Math.max(1, Math.ceil(vagas * 0.6))
  return (
    <div className="app-tela">
      <div className="app-topo">
        {cartaz}
        <span className="app-bt esq" aria-hidden="true"><Icone nome="volta" /></span>
        <span className="app-bt dir" aria-hidden="true"><Icone nome="up" /></span>
        <div className="app-org">
          <img className="app-org-av" src={icone} alt="" width={26} height={26} />
          <span>Organizado pela <b>Squad</b><br />1.240 pessoas seguem</span>
          <span className="app-seguir">Seguir</span>
        </div>
      </div>
      {lugar.marcacao === 'UM_DIA' ? <MapaNoApp {...lugar} /> : <QuandoEOndeNoApp {...lugar} />}
      <div className="app-abas"><span>Times</span></div>
      <div className="app-conf">
        <span>TIMES CONFIRMADOS</span>
        <b>{inscritos} DE {vagas}</b>
      </div>
      <div className="app-barras" aria-hidden="true">
        {Array.from({ length: vagas }, (_, i) => <i key={i} className={i < inscritos ? 'on' : undefined} />)}
      </div>
      <ul className="app-times">
        {Array.from({ length: inscritos }, (_, i) => {
          const time = TIMES_DE_EXEMPLO[i % TIMES_DE_EXEMPLO.length]
          return (
            <li key={i} style={{ background: time.cor }} className={time.escuro ? 'preto' : undefined}>
              <svg className="app-time-ic" viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d={time.icone} /></svg>
              <b>Time {i + 1}</b>
              <small>DUPLA · EXEMPLO</small>
            </li>
          )
        })}
      </ul>
      <span className="app-inscrever">Inscrever meu time</span>
      <span className="app-reg">Ver regulamento</span>
      <nav className="app-nav" aria-hidden="true">
        <span>Início</span><span className="on">Explorar</span><span>Criar</span><span>Agenda</span><span>Perfil</span>
      </nav>
    </div>
  )
}

/**
 * O cartão do lugar no app (CartaoDoMapa), como aparece para quem não ligou a localização: sem ela não há "2 km de você".
 * Sem endereço nem ponto o app não mostra o cartão.
 */
function MapaNoApp({ esporte, localNome, endereco, latitude, longitude }: LugarNoApp) {
  if (!endereco && latitude === null) return null
  const cor = COR_NO_APP[esporte ?? 'FUTEBOL']
  return (
    <div className="app-lugar">
      <div className="app-mapa">
        {latitude !== null && longitude !== null && (
          <>
            <div className="app-lads">
              {ladrilhos(latitude, longitude, 15).map((l) => <img key={l.chave} src={l.url} alt="" draggable={false} style={{ left: l.x, top: l.y }} />)}
            </div>
            <span className="app-pino" style={{ '--c': cor } as CSSProperties}><b>{localNome ?? 'Local'}</b><i /></span>
            <small>© OpenStreetMap</small>
          </>
        )}
      </div>
      <div className="app-lugar-pe">
        <span>{endereco ?? localNome}</span>
        <b>Abrir no mapa <i>↗</i></b>
      </div>
    </div>
  )
}

const DIAS_A_VISTA = 4

/** "Quando e onde" no app (QuandoEOnde): os dias do campeonato; no jogo a jogo, ainda sem jogo marcado. */
function QuandoEOndeNoApp({ marcacao, dias, comecaEm }: LugarNoApp) {
  return (
    <div className="app-qo">
      <b className="app-qo-t">Quando e onde</b>
      {dias.slice(0, DIAS_A_VISTA).map((d) => {
        const p = partesDoDia(d.inicio)
        return (
          <div key={d.inicio} className="app-qo-l">
            <span className="app-qo-q">{p.semana}<b>{p.dia}</b>{p.mes}</span>
            <span><b>{d.localNome || 'Lugar'}</b>{d.endereco && <>{d.endereco}<br /></>}Começa às {horaDoRelogio(d.inicio)}</span>
          </div>
        )
      })}
      {dias.length > DIAS_A_VISTA && <b className="app-qo-v">Ver os {dias.length} dias</b>}
      <p>
        {marcacao === 'VARIOS_DIAS'
          ? 'Tocar no lugar abre o mapa.'
          : `Cada jogo tem o seu dia e o seu lugar. Eles aparecem aqui conforme quem organiza marca${comecaEm ? `, a partir de ${diaEMes(comecaEm)}` : ''}.`}
      </p>
    </div>
  )
}
