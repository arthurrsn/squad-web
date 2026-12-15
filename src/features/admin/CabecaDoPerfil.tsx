import type { CSSProperties, ReactNode } from 'react'
import type { Ajuste } from './arteDoCartaz.ts'
import { EXEMPLO } from './regrasDosKits.ts'

type Props = {
  capaUrl: string | null
  capaAnimada?: boolean
  /** Posição (dx em % da largura e dy em % da altura da capa), tamanho e visibilidade da capa, como o app desenha. */
  ajusteDaCapa?: Ajuste
  /** Sem imagem: a capa padrão em degradê (o app só a desenha quando o kit tem paleta). */
  capaPadrao?: boolean
  molduraUrl?: string | null
  seloUrl?: string | null
  principal?: string | null
  classe?: string
  children?: ReactNode
  /** O que fica por cima e é para mexer (o arrastar da capa): fora da parte escondida do leitor de tela. */
  sobre?: ReactNode
}

/**
 * O topo do perfil do app vestindo o kit, nas posições que o app desenha (medidas no Flutter, as mesmas do modelo da
 * capa): a barra por cima da capa, a foto à esquerda e o nome embaixo dela, com a capa sumindo no fundo da página.
 */
export function CabecaDoPerfil({ capaUrl, capaAnimada, ajusteDaCapa, capaPadrao = true, molduraUrl, seloUrl, principal, classe, children, sobre }: Props) {
  const estilo = principal ? ({ '--k-principal': principal } as CSSProperties) : undefined
  const lugar: CSSProperties | undefined = ajusteDaCapa && {
    translate: `${ajusteDaCapa.dx}% ${ajusteDaCapa.dy}%`,
    scale: `${ajusteDaCapa.escala / 100}`,
    opacity: ajusteDaCapa.opacidade / 100,
  }
  return (
    <div className={`kcab ${classe ?? ''}`} style={estilo}>
      <div className="kcab-oculto" aria-hidden="true">
      <div className="kcab-some">
        {capaUrl && !capaAnimada ? <img className="kcab-capa" style={lugar} src={capaUrl} alt="" /> : capaPadrao && <div className="kcab-capa padrao" style={lugar} />}
      </div>
      {capaAnimada && <span className="kcab-anim">CAPA ANIMADA</span>}
      <div className="kcab-barra">
        <i className="kcab-volta" />
        <span className="kcab-ics"><i /></span>
      </div>
      <div className="kcab-foto">
        <span className="kcab-av">{EXEMPLO.iniciais}</span>
        {molduraUrl && <img className="kcab-mold" src={molduraUrl} alt="" />}
        {seloUrl && <img className="kcab-selo" src={seloUrl} alt="" />}
      </div>
      {children}
      </div>
      {sobre}
    </div>
  )
}
