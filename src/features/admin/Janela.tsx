import { useEffect, useId, useRef, type ReactNode } from 'react'

type Props = { titulo: string; aoFechar: () => void; ocupado?: boolean; lado?: boolean; children: ReactNode }

/**
 * Janela de confirmação: o <dialog> do navegador prende o foco e fecha no Esc. No celular abre de baixo para cima.
 * Com {@code lado}, abre como painel na lateral direita (lançar resultado).
 */
export function Janela({ titulo, aoFechar, ocupado, lado, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()

  useEffect(() => {
    const janela = ref.current
    if (janela && !janela.open) janela.showModal()
    return () => janela?.close()
  }, [])

  return (
    <dialog
      ref={ref}
      className={lado ? 'jan lado' : 'jan'}
      aria-labelledby={id}
      onCancel={(e) => {
        e.preventDefault()
        if (!ocupado) aoFechar()
      }}
    >
      <h3 id={id}>{titulo}</h3>
      {children}
    </dialog>
  )
}
