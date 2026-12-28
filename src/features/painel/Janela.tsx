import { useEffect, useRef, type ReactNode } from 'react'
import { Icone } from './Icone'

type Props = { titulo: string; apoio?: string; aoFechar: () => void; children: ReactNode }

/** A janela do navegador: prende o foco, fecha no Esc e devolve o foco a quem abriu. */
export function Janela({ titulo, apoio, aoFechar, children }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const janela = ref.current
    janela?.showModal()
    // O navegador põe o foco no primeiro botão (o Fechar): quem abriu para escrever já começa no campo.
    janela?.querySelector<HTMLInputElement>('input:not([type=checkbox])')?.focus()
    return () => janela?.close()
  }, [])
  return (
    <dialog
      ref={ref}
      className="jan"
      aria-labelledby="janela-titulo"
      onCancel={(e) => {
        e.preventDefault()
        aoFechar()
      }}
      onClick={(e) => {
        if (e.target === ref.current) aoFechar()
      }}
    >
      <div className="jan-corpo">
        <header>
          <div>
            <h2 id="janela-titulo">{titulo}</h2>
            {apoio && <p className="apoio">{apoio}</p>}
          </div>
          <button type="button" className="bt so-ic" onClick={aoFechar} aria-label="Fechar">
            <Icone nome="fechar" />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  )
}
