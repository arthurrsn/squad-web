import { codigoDoErro, erroDoCampo } from '../../core/api/erros.ts'
import { ApiError } from '../../core/api/http.ts'
import { ajusteValido, type Ajuste } from './arteDoCartaz.ts'
import { mensagemDoErro } from './fila.ts'
import { lerDegrade, type Degrade } from './posts.ts'
import { cor, lista, numero, objeto, texto, url, type Objeto } from './ler.ts'

/** Kits de perfil (w13–w14): a leitura das respostas de /admin/kits e /admin/fontes e as regras do editor. */

export type Situacao = 'EM_USO' | 'RASCUNHO' | 'MODELO'
export type TipoDePeca = 'CAPA' | 'MOLDURA' | 'SELO' | 'PALETA' | 'TEXTURA' | 'FONTE_NOME' | 'EFEITO' | 'FUNDO' | 'GRAFITE'

export const POR_PAGINA = 6
export const CONTRASTE_MINIMO = 4.5
// A textura pronta GRAFITE são as listras (o nome é de antes do grafite com o nome, que é uma camada à parte).
export const TEXTURAS = [['BRASA', 'Brasa'], ['AREIA', 'Areia'], ['REDE', 'Rede'], ['GRAFITE', 'Listras']] as const
export const EFEITOS = [['BRASAS', 'Brasas'], ['CONFETE', 'Confete'], ['AREIA', 'Areia']] as const
// Perfil de exemplo: a prévia mostra como o kit veste um perfil qualquer, não o de alguém de verdade.
export const EXEMPLO = { arroba: '@biarocha', nome: 'BIA ROCHA', iniciais: 'BR' }
/** As cores do padrão da Squad: a outra cor da paleta parte delas quando a equipe escolhe só uma. */
export const PALETA_DA_SQUAD = { principal: '#22C55E', destaque: '#FBBF24' }

const SITUACOES: Situacao[] = ['EM_USO', 'RASCUNHO', 'MODELO']
const PECAS: TipoDePeca[] = ['CAPA', 'MOLDURA', 'SELO', 'FUNDO', 'PALETA', 'TEXTURA', 'GRAFITE', 'FONTE_NOME', 'EFEITO']
const NOME_DA_PECA: Record<TipoDePeca, string> = {
  CAPA: 'CAPA',
  MOLDURA: 'MOLDURA',
  SELO: 'SELO',
  PALETA: 'CORES',
  TEXTURA: 'TEXTURA',
  FONTE_NOME: 'NOME',
  EFEITO: 'EFEITO',
  FUNDO: 'FUNDO',
  GRAFITE: 'GRAFITE',
}

export type ItemDoKit = {
  id: string
  nome: string
  situacao: Situacao
  miniaturaUrl: string | null
  origem: string
  usadoPor: number
  pecas: TipoDePeca[]
  pasta: string | null
}

export type PastaDeKits = { nome: string; kits: number }

export type ListaDeKits = { itens: ItemDoKit[]; total: number; porSituacao: Record<Situacao, number>; pastas: PastaDeKits[] }

/** O teto do servidor para o nome da pasta. */
export const PASTA_MAX = 40

const situacao = (v: unknown): Situacao | null => (SITUACOES.includes(v as Situacao) ? (v as Situacao) : null)

export function lerListaDeKits(corpo: unknown): ListaDeKits {
  const o = objeto(corpo)
  const contagem = objeto(o?.porSituacao)
  const itens = lista(o?.itens).flatMap((v): ItemDoKit[] => {
    const i = objeto(v)
    const id = texto(i?.id)
    const s = situacao(i?.situacao)
    if (!i || !id || !s) return []
    return [{
      id,
      nome: texto(i.nome) ?? 'Kit sem nome',
      situacao: s,
      miniaturaUrl: url(i.miniaturaUrl),
      origem: texto(i.origem) ?? 'Ainda sem prêmio',
      usadoPor: numero(i.usadoPor) ?? 0,
      pecas: PECAS.filter((p) => lista(i.pecas).includes(p)),
      pasta: texto(i.pasta),
    }]
  })
  return {
    itens,
    total: numero(o?.total) ?? itens.length,
    pastas: lista(o?.pastas).flatMap((v): PastaDeKits[] => {
      const p = objeto(v)
      const nome = texto(p?.nome)
      return nome ? [{ nome, kits: numero(p?.kits) ?? 0 }] : []
    }),
    porSituacao: {
      EM_USO: numero(contagem?.EM_USO) ?? 0,
      RASCUNHO: numero(contagem?.RASCUNHO) ?? 0,
      MODELO: numero(contagem?.MODELO) ?? 0,
    },
  }
}

