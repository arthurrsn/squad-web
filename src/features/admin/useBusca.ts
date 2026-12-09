import { useEffect, useState } from 'react'
import { buscaValida } from './busca.ts'
import { erroDaTela } from './erros.ts'

const ESPERA_MS = 300

type Estado<T> = { termo: string; resultado?: T; erro?: string }

/**
 * A busca enquanto digita: espera a pessoa parar 300 ms, cancela a anterior e só vai ao servidor com 2 letras ou mais.
 * {@code buscar} e {@code ler} são funções fixas do módulo.
 */
export function useBusca<T>(
  termo: string,
  buscar: (q: string, sinal: AbortSignal) => Promise<unknown>,
  ler: (corpo: unknown) => T,
): { resultado?: T; erro?: string; carregando: boolean } {
  const [estado, setEstado] = useState<Estado<T>>({ termo: '' })
  const q = termo.trim()
  const valida = buscaValida(q)

  useEffect(() => {
    if (!valida) return
    const controle = new AbortController()
    const espera = setTimeout(() => {
      buscar(q, controle.signal)
        .then((corpo) => setEstado({ termo: q, resultado: ler(corpo) }))
        .catch((e: unknown) => {
          if (!controle.signal.aborted) setEstado({ termo: q, erro: erroDaTela(e) })
        })
    }, ESPERA_MS)
    return () => {
      clearTimeout(espera)
      controle.abort()
    }
  }, [q, valida, buscar, ler])

  if (!valida) return { carregando: false }
  if (estado.termo !== q) return { carregando: true }
  return { resultado: estado.resultado, erro: estado.erro, carregando: false }
}
