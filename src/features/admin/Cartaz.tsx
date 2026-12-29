import marca from '../../assets/marca-squad.png'
import { ArrastarCamada } from './ArrastarCamada'
import type { Ajuste, Arte, Camada } from './arteDoCartaz.ts'
import { fundoDoCartaz, lugar, lugarDaTextura, textura } from './camadasDoCartaz.ts'
import { nomeDoEsporte } from './campeonatos.ts'
import type { Dados, Formato } from './fichaDoCampeonato.ts'
import { Icone } from './Icone'
import { ondeNoCartaz, quandoNoCartaz } from './diasDoCampeonato.ts'
import { textoSobre } from './posts.ts'

type DadosDoCartaz = Pick<Dados, 'nome' | 'edicao' | 'subtitulo' | 'esporte' | 'formato' | 'maxTimes' | 'localNome' | 'comecaEm' | 'marcacao' | 'dias'>
/** Com {@code mexer}, arrastar o cartaz move a camada escolhida (e as setas, com o cartaz focado). */
type Mexer = { camada: Camada; aoAjustar: (camada: Camada, ajuste: Ajuste) => void }
type Props = { arte: Arte; dados: DadosDoCartaz; arteUrl: string | null; fotoUrl: string | null; texturaUrl: string | null; mexer?: Mexer }

// A etiqueta do formato no cartaz do app (rotuloDoFormato, em maiúsculas e com "+" no lugar do "e").
const ETIQUETA_DO_FORMATO: Record<Formato, string> = { GRUPOS_E_MATA_MATA: 'GRUPOS + MATA-MATA', MATA_MATA: 'MATA-MATA', PONTOS_CORRIDOS: 'PONTOS CORRIDOS' }

const NOME_DA_CAMADA: Record<Camada, string> = { arte: 'a arte', textura: 'a textura', grafite: 'o grafite' }

/** A prévia do cartaz do app enquanto a equipe mexe na aba Arte e cores (o desenho de campeonato-app). */
export function Cartaz({ arte, dados, arteUrl, fotoUrl, texturaUrl, mexer }: Props) {
  const camada = textura(arte, texturaUrl)
  const nome = dados.nome || 'Campeonato'
  const fita = arte.fita.trim()
  const formato = ETIQUETA_DO_FORMATO[dados.formato]
  const quando = quandoNoCartaz(dados)
  return (
    <div className="ctz" style={fundoDoCartaz(arte, fotoUrl)}>
      <div className="ctz-camadas">
        {camada && <div className="ctz-tx" style={{ ...camada, ...lugarDaTextura(arte.ajustes.textura) }} aria-hidden="true" />}
        {arte.textura.tipo === 'GRAFITE' && (
          <div className="ctz-graf" style={lugar(arte.ajustes.grafite)} aria-hidden="true">{Array.from({ length: 5 }, () => nome).join(' ')}</div>
        )}
        {arteUrl && arte.artePosicao !== 'NENHUMA' && (
          <img className={arte.artePosicao === 'GIGANTE' ? 'ctz-arte gig' : 'ctz-arte'} style={lugar(arte.ajustes.arte)} src={arteUrl} alt="" />
        )}
      </div>
      <div className="ctz-c">
        {fita && <span className="ctz-fita"><span style={{ backgroundColor: arte.corFita, color: textoSobre(arte.corFita) }}>{fita}</span></span>}
        <span className="ctz-selo" style={{ color: arte.corDestaque, borderColor: arte.corDestaque }}><img src={marca} alt="Squad" />OFICIAL</span>
        <small style={{ color: arte.corDestaque }}>CAMPEONATO{dados.edicao ? ` · ${dados.edicao.toUpperCase()}` : ''}</small>
        <b className={nome.length <= 12 ? 'ctz-nome curto' : 'ctz-nome'}>{nome}</b>
        {dados.subtitulo && <span className="ctz-sub">{dados.subtitulo}</span>}
        <span className="ctz-chips">
          <i style={{ background: arte.corDestaque, borderColor: arte.corDestaque, color: textoSobre(arte.corDestaque) }}>INSCRIÇÕES ABERTAS</i>
          <i>{nomeDoEsporte(dados.esporte).toUpperCase()}</i>
          <i>{formato}</i>
          {dados.maxTimes > 0 && <i>{dados.maxTimes} TIMES</i>}
        </span>
        <span className="ctz-onde">
          {quando && <span><Icone nome="cal" />{quando}</span>}
          <span><Icone nome="local" />{ondeNoCartaz(dados)}</span>
        </span>
      </div>
      {mexer && (
        <ArrastarCamada
          nome={NOME_DA_CAMADA[mexer.camada]}
          ajuste={arte.ajustes[mexer.camada]}
          // A textura anda em % da largura nos dois eixos (ver lugarDaTextura).
          emLargura={mexer.camada === 'textura'}
          aoAjustar={(a) => mexer.aoAjustar(mexer.camada, a)}
        />
      )}
    </div>
  )
}
