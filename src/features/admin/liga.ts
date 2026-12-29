import { lista, numero, objeto, texto } from './ler.ts'
import { ESPORTES as catalogo, type Esporte } from './campeonatos.ts'

export type { Esporte }

export const ESPORTES = catalogo.map(({ esporte, rotulo, cor }) => ({ valor: esporte, rotulo, cor }))

export const esportesDaTemporada = new Intl.ListFormat('pt-BR').format(
  ESPORTES.map(({ rotulo }) => rotulo.toLowerCase()),
)

export const corDaLiga = (e: string) => ESPORTES.find((x) => x.valor === e)?.cor

/** "vôlei": como aparece no meio de uma frase. */
export const esporteEmTexto = (e: string): string => (ESPORTES.find((x) => x.valor === e)?.rotulo ?? e).toLowerCase()

export type Faixa = { elo: number; nome: string; minimo: number; maximo: number | null }
export type Idolo = { percentual: number; minimo: number; ranqueadas: number }

/** Os números que a equipe edita, por caminho do corpo ("pesos.desafio"); prazos em minutos, como no servidor. */
export type Plano = Record<string, number>

export type Config = {
  plano: Plano
  idolo: Idolo
  faixas: Faixa[]
  atualizadaEm: string | null
  atualizadaPor: string | null
}

type Campo = { rotulo: string; tipo: 'int' | 'peso' | 'horas' }

/** Cada campo editável, na ordem do painel. */
export const CAMPOS: Record<string, Campo> = {
  'pesos.desafio': { rotulo: 'peso do desafio', tipo: 'peso' },
  'pesos.galera': { rotulo: 'peso do campeonato da galera', tipo: 'peso' },
  'pesos.oficial': { rotulo: 'peso do campeonato oficial', tipo: 'peso' },
  'k.colocacao': { rotulo: 'K na colocação', tipo: 'int' },
  'k.ate20': { rotulo: 'K até a 20ª ranqueada', tipo: 'int' },
  'k.depois': { rotulo: 'K depois', tipo: 'int' },
  'bonus.campeao': { rotulo: 'bônus de campeão', tipo: 'int' },
  'bonus.vice': { rotulo: 'bônus de vice', tipo: 'int' },
  'bonus.semi': { rotulo: 'bônus de semifinal', tipo: 'int' },
  'prazos.umDiaMin': { rotulo: 'prazo do campeonato de 1 dia', tipo: 'horas' },
  'prazos.maisDiasMin': { rotulo: 'prazo do campeonato de mais de 1 dia', tipo: 'horas' },
  'prazos.desafioMin': { rotulo: 'prazo para fechar o placar do desafio', tipo: 'horas' },
  'prazos.respostaContestacaoMin': { rotulo: 'prazo do outro lado responder', tipo: 'horas' },
  'fairPlay.regua': { rotulo: 'régua do fair play', tipo: 'int' },
  'fairPlay.janela': { rotulo: 'janela do fair play', tipo: 'int' },
  'fairPlay.minimoParaValer': { rotulo: 'mínimo de ranqueadas para o fair play valer', tipo: 'int' },
  'fairPlay.janelaDaEscadaDias': { rotulo: 'janela da escada', tipo: 'int' },
  'fairPlay.escadaDias.0': { rotulo: 'castigo da 1ª vez', tipo: 'int' },
  'fairPlay.escadaDias.1': { rotulo: 'castigo da 2ª vez', tipo: 'int' },
  'fairPlay.escadaDias.2': { rotulo: 'castigo da 3ª vez', tipo: 'int' },
  'fairPlay.observacao.jogos': { rotulo: 'jogos da observação', tipo: 'int' },
  'fairPlay.observacao.desacordos': { rotulo: 'desacordos da observação', tipo: 'int' },
  'inatividade.dias': { rotulo: 'dias sem ranqueada', tipo: 'int' },
  'inatividade.pontosPorSemana': { rotulo: 'pontos perdidos por semana', tipo: 'int' },
  'inatividade.piso': { rotulo: 'piso da inatividade', tipo: 'int' },
}

const CHAVES = Object.keys(CAMPOS)

/** Campos que o histórico mostra mas o painel não edita (vêm do lançamento ou de outra tela). */
const ROTULOS_EXTRAS: Record<string, string> = {
  'fairPlay.escadaDias': 'castigos da escada',
  'idolo.percentual': 'percentual do Ídolo',
  'idolo.minimo': 'mínimo de pontos do Ídolo',
  'idolo.ranqueadas': 'ranqueadas para o Ídolo',
}

export const rotuloDoCampo = (chave: string): string => CAMPOS[chave]?.rotulo ?? ROTULOS_EXTRAS[chave] ?? chave

