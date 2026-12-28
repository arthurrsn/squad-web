import type { Dados, FormDeDados } from './fichaDoCampeonato.ts'
import { lista, numero, objeto, texto } from './ler.ts'
import { diaEHoraDoCartaz, diaEMes } from './tempo.ts'

/** Um dia só, vários dias ou jogo a jogo: as mesmas três opções do app, com os mesmos textos. */

export type Marcacao = 'UM_DIA' | 'VARIOS_DIAS' | 'JOGO_A_JOGO'
/** {@code inicio}: ISO na ficha, "2027-01-09T14:00" (horário de Brasília) no formulário. */
export type Dia = { inicio: string; localNome: string; endereco: string; latitude: number | null; longitude: number | null }
export type LugarDoDia = Omit<Dia, 'inicio'>

export const MARCACOES: { marcacao: Marcacao; rotulo: string }[] = [
  { marcacao: 'UM_DIA', rotulo: 'Um dia só' },
  { marcacao: 'VARIOS_DIAS', rotulo: 'Vários dias' },
  { marcacao: 'JOGO_A_JOGO', rotulo: 'Jogo a jogo' },
]
export const DIAS = { min: 2, max: 30, duracao: 180 }
export const SEM_LUGAR: LugarDoDia = { localNome: '', endereco: '', latitude: null, longitude: null }
const HORA_PADRAO = '09:00'
const DIA_MS = 86_400_000

export const lerMarcacao = (v: unknown): Marcacao => MARCACOES.find((m) => m.marcacao === v)?.marcacao ?? 'UM_DIA'

export const lerDias = (v: unknown): Dia[] =>
  lista(v).flatMap((x): Dia[] => {
    const o = objeto(x)
    const inicio = texto(o?.inicio)
    if (!o || !inicio) return []
    return [{ inicio, localNome: texto(o.localNome) ?? '', endereco: texto(o.endereco) ?? '', latitude: numero(o.latitude), longitude: numero(o.longitude) }]
  })

// ---------- formulário ----------

const utc = (campo: string) => Date.parse(`${campo.slice(0, 10)}T00:00:00Z`)

/** O mesmo horário {@code n} dias depois. */
export const somarDias = (campo: string, n: number) =>
  `${new Date(utc(campo) + n * DIA_MS).toISOString().slice(0, 10)}T${campo.slice(11, 16) || HORA_PADRAO}`

/** O dia que não ficou depois do anterior vai para uma semana mais tarde. */
export function arrumarDias(dias: Dia[]): Dia[] {
  return dias.reduce<Dia[]>((prontos, d) => {
    const antes = prontos[prontos.length - 1]
    const passou = antes && d.inicio.slice(0, 10) <= antes.inicio.slice(0, 10)
    return [...prontos, passou ? { ...d, inicio: `${somarDias(antes.inicio, 7).slice(0, 10)}T${d.inicio.slice(11, 16)}` } : d]
  }, [])
}

/** Mais um dia: uma semana depois do último, na mesma hora e no mesmo lugar. */
export function adicionarDia(dias: Dia[]): Dia[] {
  const ultimo = dias[dias.length - 1]
  return dias.length >= DIAS.max ? dias : [...dias, { ...ultimo, inicio: somarDias(ultimo.inicio, 7) }]
}

export const tirarDia = (dias: Dia[], i: number): Dia[] => (dias.length <= DIAS.min ? dias : dias.filter((_, k) => k !== i))

/** Trocar a data empurra os dias seguintes que ficaram para trás; o anterior não se mexe. */
export function trocarData(dias: Dia[], i: number, data: string): Dia[] {
  const novos = dias.map((d, k) => (k === i ? { ...d, inicio: `${data}T${d.inicio.slice(11, 16)}` } : d))
  return [...novos.slice(0, i), ...arrumarDias(novos.slice(i))]
}

/** O primeiro lugar escolhido vale também para os dias que ainda não têm lugar. */
export const trocarLugar = (dias: Dia[], i: number, l: Partial<LugarDoDia>): Dia[] => {
  const novo = { ...dias[i], ...l }
  return dias.map((d, k) => (k === i ? novo : d.endereco ? d : { ...novo, inicio: d.inicio }))
}

export function erroDosDias(dias: Dia[]): string | null {
  for (let i = 1; i < dias.length; i++) {
    if (dias[i].inicio.slice(0, 10) <= dias[i - 1].inicio.slice(0, 10)) return `O dia ${i + 1} tem que ser depois do dia ${i}.`
  }
  if (utc(dias[dias.length - 1].inicio) - utc(dias[0].inicio) > DIAS.duracao * DIA_MS) {
    return `O último dia tem que ser até ${DIAS.duracao} dias depois do primeiro.`
  }
  const sem = dias.findIndex((d) => !d.endereco.trim())
  return sem < 0 ? null : `Escolha o lugar do dia ${sem + 1}.`
}

