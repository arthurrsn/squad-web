import type { CSSProperties, ReactNode } from 'react'
import { EXEMPLO, type Pronta } from './regrasDosKits.ts'

type Props = {
  capaUrl: string | null
  capaAnimada?: boolean
  molduraUrl?: string | null
  seloUrl?: string | null
  textura?: Pronta | null
  principal?: string | null
  classe?: string
  children?: ReactNode
}

/** O topo do perfil do app vestindo o kit: capa, textura, barra, foto com moldura e selo e os números. */
export function CabecaDoPerfil({ capaUrl, capaAnimada, molduraUrl, seloUrl, textura, principal, classe, children }: Props) {
  const estilo = principal ? ({ '--k-principal': principal } as CSSProperties) : undefined
  const tex = textura ? ('chave' in textura ? { classe: `tx-${textura.chave.toLowerCase()}`, url: null } : { classe: 'tx-arq', url: textura.arquivo.url }) : null
  return (
    <div className={`kcab ${classe ?? ''}`} style={estilo} aria-hidden="true">
      {capaUrl && !capaAnimada ? <img className="kcab-capa" src={capaUrl} alt="" /> : <div className="kcab-capa padrao" />}
      {capaAnimada && <span className="kcab-anim">CAPA ANIMADA</span>}
      {tex && <div className={`kcab-tex ${tex.classe}`} style={tex.url ? { backgroundImage: `url("${tex.url}")` } : undefined} />}
      <div className="kcab-barra">
        <b>{EXEMPLO.arroba}</b>
        <span className="kcab-ics"><i /><i /></span>
      </div>
      <div className="kcab-foto">
        <span className="kcab-av">{EXEMPLO.iniciais}</span>
        {molduraUrl && <img className="kcab-mold" src={molduraUrl} alt="" />}
        {seloUrl && <img className="kcab-selo" src={seloUrl} alt="" />}
      </div>
      <div className="kcab-num">
        <span><b>48</b>jogos</span>
        <span><b>23</b>na galera</span>
        <span><b>12</b>posts</span>
      </div>
      {children}
    </div>
  )
}
