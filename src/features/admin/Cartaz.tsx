import type { CSSProperties } from 'react'
import icone from '../../assets/icone-squad.png'
import type { Arte } from './arteDoCartaz.ts'
import { nomeDoEsporte } from './campeonatos.ts'
import type { Dados } from './fichaDoCampeonato.ts'
import { textoSobre } from './posts.ts'

/** O fundo do cartaz: degradê da cor principal para a de fundo, a foto escurecida e tingida, ou a cor lisa. */
function fundoDoCartaz(a: Arte, fotoUrl: string | null): CSSProperties {
  if (a.fundo.tipo === 'LISO') return { background: a.corFundo }
  if (a.fundo.tipo === 'FOTO') {
    const escuro = `rgba(0, 0, 0, ${a.fundo.escurecer / 100})`
    const tinta = `linear-gradient(180deg, ${a.corPrincipal}66 0%, transparent 45%)`
    return {
      backgroundColor: a.corFundo,
      backgroundImage: fotoUrl ? `${tinta}, linear-gradient(${escuro}, ${escuro}), url("${fotoUrl}")` : tinta,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
    }
  }
  return { background: `linear-gradient(165deg, ${a.corPrincipal} 0%, ${a.corFundo} 78%)` }
}

function textura(a: Arte, arquivoUrl: string | null): CSSProperties | null {
  switch (a.textura.tipo) {
    case 'PONTOS':
      return { backgroundImage: 'radial-gradient(rgba(255,255,255,0.18) 1.2px, transparent 1.4px)', backgroundSize: '12px 12px' }
    case 'LISTRAS':
      return { backgroundImage: 'repeating-linear-gradient(-55deg, rgba(255,255,255,0.08) 0 10px, transparent 10px 22px)' }
    case 'ARQUIVO':
      return arquivoUrl ? { backgroundImage: `url("${arquivoUrl}")`, backgroundRepeat: 'repeat' } : null
    default:
      return null
  }
}

type Props = { arte: Arte; dados: Dados; arteUrl: string | null; fotoUrl: string | null; texturaUrl: string | null }

/** A prévia do cartaz do app enquanto a equipe mexe na aba Arte e cores (o desenho de campeonato-app). */
export function Cartaz({ arte, dados, arteUrl, fotoUrl, texturaUrl }: Props) {
  const camada = textura(arte, texturaUrl)
  const nome = dados.nome || 'Campeonato'
  const fita = arte.fita.trim()
  return (
    <div className="ctz" style={fundoDoCartaz(arte, fotoUrl)}>
      {camada && <div className="ctz-tx" style={camada} aria-hidden="true" />}
      {arte.textura.tipo === 'GRAFITE' && (
        <div className="ctz-graf" aria-hidden="true">{Array.from({ length: 5 }, () => nome).join(' ')}</div>
      )}
      {arteUrl && arte.artePosicao !== 'NENHUMA' && (
        <img className={arte.artePosicao === 'GIGANTE' ? 'ctz-arte gig' : 'ctz-arte'} src={arteUrl} alt="" />
      )}
      <div className="ctz-c">
        {fita && <span className="ctz-fita" style={{ background: arte.corFita, color: textoSobre(arte.corFita) }}>{fita}</span>}
        <span className="ctz-selo"><img src={icone} alt="" width={12} height={12} />{arte.selo}</span>
        <small style={{ color: arte.corPrincipal }}>CAMPEONATO{dados.edicao ? ` · ${dados.edicao.toUpperCase()}` : ''}</small>
        <b className="ctz-nome">{nome}</b>
        {dados.subtitulo && <span className="ctz-sub">{dados.subtitulo}</span>}
        <span className="ctz-chips">
          <i style={{ background: arte.corPrincipal, color: textoSobre(arte.corPrincipal) }}>INSCRIÇÕES ABERTAS</i>
          <i>{nomeDoEsporte(dados.esporte).toUpperCase()}</i>
          <i>{dados.maxTimes} TIMES</i>
        </span>
        <span className="ctz-onde">{dados.localNome ?? 'Local do campeonato'}</span>
      </div>
    </div>
  )
}
