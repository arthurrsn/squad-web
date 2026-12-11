import { useRef } from 'react'
import { ajusteValido, type Ajuste } from './arteDoCartaz.ts'

type Props = {
  /** "a arte", "a textura": entra no rótulo para o leitor de tela. */
  nome: string
  ajuste: Ajuste
  /** A camada anda em % da largura nos dois eixos (a que cobre a página inteira, sem altura fixa). */
  emLargura?: boolean
  aoAjustar: (a: Ajuste) => void
}

/**
 * A película por cima da prévia que move uma camada: arrastar muda dx e dy em % da caixa, e as setas, com ela
 * focada, de 1 em 1%. Usada no cartaz do campeonato e no perfil do kit.
 */
export function ArrastarCamada({ nome, ajuste, emLargura, aoAjustar }: Props) {
  const inicio = useRef<{ x: number; y: number; ajuste: Ajuste; largura: number; altura: number } | null>(null)
  return (
    <div
      className="ctz-mexer"
      role="application"
      tabIndex={0}
      aria-label={`Arraste para mover ${nome}. Setas movem de 1 em 1%.`}
      onPointerDown={(e) => {
        const caixa = e.currentTarget.getBoundingClientRect()
        inicio.current = { x: e.clientX, y: e.clientY, ajuste, largura: caixa.width, altura: caixa.height }
        try {
          e.currentTarget.setPointerCapture(e.pointerId)
        } catch {
          // Sem captura o arrasto segue funcionando enquanto o ponteiro estiver em cima da prévia.
        }
      }}
      onPointerMove={(e) => {
        const i = inicio.current
        if (!i) return
        const dx = ((e.clientX - i.x) / i.largura) * 100
        const dy = ((e.clientY - i.y) / (emLargura ? i.largura : i.altura)) * 100
        aoAjustar(ajusteValido({ ...i.ajuste, dx: i.ajuste.dx + dx, dy: i.ajuste.dy + dy }, i.ajuste))
      }}
      onPointerUp={() => (inicio.current = null)}
      onPointerCancel={() => (inicio.current = null)}
      onKeyDown={(e) => {
        const passo: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
        const p = passo[e.key]
        if (!p) return
        e.preventDefault()
        aoAjustar(ajusteValido({ ...ajuste, dx: ajuste.dx + p[0], dy: ajuste.dy + p[1] }, ajuste))
      }}
    />
  )
}