/** "CAPA · MOLDURA · CORES", na ordem do editor. */
export const rotuloDasPecas = (pecas: TipoDePeca[]): string =>
  PECAS.filter((p) => pecas.includes(p)).map((p) => NOME_DA_PECA[p]).join(' · ')

export function etiquetaDoKit(s: Situacao, usadoPor = 0): { texto: string; classe: string } {
  if (s === 'EM_USO') return { texto: usadoPor > 0 ? `EM USO · ${pessoas(usadoPor).toUpperCase()}` : 'EM USO', classe: 'vd' }
  if (s === 'RASCUNHO') return { texto: 'RASCUNHO', classe: 'am' }
  return { texto: 'MODELO', classe: 'az' }
}

const pessoas = (n: number) => (n === 1 ? '1 pessoa' : `${n} pessoas`)

/** "Campeonato Fuligem · 9 pessoas"; sem ninguém vestindo, só a origem. */
export const linhaDaOrigem = (k: ItemDoKit): string => (k.usadoPor > 0 ? `${k.origem} · ${pessoas(k.usadoPor)}` : k.origem)

export function avisoDeUso(usadoPor: number): string | null {
  if (usadoPor <= 0) return null
  const quem = usadoPor === 1 ? 'em 1 perfil. Salvar muda o perfil dessa pessoa' : `em ${usadoPor} perfis. Salvar muda o perfil dessas pessoas`
  return `Este kit já está ${quem} na hora.`
}

/** As páginas do rodapé: todas até 7, senão uma janela de 5 em volta da atual. */
export function paginas(atual: number, total: number): number[] {
  const ultima = Math.max(1, Math.ceil(total / POR_PAGINA))
  const inicio = ultima <= 7 ? 1 : Math.min(Math.max(1, atual - 2), ultima - 4)
  const fim = ultima <= 7 ? ultima : inicio + 4
  return Array.from({ length: fim - inicio + 1 }, (_, i) => inicio + i)
}

export function faixaDaPagina(pagina: number, total: number): string {
  if (total === 0) return '0 de 0'
  const de = (pagina - 1) * POR_PAGINA + 1
  return `${de}–${Math.min(pagina * POR_PAGINA, total)} de ${total}`
}

/* ---------- o kit no editor ---------- */

/** Um arquivo de peça: a chave que vai para o servidor e o endereço que a prévia mostra. */
export type Arquivo = { chave: string; url: string | null; animada: boolean; nome: string | null; contraste: number | null }
export type Pronta = { chave: string } | { arquivo: Arquivo }
export type Paleta = { principal: string; destaque: string }
/** O fundo da página inteira do perfil: uma cor lisa ou um degradê como o dos posts. */
export type Fundo = { cor: string } | { degrade: Degrade }
/** As camadas do kit que a equipe move, aumenta e esmaece (o mesmo ajuste das camadas do cartaz do campeonato). */
export type CamadaDoKit = 'capa' | 'textura' | 'grafite'
/** Sem ajuste: a textura em 55% (como o app sempre desenhou) e o grafite em 25%, os mesmos padrões do servidor. */
export const AJUSTE_DO_KIT: Record<CamadaDoKit, Ajuste> = {
  capa: { dx: 0, dy: 0, escala: 100, opacidade: 100 },
  textura: { dx: 0, dy: 0, escala: 100, opacidade: 55 },
  grafite: { dx: 0, dy: 0, escala: 100, opacidade: 25 },
}

export type Pecas = {
  capa: Arquivo | null
  moldura: Arquivo | null
  selo: Arquivo | null
  paleta: Paleta | null
  textura: Pronta | null
  fonteId: string | null
  efeito: Pronta | null
  fundo: Fundo | null
  grafite: boolean
  ajustes: Record<CamadaDoKit, Ajuste>
}

export type KitLido = { id: string; nome: string; rascunho: boolean; situacao: Situacao; usadoPor: number; pecas: Pecas }

