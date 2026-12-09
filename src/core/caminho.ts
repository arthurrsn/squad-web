import { useSyncExternalStore } from 'react'

function assinar(aviso: () => void) {
  addEventListener('popstate', aviso)
  return () => removeEventListener('popstate', aviso)
}

function endereco() {
  return location.pathname + location.search
}

export function useCaminho(): string {
  return useSyncExternalStore(assinar, endereco)
}

let guarda: ((para: string) => boolean) | null = null

/**
 * Uma tela com alteração não salva segura a saída: a guarda recebe o destino e devolve se pode ir agora (senão, ela
 * mesma pergunta e chama navegar de novo com {@code forcar}). Devolve a função que solta a guarda.
 */
export function segurarSaida(g: (para: string) => boolean): () => void {
  guarda = g
  return () => {
    if (guarda === g) guarda = null
  }
}

export function navegar(para: string, substituir = false, forcar = false) {
  if (!forcar && guarda && !guarda(para)) return
  if (substituir) history.replaceState(null, '', para)
  else {
    history.pushState(null, '', para)
    scrollTo(0, 0)
  }
  dispatchEvent(new PopStateEvent('popstate'))
}
