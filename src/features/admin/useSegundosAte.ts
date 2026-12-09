import { useEffect, useState } from 'react'
import { segundosAte } from './tempo.ts'

/** Quantos segundos faltam até {@code ate}, contando a cada segundo (o "Mandar de novo em 0:42"). */
export function useSegundosAte(ate: string | null): number {
  const [agora, setAgora] = useState(() => new Date())
  const restam = segundosAte(ate, agora)
  const contando = restam > 0

  useEffect(() => {
    const andar = () => setAgora(new Date())
    // Um prazo novo conta a partir de agora, não da última vez que o relógio andou.
    const jaJa = setTimeout(andar, 0)
    const relogio = contando ? setInterval(andar, 1000) : undefined
    return () => {
      clearTimeout(jaJa)
      clearInterval(relogio)
    }
  }, [ate, contando])

  return restam
}
