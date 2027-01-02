import { corDaLiga, esporteEmTexto } from './liga.ts'

export function EsporteDaLiga({ esporte }: { esporte: string }) {
  return <span style={{ color: corDaLiga(esporte) }}>{esporteEmTexto(esporte)}</span>
}
