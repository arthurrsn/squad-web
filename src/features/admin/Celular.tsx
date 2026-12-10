import type { ReactNode } from 'react'

type Props = { rotulo: string; legenda: string; imagem?: string; alt?: string; children?: ReactNode }

/**
 * O celular ao lado do formulário. Em Prêmio é a tela aprovada do desenho; em Dados, Arte e No feed, o que a equipe
 * está montando.
 */
export function Celular({ rotulo, legenda, imagem, alt, children }: Props) {
  return (
    <aside className="cp-cel" aria-label={rotulo}>
      <small className="pv-k">{rotulo.toUpperCase()}</small>
      <div className="cp-cel-m">{imagem ? <img src={imagem} alt={alt ?? ''} width={390} height={844} /> : children}</div>
      <p className="aj">{legenda}</p>
    </aside>
  )
}
