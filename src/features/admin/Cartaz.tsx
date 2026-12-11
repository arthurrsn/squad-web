import { ArrastarCamada } from './ArrastarCamada'
import type { Ajuste, Arte, Camada } from './arteDoCartaz.ts'
import { fundoDoCartaz, lugar, lugarDaTextura, textura } from './camadasDoCartaz.ts'
import { nomeDoEsporte } from './campeonatos.ts'
import type { Dados } from './fichaDoCampeonato.ts'
import { diaEMes } from './tempo.ts'
import { textoSobre } from './posts.ts'

type DadosDoCartaz = Pick<Dados, 'nome' | 'edicao' | 'subtitulo' | 'esporte' | 'maxTimes' | 'localNome' | 'comecaEm'>
/**
 * Com {@code naPagina}, o cartaz não pinta fundo nem textura: a tela do app pinta os dois na página inteira (o fundo
 * do campeonato é da página, não só do topo). Com {@code mexer}, arrastar o cartaz move a camada escolhida (e as setas, com o cartaz focado). */
type Mexer = { camada: Camada; aoAjustar: (camada: Camada, ajuste: Ajuste) => void }
type Props = { arte: Arte; dados: DadosDoCartaz; arteUrl: string | null; fotoUrl: string | null; texturaUrl: string | null; mexer?: Mexer; naPagina?: boolean }

const NOME_DA_CAMADA: Record<Camada, string> = { arte: 'a arte', textura: 'a textura', grafite: 'o grafite' }

/** A prévia do cartaz do app enquanto a equipe mexe na aba Arte e cores (o desenho de campeonato-app). */
export function Cartaz({ arte, dados, arteUrl, fotoUrl, texturaUrl, mexer, naPagina }: Props) {
  const camada = naPagina ? null : textura(arte, texturaUrl)
  const nome = dados.nome || 'Campeonato'
  const fita = arte.fita.trim()
  return (
    <div className="ctz" style={naPagina ? undefined : fundoDoCartaz(arte, fotoUrl)}>
      {camada && <div className="ctz-tx" style={{ ...camada, ...lugarDaTextura(arte.ajustes.textura) }} aria-hidden="true" />}
      {arte.textura.tipo === 'GRAFITE' && (
        <div className="ctz-graf" style={lugar(arte.ajustes.grafite)} aria-hidden="true">{Array.from({ length: 5 }, () => nome).join(' ')}</div>
      )}
      {arteUrl && arte.artePosicao !== 'NENHUMA' && (
        <img className={arte.artePosicao === 'GIGANTE' ? 'ctz-arte gig' : 'ctz-arte'} style={lugar(arte.ajustes.arte)} src={arteUrl} alt="" />
      )}
      <div className="ctz-c">
        {fita && <span className="ctz-fita" style={{ background: arte.corFita, color: textoSobre(arte.corFita) }}>{fita}</span>}
        <span className="ctz-selo">{arte.selo}</span>
        <small style={{ color: arte.corDestaque }}>CAMPEONATO{dados.edicao ? ` · ${dados.edicao.toUpperCase()}` : ''}</small>
        <b className="ctz-nome">{nome}</b>
        {dados.subtitulo && <span className="ctz-sub">{dados.subtitulo}</span>}
        <span className="ctz-chips">
          <i style={{ background: arte.corDestaque, color: textoSobre(arte.corDestaque) }}>INSCRIÇÕES ABERTAS</i>
          <i>{nomeDoEsporte(dados.esporte).toUpperCase()}</i>
          {dados.maxTimes > 0 && <i>{dados.maxTimes} TIMES</i>}
        </span>
        <span className="ctz-onde">{dados.comecaEm ? `${diaEMes(dados.comecaEm)} · ` : ''}{dados.localNome ?? 'Local do campeonato'}</span>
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
