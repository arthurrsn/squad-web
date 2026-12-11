import { ApiError } from '../../core/api/http.ts'
import { lerCoordenada, textoDaCoordenada } from '../../core/coordenada.ts'
import { objeto } from './ler.ts'
import { chaveDaArte, type Botao, type Degrade, type Destino, type Esporte, type PostNaLista, type QuemVe, type Tela, type TipoDeDestino, type TipoDePublico } from './posts.ts'
import { diaDoCampo } from './tempo.ts'

/** O formulário de novo post ou editar e o corpo de POST e PUT /admin/posts-da-squad. */

export type Form = {
  titulo: string
  arteChave: string | null
  arteUrl: string | null
  arteNome: string | null
  texto: string
  corDaBorda: string | null
  degradeDaBorda: Degrade | null
  comBotao: boolean
  botaoTexto: string
  botaoCor: string | null
  botaoDegrade: Degrade | null
  destinoTipo: TipoDeDestino
  destinoId: string | null
  destinoNome: string | null
  tela: Tela | null
  publico: TipoDePublico
  esporte: Esporte | null
  cidade: string
  coordenada: string
  inicio: string
  fim: string
}

export const formVazio = (): Form => ({
  titulo: '',
  arteChave: null,
  arteUrl: null,
  arteNome: null,
  texto: '',
  corDaBorda: null,
  degradeDaBorda: null,
  comBotao: false,
  botaoTexto: '',
  botaoCor: null,
  botaoDegrade: null,
  destinoTipo: 'CAMPEONATO',
  destinoId: null,
  destinoNome: null,
  tela: null,
  publico: 'TODOS',
  esporte: null,
  cidade: '',
  coordenada: '',
  inicio: '',
  fim: '',
})

export function formDoPost(p: PostNaLista): Form {
  const d = p.botao?.destino
  const q = p.quemVe
  return {
    ...formVazio(),
    titulo: p.titulo,
    arteChave: chaveDaArte(p.arteUrl),
    arteUrl: p.arteUrl,
    texto: p.texto ?? '',
    corDaBorda: p.corDaBorda,
    degradeDaBorda: p.degradeDaBorda,
    comBotao: p.botao !== null,
    botaoTexto: p.botao?.texto ?? '',
    botaoCor: p.botao?.cor ?? null,
    botaoDegrade: p.botao?.degrade ?? null,
    destinoTipo: d?.tipo ?? 'CAMPEONATO',
    destinoId: d && d.tipo !== 'TELA' ? d.id : null,
    tela: d?.tipo === 'TELA' ? d.tela : null,
    publico: q.tipo,
    esporte: q.esporte,
    cidade: q.cidade ?? '',
    coordenada: q.latitude !== null && q.longitude !== null ? textoDaCoordenada(q.latitude, q.longitude) : '',
    inicio: diaDoCampo(p.inicio),
    fim: diaDoCampo(p.fim),
  }
}

export type Corpo = {
  titulo: string
  arteChave: string | null
  texto: string | null
  corDaBorda: string | null
  degradeDaBorda: Degrade | null
  botao: Botao | null
  quemVe: QuemVe
  inicio: string | null
  fim: string | null
  publicar: boolean
}

/** Erros por campo, com os nomes que o backend usa em {@code campos}. */
export type Erros = Partial<Record<string, string>>

// O Brasil não tem horário de verão desde 2019: o dia do campo começa e acaba em -03:00.
const comecoDoDia = (dia: string) => `${dia}T00:00:00-03:00`
const fimDoDia = (dia: string) => `${dia}T23:59:59-03:00`
const DIA = /^\d{4}-\d{2}-\d{2}$/

function destinoDoForm(f: Form): Destino | null {
  if (f.destinoTipo === 'TELA') return f.tela ? { tipo: 'TELA', tela: f.tela } : null
  return f.destinoId ? { tipo: f.destinoTipo, id: f.destinoId } : null
}

function publicoDoForm(f: Form, erros: Erros): QuemVe {
  const vazio = { esporte: null, cidade: null, latitude: null, longitude: null }
  if (f.publico === 'ESPORTE') {
    if (!f.esporte) erros['quemVe.esporte'] = 'Escolha o esporte.'
    return { ...vazio, tipo: 'ESPORTE', esporte: f.esporte }
  }
  if (f.publico === 'CIDADE') {
    const ponto = lerCoordenada(f.coordenada)
    if (!f.cidade.trim()) erros['quemVe.cidade'] = 'Diga o nome da cidade.'
    else if ('erro' in ponto) erros['quemVe.cidade'] = ponto.erro
    const lugar = 'erro' in ponto ? { latitude: null, longitude: null } : ponto
    return { ...vazio, tipo: 'CIDADE', cidade: f.cidade.trim(), ...lugar }
  }
  return { ...vazio, tipo: f.publico }
}

/**
 * O corpo de POST e PUT /admin/posts-da-squad. Rascunho só precisa do título; publicar pede imagem, descrição e
 * início (a mesma regra do backend, que confere de novo).
 */
export function montarCorpo(f: Form, publicar: boolean): { corpo: Corpo } | { erros: Erros } {
  const erros: Erros = {}
  const titulo = f.titulo.trim()
  const desc = f.texto.trim()
  if (!titulo) erros.titulo = 'Dê um título ao post.'
  if (publicar && !f.arteChave) erros.arteChave = 'Escolha a imagem do post.'
  if (publicar && !desc) erros.texto = 'Escreva a descrição do post.'
  if (publicar && !f.inicio) erros.inicio = 'Diga quando o post entra no ar.'
  if (f.inicio && !DIA.test(f.inicio)) erros.inicio = 'Data inválida.'
  if (f.fim && !DIA.test(f.fim)) erros.fim = 'Data inválida.'
  if (f.fim && !f.inicio) erros.inicio = 'Diga quando o post entra no ar.'
  if (f.inicio && f.fim && f.fim < f.inicio) erros.fim = 'O fim precisa ser depois do início.'
  let botao: Botao | null = null
  if (f.comBotao) {
    const destino = destinoDoForm(f)
    if (!f.botaoTexto.trim()) erros['botao.texto'] = 'Escreva o texto do botão.'
    if (!destino) erros['botao.destino'] = 'Escolha para onde o botão leva.'
    if (destino) botao = { texto: f.botaoTexto.trim(), cor: f.botaoCor, degrade: f.botaoDegrade, destino }
  }
  const quemVe = publicoDoForm(f, erros)
  if (Object.keys(erros).length > 0) return { erros }
  return {
    corpo: {
      titulo,
      arteChave: f.arteChave,
      texto: desc || null,
      corDaBorda: f.corDaBorda,
      degradeDaBorda: f.degradeDaBorda,
      botao,
      quemVe,
      inicio: f.inicio ? comecoDoDia(f.inicio) : null,
      fim: f.fim ? fimDoDia(f.fim) : null,
      publicar,
    },
  }
}

/** Os erros por campo que o backend mandou ({codigo, mensagem, campos}). */
export function errosDoServidor(e: unknown): Erros {
  const campos = e instanceof ApiError ? objeto(objeto(e.body)?.campos) : null
  const erros: Erros = {}
  for (const [campo, msg] of Object.entries(campos ?? {})) {
    if (typeof msg === 'string') erros[campo] = msg
  }
  return erros
}