export const PECAS_VAZIAS: Pecas = {
  capa: null, moldura: null, selo: null, paleta: null, textura: null, fonteId: null, efeito: null, fundo: null, grafite: false,
  ajustes: AJUSTE_DO_KIT,
}

/** O nome do arquivo guardado, para a linha "Moldura · chamas.png". */
const nomeDaChave = (chave: string): string => chave.split('/').pop() ?? chave

function arquivo(v: unknown): Arquivo | null {
  const o = objeto(v)
  const chave = texto(o?.arquivoChave)
  if (!o || !chave) return null
  return { chave, url: url(o.url), animada: o.animada === true, nome: nomeDaChave(chave), contraste: numero(o.contraste) }
}

function pronta(v: unknown, prontas: readonly (readonly [string, string])[]): Pronta | null {
  const o = objeto(v)
  const chave = texto(o?.chave)
  if (chave && prontas.some(([c]) => c === chave)) return { chave }
  const a = arquivo(o)
  return a ? { arquivo: a } : null
}

function paleta(v: unknown): Paleta | null {
  const o = objeto(v)
  const principal = cor(o?.principal)
  const destaque = cor(o?.destaque)
  return principal && destaque ? { principal: principal.toUpperCase(), destaque: destaque.toUpperCase() } : null
}

/** As camadas que dá para ajustar agora: a capa em imagem (não a animada), a textura e o grafite, se o kit tiver. */
export const camadasMexiveis = (p: Pecas): CamadaDoKit[] =>
  [p.capa && !p.capa.animada && 'capa', p.textura && 'textura', p.grafite && 'grafite'].filter((c): c is CamadaDoKit => typeof c === 'string')

function fundo(v: unknown): Fundo | null {
  const o = objeto(v)
  const d = lerDegrade(o?.degrade)
  if (d) return { degrade: { angulo: d.angulo, cores: d.cores.map((c) => c.toUpperCase()) } }
  const c = cor(o?.cor)
  return c ? { cor: c.toUpperCase() } : null
}

const ajusteDe = (v: unknown, camada: CamadaDoKit): Ajuste => ajusteValido(objeto(objeto(v)?.ajuste), AJUSTE_DO_KIT[camada])

export function lerKit(corpo: unknown): KitLido | null {
  const o = objeto(corpo)
  const id = texto(o?.id)
  const s = situacao(o?.situacao)
  if (!o || !id || !s) return null
  const p: Objeto = objeto(o.pecas) ?? {}
  return {
    id,
    nome: typeof o.nome === 'string' ? o.nome : '',
    rascunho: o.rascunho === true,
    situacao: s,
    usadoPor: numero(o.usadoPor) ?? 0,
    pecas: {
      capa: arquivo(p.capa),
      moldura: arquivo(p.moldura),
      selo: arquivo(p.selo),
      paleta: paleta(p.paleta),
      textura: pronta(p.textura, TEXTURAS),
      fonteId: texto(objeto(p.fonteNome)?.fonteId),
      efeito: pronta(p.efeito, EFEITOS),
      fundo: fundo(p.fundo),
      grafite: objeto(p.grafite) !== null,
      ajustes: { capa: ajusteDe(p.capa, 'capa'), textura: ajusteDe(p.textura, 'textura'), grafite: ajusteDe(p.grafite, 'grafite') },
    },
  }
}

const corpoDaPronta = (p: Pronta | null) => (p === null ? null : 'chave' in p ? { chave: p.chave } : { arquivoChave: p.arquivo.chave })
const corpoDoArquivo = (a: Arquivo | null) => (a ? { arquivoChave: a.chave } : null)

/** O corpo de POST e PUT /admin/kits: peça ausente é null, e fica no padrão da Squad. */
export function corpoDoKit(nome: string, rascunho: boolean, p: Pecas) {
  return {
    nome: nome.trim(),
    rascunho,
    pecas: {
      capa: p.capa ? { arquivoChave: p.capa.chave, ajuste: p.ajustes.capa } : null,
      moldura: corpoDoArquivo(p.moldura),
      selo: corpoDoArquivo(p.selo),
      paleta: p.paleta,
      textura: p.textura ? { ...corpoDaPronta(p.textura), ajuste: p.ajustes.textura } : null,
      fonteNome: p.fonteId ? { fonteId: p.fonteId } : null,
      efeito: corpoDaPronta(p.efeito),
      fundo: p.fundo,
      grafite: p.grafite ? { ajuste: p.ajustes.grafite } : null,
    },
  }
}

