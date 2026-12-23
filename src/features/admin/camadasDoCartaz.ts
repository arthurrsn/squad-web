import type { CSSProperties } from 'react'
import { comForca, type Ajuste, type Arte } from './arteDoCartaz.ts'

/** O fundo do cartaz: degradê da cor principal para a de fundo, a foto escurecida e tingida, ou a cor lisa. */
export function fundoDoCartaz(a: Arte, fotoUrl: string | null): CSSProperties {
  const principal = comForca(a.corPrincipal, a.forcaDaCor)
  const corFundo = comForca(a.corFundo, a.forcaDaCor)
  if (a.fundo.tipo === 'LISO') return { background: corFundo }
  if (a.fundo.tipo === 'FOTO') {
    const escuro = `rgba(0, 0, 0, ${a.fundo.escurecer / 100})`
    const tinta = `linear-gradient(180deg, ${principal}66 0%, transparent 45%)`
    return {
      backgroundColor: corFundo,
      backgroundImage: fotoUrl ? `${tinta}, linear-gradient(${escuro}, ${escuro}), url("${fotoUrl}")` : tinta,
      backgroundSize: 'cover',
      backgroundPosition: 'center',
    }
  }
  return { background: `linear-gradient(165deg, ${principal} 0%, ${corFundo} 78%)` }
}

export function textura(a: Arte, arquivoUrl: string | null): CSSProperties | null {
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

/**
 * Onde a camada anda e cresce. dx/dy em % do cartaz (unidades de contêiner), escala a partir do centro. Na textura,
 * o deslocamento vai no background-position (o padrão se repete, então nunca abre buraco), dx e dy em % da largura
 * (o cartaz é mais largo que alto no eixo útil, então a mesma unidade serve aos dois), e a camada é 4x maior que a área
 * para continuar cobrindo tudo mesmo na escala mínima (25%).
 */
export const lugar = (a: Ajuste): CSSProperties => ({ translate: `${a.dx}cqw ${a.dy}cqh`, scale: `${a.escala / 100}`, opacity: a.opacidade / 100 })
export const lugarDaTextura = (a: Ajuste): CSSProperties => ({ backgroundPosition: `${a.dx}cqw ${a.dy}cqw`, scale: `${a.escala / 100}`, opacity: a.opacidade / 100 })
