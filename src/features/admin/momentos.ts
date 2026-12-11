import { cor, lista, numero, objeto, texto, url } from './ler.ts'
import { lerDegrade, type Degrade } from './posts.ts'

/** A aba No feed (w06): os cinco momentos do campeonato que viram Post da Squad. */

export type TipoDeMomento = 'ANUNCIO' | 'INSCRICOES_ABERTAS' | 'JOGO_DO_DIA' | 'CAMPEAO' | 'MELHORES_MOMENTOS'
export type SituacaoDoMomento = 'ESPERA_PUBLICAR' | 'ESPERA_A_FINAL' | 'PROXIMO' | 'NO_AR' | 'SAIU_DO_AR' | 'DESLIGADO'

export type Foto = { chave: string; url: string | null }

export type Momento = {
  tipo: TipoDeMomento
  ligado: boolean
  arteChave: string | null
  arteUrl: string | null
  texto: string
  botaoTexto: string
  corBotao: string | null
  corDaBorda: string | null
  /** A mesma base do Post da Squad: o botão liga e desliga, e borda e botão aceitam degradê. */
  comBotao: boolean
  degradeDaBorda: Degrade | null
  degradeDoBotao: Degrade | null
  fotos: Foto[]
  situacao: SituacaoDoMomento
  publicadoEm: string | null
  vezes: number
  vistos: number
  toques: number
  proximoEm: string | null
}

export const LIMITES_DO_MOMENTO = { texto: 300, botao: 24, fotos: 10 }
/** Botão ligado sem texto sai com este. */
export const BOTAO_PADRAO = 'Ver campeonato'
export const CHAVES = ['fase', 'hora', 'jogos', 'local'] as const

export const MOMENTOS: { tipo: TipoDeMomento; titulo: string; quando: string; capa: string; corDaCapa: string }[] = [
  { tipo: 'ANUNCIO', titulo: 'Anúncio', quando: 'Quando o campeonato é publicado', capa: 'Saiu o campeonato', corDaCapa: 'var(--painel-laranja)' },
  { tipo: 'INSCRICOES_ABERTAS', titulo: 'Inscrições abertas', quando: 'Enquanto houver vaga, até fechar as inscrições', capa: 'Inscrições abertas', corDaCapa: 'var(--painel-amarelo)' },
  { tipo: 'JOGO_DO_DIA', titulo: 'Jogo do dia', quando: 'No dia de cada fase, às 9h', capa: 'Hoje tem jogo', corDaCapa: 'var(--painel-laranja)' },
  { tipo: 'CAMPEAO', titulo: 'Campeão', quando: 'Quando a final é lançada', capa: 'É campeão', corDaCapa: 'var(--green)' },
  { tipo: 'MELHORES_MOMENTOS', titulo: 'Melhores momentos', quando: 'Quando você mandar, depois da final', capa: 'Fotos da galera', corDaCapa: '#38BDF8' },
]

const TIPOS = MOMENTOS.map((m) => m.tipo)
const SITUACOES: SituacaoDoMomento[] = ['ESPERA_PUBLICAR', 'ESPERA_A_FINAL', 'PROXIMO', 'NO_AR', 'SAIU_DO_AR', 'DESLIGADO']
const inteiro = (v: unknown) => Math.max(0, Math.trunc(numero(v) ?? 0))

function momentoVazio(tipo: TipoDeMomento): Momento {
  return {
    tipo, ligado: false, arteChave: null, arteUrl: null, texto: '', botaoTexto: '', corBotao: null, corDaBorda: null,
    comBotao: false, degradeDaBorda: null, degradeDoBotao: null,
    fotos: [], situacao: 'DESLIGADO', publicadoEm: null, vezes: 0, vistos: 0, toques: 0, proximoEm: null,
  }
}

/** Sempre os cinco, na ordem do painel; o que faltar na resposta vem desligado. */
export function lerMomentos(v: unknown): Momento[] {
  const lidos = new Map<TipoDeMomento, Momento>()
  for (const item of lista(v)) {
    const o = objeto(item)
    if (!o || !TIPOS.includes(o.tipo as TipoDeMomento)) continue
    const chaves = lista(o.fotoChaves)
    const urls = lista(o.fotoUrls)
    const fotos = chaves.flatMap((c, i): Foto[] => (texto(c) ? [{ chave: c as string, url: url(urls[i]) }] : []))
    lidos.set(o.tipo as TipoDeMomento, {
      tipo: o.tipo as TipoDeMomento,
      ligado: o.ligado === true,
      arteChave: texto(o.arteChave),
      arteUrl: url(o.arteUrl),
      texto: texto(o.texto) ?? '',
      botaoTexto: texto(o.botaoTexto) ?? '',
      corBotao: cor(o.corBotao)?.toUpperCase() ?? null,
      corDaBorda: cor(o.corDaBorda)?.toUpperCase() ?? null,
      // Sem texto de botão, o momento sai sem botão (regra do servidor).
      comBotao: texto(o.botaoTexto) !== null,
      degradeDaBorda: lerDegrade(o.degradeDaBorda),
      degradeDoBotao: lerDegrade(o.degradeDoBotao),
      fotos,
      situacao: SITUACOES.includes(o.situacao as SituacaoDoMomento) ? (o.situacao as SituacaoDoMomento) : 'DESLIGADO',
      publicadoEm: texto(o.publicadoEm),
      vezes: inteiro(o.vezes),
      vistos: inteiro(o.vistos),
      toques: inteiro(o.toques),
      proximoEm: texto(o.proximoEm),
    })
  }
  return TIPOS.map((t) => lidos.get(t) ?? momentoVazio(t))
}