/** Escolher uma cor da paleta: a outra, se ainda não havia paleta, parte da cor da Squad. */
export function trocarCor(atual: Paleta | null, qual: keyof Paleta, nova: string): Paleta {
  return { ...(atual ?? PALETA_DA_SQUAD), [qual]: nova.toUpperCase() }
}

/** O que a pessoa digita no campo hex: com ou sem #, 6 dígitos. */
export function lerHex(digitado: string): string | null {
  const t = digitado.trim()
  const comCerquilha = t.startsWith('#') ? t : `#${t}`
  return cor(comCerquilha)?.toUpperCase() ?? null
}

/* ---------- contraste do nome sobre a capa (a mesma conta de ImagemDaPeca no servidor) ---------- */

// A área do nome numa capa de 1080 × 900 e o fundo do app atrás de pixel transparente.
const NOME = { x0: 40, x1: 1040, y0: 600, y1: 760 }
const FUNDO_DO_APP = [0x12, 0x12, 0x12]

function canal(valor: number, fundo: number, alfa: number): number {
  const c = (valor * alfa + fundo * (1 - alfa)) / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

/**
 * Contraste do nome em branco sobre a área do nome, contra o pixel claro da área (o 90º percentil), para uma faixa
 * clara atrás do nome não passar pela média. `rgba` é o ImageData da capa inteira.
 */
export function contrasteDoNome(rgba: ArrayLike<number>, largura: number, altura: number): number {
  const x0 = Math.floor((NOME.x0 * largura) / 1080)
  const x1 = Math.floor((NOME.x1 * largura) / 1080)
  const y0 = Math.floor((NOME.y0 * altura) / 900)
  const y1 = Math.floor((NOME.y1 * altura) / 900)
  const lums = new Float64Array((x1 - x0) * (y1 - y0))
  let i = 0
  for (let y = y0; y < y1; y++) {
    for (let x = x0; x < x1; x++) {
      const p = (y * largura + x) * 4
      const a = rgba[p + 3] / 255
      lums[i++] = 0.2126 * canal(rgba[p], FUNDO_DO_APP[0], a) + 0.7152 * canal(rgba[p + 1], FUNDO_DO_APP[1], a)
        + 0.0722 * canal(rgba[p + 2], FUNDO_DO_APP[2], a)
    }
  }
  if (lums.length === 0) return 0
  lums.sort()
  const clara = lums[Math.floor(lums.length * 0.9)]
  return Math.round(105 / (clara + 0.05)) / 100
}

const umaCasa = (n: number) => n.toFixed(1).replace('.', ',')

/** A linha embaixo do formulário e se ela trava "Salvar kit" (o rascunho sempre salva). */
export function estadoDoContraste(capa: Arquivo | null): { texto: string; ok: boolean; trava: boolean } {
  if (!capa) return { texto: 'Sem capa: o nome fica sobre o fundo da Squad', ok: true, trava: false }
  if (capa.animada) return { texto: 'Capa animada: confira o nome na prévia', ok: true, trava: false }
  if (capa.contraste === null) return { texto: 'O contraste do nome é medido ao salvar', ok: true, trava: false }
  if (capa.contraste >= CONTRASTE_MINIMO) {
    return { texto: `Nome legível sobre a capa · contraste ${umaCasa(capa.contraste)}:1`, ok: true, trava: false }
  }
  return {
    texto: `Nome ilegível sobre a capa · contraste ${umaCasa(capa.contraste)}:1, o mínimo é 4,5:1. Escureça a área do nome ou salve como rascunho`,
    ok: false,
    trava: true,
  }
}

/* ---------- arquivos de peça ---------- */

export type Uso = 'KIT_CAPA' | 'KIT_MOLDURA' | 'KIT_SELO' | 'KIT_TEXTURA' | 'KIT_EFEITO'
export type TipoDoArquivo = 'image/png' | 'image/jpeg' | 'application/json'

// Os tetos de ArteDoPainel no servidor: imagem e Lottie (0 = não aceita).
const REGRAS: Record<Uso, { imagem: number; lottie: number; tipos: TipoDoArquivo[]; medida?: [number, number] }> = {
  KIT_CAPA: { imagem: 1_000_000, lottie: 300_000, tipos: ['image/jpeg', 'image/png'], medida: [1080, 900] },
  KIT_MOLDURA: { imagem: 300_000, lottie: 300_000, tipos: ['image/png'], medida: [512, 512] },
  KIT_SELO: { imagem: 150_000, lottie: 0, tipos: ['image/png'], medida: [256, 256] },
  KIT_TEXTURA: { imagem: 200_000, lottie: 0, tipos: ['image/png'] },
  KIT_EFEITO: { imagem: 0, lottie: 300_000, tipos: [] },
}

/** O tipo pelo nome do arquivo: o navegador nem sempre diz que .json é JSON. */
export function tipoDoArquivo(nome: string): TipoDoArquivo | null {
  const ext = nome.toLowerCase().split('.').pop()
  if (ext === 'png') return 'image/png'
  if (ext === 'jpg' || ext === 'jpeg') return 'image/jpeg'
  if (ext === 'json') return 'application/json'
  return null
}

const kb = (n: number) => (n >= 1_000_000 ? `${n / 1_000_000} MB` : `${Math.round(n / 1000)} KB`)

/** A conferência rápida antes de subir (o servidor confere de novo ao salvar). Nulo quando passa. */
export function problemaDoArquivo(
  uso: Uso,
  tipo: TipoDoArquivo | null,
  tamanho: number,
  medida: [number, number] | null,
): string | null {
  const r = REGRAS[uso]
  const lottie = tipo === 'application/json'
  const aceitos = [...r.tipos.map((t) => (t === 'image/png' ? 'PNG' : 'JPG')), ...(r.lottie > 0 ? ['Lottie (JSON)'] : [])]
  if (!tipo || (lottie ? r.lottie === 0 : !r.tipos.includes(tipo))) return `Use ${aceitos.join(' ou ')}.`
  const teto = lottie ? r.lottie : r.imagem
  if (tamanho > teto) return `${lottie ? 'A animação' : 'A imagem'} pode ter até ${kb(teto)}.`
  if (!lottie && r.medida && medida && (medida[0] !== r.medida[0] || medida[1] !== r.medida[1])) {
    return `A imagem precisa ter ${r.medida[0]} × ${r.medida[1]} (essa tem ${medida[0]} × ${medida[1]}).`
  }
  return null
}

export const descricaoDoTamanho = (bytes: number): string => kb(Math.max(bytes, 1000))

/** O erro de salvar o kit: cada peça recusada cai embaixo da sua seção; o resto, no rodapé. */
export function errosDoKit(e: unknown): { campos: Partial<Record<keyof Pecas | 'nome', string>>; geral: string | null } {
  const campos: Partial<Record<keyof Pecas | 'nome', string>> = {}
  const nomes: [keyof Pecas | 'nome', string][] = [
    ['nome', 'nome'], ['capa', 'pecas.capa'], ['moldura', 'pecas.moldura'], ['selo', 'pecas.selo'],
    ['paleta', 'pecas.paleta'], ['textura', 'pecas.textura'], ['fonteId', 'pecas.fonteNome'], ['efeito', 'pecas.efeito'],
    ['fundo', 'pecas.fundo'], ['grafite', 'pecas.grafite'],
  ]
  for (const [chave, campo] of nomes) {
    const m = erroDoCampo(e, campo)
    if (m) campos[chave] = m
  }
  if (codigoDoErro(e) === 'NOME_ILEGIVEL') return { campos, geral: mensagemDoErro(e) }
  return { campos, geral: Object.keys(campos).length > 0 ? null : mensagemDoErro(e) }
}

/* ---------- fontes ---------- */

export type Licenca = 'OFL' | 'APACHE' | 'COMPRADA' | 'OUTRA'
export const LICENCAS: [Licenca, string][] = [['OFL', 'OFL'], ['APACHE', 'Apache'], ['COMPRADA', 'Comprada'], ['OUTRA', 'Outra']]
export const TAMANHO_MAX_DA_FONTE = 2_000_000
export const NOMES_DIFICEIS = ['CONCEIÇÃO GONÇALVES', "JOÃO D'ÁVILA", 'BIA ROCHA']
export const LETRAS_DO_PORTUGUES = 'á à â ã é ê í ó ô õ ú ç'

export type Fonte = { id: string; nome: string; url: string | null; origem: string; licenca: string; subidaPor: string | null; subidaEm: string | null; usadaEm: string[] }

export function lerFontes(corpo: unknown): Fonte[] {
  return lista(corpo).flatMap((v): Fonte[] => {
    const f = objeto(v)
    const id = texto(f?.id)
    if (!f || !id) return []
    return [{
      id,
      nome: texto(f.nome) ?? 'Fonte',
      url: url(f.url),
      origem: texto(f.origem) ?? '',
      licenca: LICENCAS.find(([l]) => l === f.licenca)?.[1] ?? 'Outra',
      subidaPor: texto(objeto(f.subidaPor)?.nome),
      subidaEm: texto(f.subidaEm),
      usadaEm: lista(f.usadaEm).flatMap((u) => (texto(u) ? [u as string] : [])),
    }]
  })
}

/** "Bungee-Regular.ttf" vira "Bungee": o nome que aparece no seletor de fonte do kit. */
export function nomeDaFonte(arquivo: string): string {
  const base = arquivo.replace(/\.(ttf|otf|woff2)$/i, '')
  const semPeso = base.replace(/[-_ ]?(regular|bold|black|medium|light|italic|variable|vf)$/i, '')
  return (semPeso || base).replace(/[-_]+/g, ' ').trim().slice(0, 60) || 'Fonte'
}

export function arquivoDeFonte(nome: string, tamanho: number): string | null {
  if (!/\.(ttf|otf|woff2)$/i.test(nome)) return 'Use uma fonte TTF, OTF ou WOFF2.'
  if (tamanho > TAMANHO_MAX_DA_FONTE) return 'A fonte pode ter até 2 MB.'
  return null
}

export type ErroDaFonte = { onde: 'arquivo' | 'letras' | 'licenca' | 'geral'; texto: string }

/** Cada recusa de POST /admin/fontes no lugar dela da janela. */
export function erroDaFonte(e: unknown): ErroDaFonte {
  const codigo = codigoDoErro(e)
  if (codigo === 'FONTE_SEM_PORTUGUES') {
    const faltam = e instanceof ApiError ? lista(objeto(e.body)?.faltam).filter((l) => typeof l === 'string') : []
    const quais = faltam.length > 0 ? faltam.join(' ') : 'algumas letras'
    return { onde: 'letras', texto: `Faltam letras do português: ${quais}. Escolha outra fonte.` }
  }
  if (codigo === 'FONTE_INVALIDA') return { onde: 'arquivo', texto: mensagemDoErro(e) }
  if (codigo === 'LICENCA_NAO_CONFIRMADA') {
    return { onde: 'licenca', texto: 'Confirme que a licença permite usar a fonte dentro de um app.' }
  }
  return { onde: 'geral', texto: mensagemDoErro(e) }
}

/** As três conferências do servidor depois que a fonte subiu. */
export function conferenciasDaFonte(tamanhoFinal: number): string[] {
  return [
    'Abriu e foi recriada limpa no servidor',
    `Tem todas as letras do português: ${LETRAS_DO_PORTUGUES}`,
    `Cortada para ${descricaoDoTamanho(tamanhoFinal)}`,
  ]
}

export function lerFonteCriada(corpo: unknown): { id: string; tamanhoFinal: number; url: string | null } | null {
  const o = objeto(corpo)
  const id = texto(o?.id)
  return o && id ? { id, tamanhoFinal: numero(o.tamanhoFinal) ?? 0, url: url(o.url) } : null
}

/* ---------- envio direto ao armazenamento ---------- */

export type Envio = { chave: string; url: string; cabecalhos: Record<string, string> }

export function lerEnvio(corpo: unknown): Envio | null {
  const o = objeto(corpo)
  const chave = texto(o?.chave)
  const destino = url(o?.url)
  if (!o || !chave || !destino) return null
  const cabecalhos: Record<string, string> = {}
  for (const [k, v] of Object.entries(objeto(o.cabecalhos) ?? {})) if (typeof v === 'string') cabecalhos[k] = v
  return { chave, url: destino, cabecalhos }
}