function caminho(o: Record<string, unknown>, chave: string): number | null {
  const partes = chave.split('.')
  let atual: unknown = o
  for (const parte of partes) {
    if (Array.isArray(atual)) atual = atual[Number(parte)]
    else atual = objeto(atual)?.[parte]
  }
  return numero(atual)
}

function lerFaixa(v: unknown): Faixa | null {
  const o = objeto(v)
  const elo = numero(o?.elo)
  const minimo = numero(o?.minimo)
  if (!o || elo === null || minimo === null) return null
  return { elo, nome: texto(o.nome) ?? `Elo ${elo}`, minimo, maximo: numero(o.maximo) }
}

/** Lê a resposta do GET; devolve null se faltar algum número (a tela mostra erro em vez de editar às cegas). */
export function lerConfig(corpo: unknown): Config | null {
  const o = objeto(corpo)
  if (!o) return null
  const plano: Plano = {}
  for (const chave of CHAVES) {
    const valor = caminho(o, chave)
    if (valor === null) return null
    plano[chave] = valor
  }
  const i = objeto(o.idolo)
  const percentual = numero(i?.percentual)
  const minimo = numero(i?.minimo)
  const ranqueadas = numero(i?.ranqueadas)
  if (percentual === null || minimo === null || ranqueadas === null) return null
  const faixas = lista(o.faixas).flatMap((f) => lerFaixa(f) ?? [])
  return {
    plano,
    idolo: { percentual, minimo, ranqueadas },
    faixas,
    atualizadaEm: texto(o.atualizadaEm),
    atualizadaPor: texto(objeto(o.atualizadaPor)?.nome),
  }
}

/** O corpo do PUT (sem `faixas`); o Ídolo segue como veio: não se edita nesta tela. */
export function corpoDoPut(plano: Plano, idolo: Idolo) {
  const p = (chave: string) => plano[chave]
  return {
    k: { colocacao: p('k.colocacao'), ate20: p('k.ate20'), depois: p('k.depois') },
    pesos: { desafio: p('pesos.desafio'), galera: p('pesos.galera'), oficial: p('pesos.oficial') },
    bonus: { campeao: p('bonus.campeao'), vice: p('bonus.vice'), semi: p('bonus.semi') },
    idolo,
    prazos: {
      umDiaMin: p('prazos.umDiaMin'),
      maisDiasMin: p('prazos.maisDiasMin'),
      desafioMin: p('prazos.desafioMin'),
      respostaContestacaoMin: p('prazos.respostaContestacaoMin'),
    },
    fairPlay: {
      regua: p('fairPlay.regua'),
      janela: p('fairPlay.janela'),
      minimoParaValer: p('fairPlay.minimoParaValer'),
      escadaDias: [p('fairPlay.escadaDias.0'), p('fairPlay.escadaDias.1'), p('fairPlay.escadaDias.2')],
      janelaDaEscadaDias: p('fairPlay.janelaDaEscadaDias'),
      observacao: { jogos: p('fairPlay.observacao.jogos'), desacordos: p('fairPlay.observacao.desacordos') },
    },
    inatividade: {
      dias: p('inatividade.dias'),
      pontosPorSemana: p('inatividade.pontosPorSemana'),
      piso: p('inatividade.piso'),
    },
  }
}

const decimal = (n: number) => String(n).replace('.', ',')

/** O que aparece no campo: prazos em horas, decimais com vírgula. */
export function paraTexto(chave: string, valor: number): string {
  return CAMPOS[chave]?.tipo === 'horas' ? decimal(valor / 60) : decimal(valor)
}

/** O que a pessoa digitou, como o número que vai ao servidor; null se não for número válido para o campo. */
export function doTexto(chave: string, digitado: string): number | null {
  const limpo = digitado.trim().replace(',', '.')
  if (!/^\d+(\.\d+)?$/.test(limpo)) return null
  const n = Number(limpo)
  const tipo = CAMPOS[chave]?.tipo
  if (tipo === 'horas') return Math.round(n * 60)
  if (tipo === 'int') return Number.isInteger(n) ? n : null
  return n
}

export type Digitado = Record<string, string>

export const textosDaConfig = (c: Config): Digitado =>
  Object.fromEntries(CHAVES.map((chave) => [chave, paraTexto(chave, c.plano[chave])]))

/** Erro de formato por campo, antes de falar com o servidor (a regra de verdade, com limites, é do servidor). */
export function errosDeFormato(digitado: Digitado): Record<string, string> {
  const erros: Record<string, string> = {}
  for (const chave of CHAVES) {
    if (doTexto(chave, digitado[chave] ?? '') === null) {
      erros[chave] = CAMPOS[chave].tipo === 'int' ? 'Use um número inteiro.' : 'Use um número.'
    }
  }
  return erros
}

