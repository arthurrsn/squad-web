import { useState } from 'react'
import { mensagemDoErro, perdeuOPainel } from './erros.ts'

/** Uma ação com efeito: trava o botão enquanto roda, mostra o erro do servidor e avisa quem abriu a janela. */
export function useAcao(aoFeito: () => void) {
  const [ocupado, setOcupado] = useState(false)
  const [erro, setErro] = useState<string>()
  async function rodar(acao: () => Promise<unknown>) {
    setOcupado(true)
    setErro(undefined)
    try {
      await acao()
      aoFeito()
    } catch (e: unknown) {
      perdeuOPainel(e)
      setErro(mensagemDoErro(e))
    } finally {
      setOcupado(false)
    }
  }
  return { ocupado, erro, setErro, rodar }
}