export function corpoDoFeed(momentos: Momento[]) {
  return {
    momentos: momentos.map((m) => ({
      tipo: m.tipo,
      ligado: m.ligado,
      arteChave: m.arteChave,
      texto: m.texto.trim(),
      botaoTexto: m.comBotao ? m.botaoTexto.trim() || BOTAO_PADRAO : null,
      corBotao: m.comBotao ? m.corBotao : null,
      degradeDoBotao: m.comBotao ? m.degradeDoBotao : null,
      corDaBorda: m.corDaBorda,
      degradeDaBorda: m.degradeDaBorda,
      fotoChaves: m.tipo === 'MELHORES_MOMENTOS' ? m.fotos.map((f) => f.chave) : [],
    })),
  }
}

const FUSO = 'America/Sao_Paulo'
const fmtDia = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, day: 'numeric', month: 'short' })
const fmtHora = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, hour: 'numeric', hourCycle: 'h23' })
const dia = (iso: string) => fmtDia.format(new Date(iso)).replace('.', '').replace(' de ', ' ').toUpperCase()

function quandoProximo(iso: string | null, agora: Date): string {
  if (!iso || Number.isNaN(new Date(iso).getTime())) return 'PRÓXIMO'
  const d = new Date(iso)
  const hoje = fmtDia.format(agora) === fmtDia.format(d)
  return `PRÓXIMO: ${hoje ? 'HOJE' : dia(iso)}, ${Number(fmtHora.format(d))}H`
}

/** A etiqueta da situação: "SAIU EM 1 OUT", "PRÓXIMO: HOJE, 9H", "ESPERA A FINAL"... */
export function etiquetaDoMomento(m: Momento, agora: Date): { texto: string; classe: string } {
  switch (m.situacao) {
    case 'ESPERA_PUBLICAR':
      return { texto: 'ESPERA PUBLICAR', classe: '' }
    case 'ESPERA_A_FINAL':
      return { texto: 'ESPERA A FINAL', classe: '' }
    case 'PROXIMO':
      return { texto: quandoProximo(m.proximoEm, agora), classe: 'vd' }
    case 'NO_AR':
      return { texto: m.publicadoEm ? `NO AR DESDE ${dia(m.publicadoEm)}` : 'NO AR', classe: 'vd' }
    case 'SAIU_DO_AR':
      return { texto: m.publicadoEm ? `SAIU EM ${dia(m.publicadoEm)}` : 'SAIU DO AR', classe: '' }
    case 'DESLIGADO':
      return { texto: 'DESLIGADO', classe: '' }
  }
}

const milhar = new Intl.NumberFormat('pt-BR')

/** "2 vezes · 3.020 viram · 412 tocaram"; nada antes de sair. */
export function numerosDoMomento(m: Momento): string {
  if (m.vezes === 0 && m.vistos === 0) return ''
  const partes = [`${milhar.format(m.vistos)} viram`, `${milhar.format(m.toques)} tocaram`]
  if (m.vezes > 1) partes.unshift(`${m.vezes} vezes`)
  return partes.join(' · ')
}

/** As chaves que o texto usa e o servidor não conhece (400 CHAVE_DESCONHECIDA). */
export function chavesDesconhecidas(t: string): string[] {
  return [...t.matchAll(/\{([^{}]*)\}/g)].map((m) => m[1]).filter((c) => !(CHAVES as readonly string[]).includes(c))
}

/** O erro de cada momento antes de mandar; nulo quando está certo. */
export function erroDoMomento(m: Momento): string | null {
  const letras = (s: string) => [...s.trim()].length
  if (m.ligado && letras(m.texto) === 0) return 'Escreva o texto do momento para ligar.'
  if (letras(m.texto) > LIMITES_DO_MOMENTO.texto) return `O texto tem até ${LIMITES_DO_MOMENTO.texto} letras.`
  const desconhecidas = chavesDesconhecidas(m.texto)
  if (desconhecidas.length > 0) return `A chave {${desconhecidas[0]}} não existe. Use {fase}, {hora}, {jogos} ou {local}.`
  if (letras(m.botaoTexto) > LIMITES_DO_MOMENTO.botao) return `O texto do botão tem até ${LIMITES_DO_MOMENTO.botao} letras.`
  if (m.fotos.length > LIMITES_DO_MOMENTO.fotos) return `São até ${LIMITES_DO_MOMENTO.fotos} fotos.`
  return null
}

/** O texto como sai num dia de exemplo, para a prévia: as chaves viram valores de mentira, marcados como exemplo. */
export function textoDeExemplo(t: string, local: string): string {
  const exemplo: Record<string, string> = { fase: 'quartas', hora: '16h', jogos: '4 jogos', local: local || 'Arena Norte' }
  return t.replace(/\{(fase|hora|jogos|local)\}/g, (_, c: string) => exemplo[c])
}

/** Põe a chave onde o cursor está; sem cursor, no fim. */
export function inserirChave(t: string, chave: string, inicio: number | null, fim: number | null): { texto: string; cursor: number } {
  const marca = `{${chave}}`
  const a = inicio ?? t.length
  const b = fim ?? a
  return { texto: t.slice(0, a) + marca + t.slice(b), cursor: a + marca.length }
}

/** Arrastar a foto {@code de} para a posição {@code para}. */
export function moverFoto<T>(fotos: T[], de: number, para: number): T[] {
  if (de === para || de < 0 || para < 0 || de >= fotos.length || para >= fotos.length) return fotos
  const nova = [...fotos]
  const [foto] = nova.splice(de, 1)
  nova.splice(para, 0, foto)
  return nova
}
