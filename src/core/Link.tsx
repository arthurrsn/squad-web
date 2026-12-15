import type { MouseEvent, ReactNode } from 'react'
import { navegar } from './caminho.ts'

type Props = { para: string; children: ReactNode; classe?: string; atual?: boolean; rotulo?: string }

export function Link({ para, children, classe, atual, rotulo }: Props) {
  function abrir(e: MouseEvent) {
    if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return
    e.preventDefault()
    navegar(para)
  }
  return (
    <a href={para} onClick={abrir} className={classe} aria-current={atual ? 'page' : undefined} aria-label={rotulo}>
      {children}
    </a>
  )
}