/** O plano que vai ao servidor; null se algum campo não for número. */
export function planoDoTexto(digitado: Digitado): Plano | null {
  const plano: Plano = {}
  for (const chave of CHAVES) {
    const n = doTexto(chave, digitado[chave] ?? '')
    if (n === null) return null
    plano[chave] = n
  }
  return plano
}

/** Um valor com a unidade, como a equipe lê ("24 h", "1,5×", "80%"). */
export function formatar(chave: string, valor: number): string {
  const campo = CAMPOS[chave]
  if (campo?.tipo === 'peso') return `${decimal(valor)}×`
  if (campo?.tipo === 'horas') return valor < 60 ? `${valor} min` : `${decimal(Math.round((valor / 60) * 100) / 100)} h`
  if (chave === 'fairPlay.regua') return `${valor}%`
  if (chave.startsWith('bonus.')) return `+${valor}`
  if (chave === 'inatividade.pontosPorSemana') return `−${valor}`
  if (chave === 'inatividade.piso') return `${valor} pontos`
  if (chave.includes('Dias') || chave === 'inatividade.dias') return `${valor} dias`
  return String(valor)
}

export type Mudanca = { chave: string; rotulo: string; antes: string; depois: string }

/** O que mudou em relação ao que está salvo, na ordem do painel. */
export function mudancas(config: Config, digitado: Digitado): Mudanca[] {
  return CHAVES.flatMap((chave) => {
    const novo = doTexto(chave, digitado[chave] ?? '')
    if (novo === null || novo === config.plano[chave]) return []
    return [{ chave, rotulo: CAMPOS[chave].rotulo, antes: formatar(chave, config.plano[chave]), depois: formatar(chave, novo) }]
  })
}

/** Campos com texto diferente do salvo, mesmo que ainda não sejam número (para o aviso "por salvar"). */
export function porSalvar(config: Config, digitado: Digitado): number {
  const base = textosDaConfig(config)
  return CHAVES.filter((chave) => (digitado[chave] ?? '').trim() !== base[chave]).length
}

export const primeiraMaiuscula = (s: string) => s.charAt(0).toUpperCase() + s.slice(1)

/** O elo em que um número de pontos cai, pelas faixas do servidor. */
export function eloDosPontos(faixas: Faixa[], pontos: number): Faixa | null {
  return faixas.find((f) => pontos >= f.minimo && (f.maximo === null || pontos <= f.maximo)) ?? null
}

export function faixaEmTexto(f: Faixa): string {
  if (f.maximo === null) return `${f.minimo} ou mais`
  return f.minimo <= 0 ? `até ${f.maximo}` : `${f.minimo} a ${f.maximo}`
}

export type Registro = { campo: string; antes: string; depois: string; por: string | null; em: string | null }

export function lerHistorico(corpo: unknown): { itens: Registro[]; proximo: string | null } {
  const o = objeto(corpo)
  const itens = lista(o?.itens).flatMap((i): Registro[] => {
    const r = objeto(i)
    const campo = texto(r?.campo)
    if (!r || !campo) return []
    return [{
      campo,
      antes: String(r.antes ?? ''),
      depois: String(r.depois ?? ''),
      por: texto(objeto(r.por)?.nome),
      em: texto(r.em),
    }]
  })
  return { itens, proximo: texto(o?.proximo) }
}

/** "7, 30, 90" ou "1.5" como a equipe lê; o que não for número volta como veio. */
export function valorDoRegistro(campo: string, bruto: string): string {
  if (campo === 'fairPlay.escadaDias') return `${bruto.replace(/[[\]]/g, '').replace(/\s*,\s*/g, ', ')} dias`
  const n = Number(bruto)
  if (bruto.trim() === '' || !Number.isFinite(n)) return bruto
  return CAMPOS[campo] ? formatar(campo, n) : bruto
}

const FUSO = 'America/Sao_Paulo'

/** "16 DEZ", no dia de Brasília. */
export function diaDoRegistro(iso: string | null): string {
  const t = iso ? new Date(iso) : null
  if (!t || Number.isNaN(t.getTime())) return ''
  const partes = new Intl.DateTimeFormat('pt-BR', { day: '2-digit', month: 'short', timeZone: FUSO }).formatToParts(t)
  const dia = partes.find((p) => p.type === 'day')?.value ?? ''
  const mes = (partes.find((p) => p.type === 'month')?.value ?? '').replace('.', '')
  return `${dia} ${mes}`.toUpperCase()
}
