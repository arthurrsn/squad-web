import type { CSSProperties } from 'react'
import type { FundoDoCard } from './fichaDoCampeonato.ts'
import { Icone } from './Icone'
import { textoSobre } from './posts.ts'

type Props = {
  nome: string
  sub: string
  cor: string
  corFundo: string
  fundo: FundoDoCard
  /** Nula: o troféu padrão, na cor do card. */
  arteUrl: string | null
  fotoUrl: string | null
  escurecer: number
}

/**
 * O card do título na vitrine, nas medidas do app (vitrine.dart: 118 de largura, arte de 48, raio 12, degradê radial
 * do alto), já como "NO PERFIL": é o card de quem vestiu o título.
 */
export function CardNaVitrine({ nome, sub, cor, corFundo, fundo, arteUrl, fotoUrl, escurecer }: Props) {
  const foto = fundo === 'FOTO' && fotoUrl
  const estilo = {
    '--vc': cor,
    '--vf': corFundo,
    '--vt': textoSobre(cor),
    ...(foto ? { backgroundImage: `linear-gradient(rgba(0,0,0,${escurecer / 100}), rgba(0,0,0,${escurecer / 100})), url("${fotoUrl}")` } : {}),
  } as CSSProperties
  return (
    <div className={`vcard vc-${foto ? 'foto' : fundo === 'LISO' ? 'liso' : 'degrade'}`} style={estilo}>
      <i>NO PERFIL</i>
      <span className="vcard-arte">{arteUrl ? <img src={arteUrl} alt="" /> : <Icone nome="trofeu" />}</span>
      <b>{nome.toUpperCase()}</b>
      <em>{sub}</em>
    </div>
  )
}