type Quando = Pick<FormDeDados, 'marcacao' | 'dias' | 'cidade' | 'localNome' | 'endereco' | 'latitude' | 'longitude' | 'quadraId' | 'comecaEm' | 'terminaEm'>

/** Sem data ainda, o dia 1 nasce no primeiro sábado que está a pelo menos uma semana. */
function sabadoQueVem(agora: Date): string {
  const d = new Date(agora.getTime() + 7 * DIA_MS - 3 * 3_600_000)
  return somarDias(`${d.toISOString().slice(0, 10)}T${HORA_PADRAO}`, 6 - d.getUTCDay())
}

const comHora = (campo: string) => `${campo.slice(0, 10)}T${campo.slice(11, 16).replace('00:00', '') || HORA_PADRAO}`

/** Trocar de opção leva o que dá: o dia 1 dos vários dias é o dia e o lugar do "Um dia só". */
export function trocarMarcacao(f: Quando, para: Marcacao, agora: Date): Partial<Quando> {
  if (para === f.marcacao) return {}
  const primeiro = f.marcacao === 'VARIOS_DIAS' ? f.dias[0] : null
  const base: Partial<Quando> = primeiro
    ? { ...soOLugar(primeiro), quadraId: null, comecaEm: primeiro.inicio, terminaEm: primeiro.inicio.slice(0, 10) }
    : {}
  if (para === 'JOGO_A_JOGO') return { ...base, marcacao: para }
  const comecaEm = base.comecaEm ?? (f.comecaEm && comHora(f.comecaEm))
  if (para === 'UM_DIA') return { ...base, marcacao: para, comecaEm, terminaEm: comecaEm.slice(0, 10) }
  const um: Dia = { ...soOLugar(f), inicio: comecaEm || sabadoQueVem(agora) }
  const outros = f.dias.length > 1 ? f.dias.slice(1) : [{ ...um, inicio: somarDias(um.inicio, 7) }]
  return { marcacao: para, dias: arrumarDias([um, ...outros.map((d) => (d.endereco ? d : { ...um, inicio: d.inicio }))]) }
}

const soOLugar = (l: LugarDoDia): LugarDoDia => ({ localNome: l.localNome, endereco: l.endereco, latitude: l.latitude, longitude: l.longitude })

/** O começo, o fim e o lugar que valem na opção escolhida. */
export function oQueVale(f: Quando): { comecaEm: string; terminaEm: string; lugar: LugarDoDia; quadraId: string | null } {
  if (f.marcacao === 'VARIOS_DIAS') {
    return { comecaEm: f.dias[0].inicio, terminaEm: f.dias[f.dias.length - 1].inicio.slice(0, 10), lugar: soOLugar(f.dias[0]), quadraId: null }
  }
  if (f.marcacao === 'JOGO_A_JOGO') return { comecaEm: f.comecaEm.slice(0, 10), terminaEm: f.terminaEm, lugar: f.cidade, quadraId: null }
  return { comecaEm: f.comecaEm, terminaEm: f.terminaEm, lugar: soOLugar(f), quadraId: f.quadraId }
}

/** "Curitiba" de "Rua Pedro Gusso, 1306 - Capão Raso, Curitiba - PR", como no app. */
export function cidadeDoEndereco(endereco: string): string {
  const partes = endereco.split(' - ')
  return (partes.length < 2 ? endereco : partes[partes.length - 2].split(', ').at(-1) ?? '').trim()
}

// ---------- como aparece no app ----------

type NoApp = Pick<Dados, 'marcacao' | 'dias' | 'comecaEm' | 'localNome'>

export function quandoNoCartaz(d: NoApp): string {
  if (d.marcacao === 'VARIOS_DIAS' && d.dias.length > 0) {
    return `${diaEMes(d.dias[0].inicio)} a ${diaEMes(d.dias[d.dias.length - 1].inicio)} · ${d.dias.length} dias`
  }
  if (d.marcacao === 'JOGO_A_JOGO') return d.comecaEm ? `Começa em ${diaEMes(d.comecaEm)}` : ''
  return diaEHoraDoCartaz(d.comecaEm)
}

export function ondeNoCartaz(d: NoApp): string {
  if (d.marcacao === 'JOGO_A_JOGO') return `${d.localNome ?? 'Cidade'} · dia e lugar de cada jogo a combinar`
  const nome = d.localNome ?? 'Local do campeonato'
  const mais = d.marcacao === 'VARIOS_DIAS' ? new Set(d.dias.map((x) => x.localNome)).size - 1 : 0
  return mais < 1 ? nome : `${nome} e mais ${mais} ${mais === 1 ? 'lugar' : 'lugares'}`
}
