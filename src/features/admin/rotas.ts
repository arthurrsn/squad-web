import { ehSituacao, lerOrdem, lerResponsavel, TODAS_AS_SITUACOES, type Filtro } from './regrasDoChamado.ts'

export type Rota =
  | { tela: 'entrar' }
  | { tela: 'inicio' }
  | { tela: 'denuncias'; conta: string | null }
  | { tela: 'contas'; userId: string | null; busca: string | null }
  | { tela: 'posts-da-squad' }
  | { tela: 'kits' }
  | { tela: 'kit'; id: string | null }
  | ({ tela: 'atendimento'; id: string | null } & Filtro)
  | { tela: 'campeonatos'; busca: string | null }
  | { tela: 'campeonato'; id: string | null; aba: AbaDoCampeonato; sub: SubDeOrganizar; jogo: string | null }
  | { tela: 'liga-configuracao'; esporte: string | null }
  | { tela: 'liga-temporadas'; sub: 'lista' | 'nova' | 'detalhe'; id: string | null }
  | { tela: 'liga-suspeitas' }
  | { tela: 'liga-contestacoes' }
  | { tela: 'outra'; menu: string | null }

export type AbaDoCampeonato = 'dados' | 'arte' | 'premio' | 'feed' | 'organizar'
export type SubDeOrganizar = 'agora' | 'jogos' | 'tabela' | 'times'

const ABAS: AbaDoCampeonato[] = ['dados', 'arte', 'premio', 'feed', 'organizar']
const SUBS: SubDeOrganizar[] = ['agora', 'jogos', 'tabela', 'times']

/** /admin/campeonatos/{id}/{aba}/{sub}, como a Visão geral já linka ("/admin/campeonatos/k1/organizar?jogo=j1"). */
function rotaDoCampeonato(partes: string[], q: URLSearchParams): Rota {
  const [, id, abaLida, subLida] = partes
  const aba = ABAS.find((a) => a === abaLida)
  const sub = SUBS.find((s) => s === subLida) ?? 'agora'
  if (partes.length > 2 && !aba) return { tela: 'outra', menu: null }
  // O campeonato novo só tem Dados até o primeiro salvar.
  if (id === 'novo') return { tela: 'campeonato', id: null, aba: 'dados', sub: 'agora', jogo: null }
  return { tela: 'campeonato', id, aba: aba ?? 'dados', sub, jogo: q.get('jogo') }
}

export function linkDaAba(id: string, aba: AbaDoCampeonato, sub?: SubDeOrganizar): string {
  const base = `/admin/campeonatos/${encodeURIComponent(id)}`
  if (aba === 'dados') return base
  return sub && sub !== 'agora' ? `${base}/${aba}/${sub}` : `${base}/${aba}`
}

function filtroDoAtendimento(q: URLSearchParams): Filtro {
  const situacao = q.get('situacao')
  const pagina = Number(q.get('pagina'))
  const responsavel = lerResponsavel(q.get('responsavel'))
  const ordem = lerOrdem(q.get('ordem'))
  return {
    ...(responsavel && { responsavel }),
    ...(ordem && { ordem }),
    situacao: ehSituacao(situacao) ? situacao : situacao === TODAS_AS_SITUACOES ? null : 'ESPERANDO_SQUAD',
    busca: q.get('busca')?.trim() || null,
    pagina: Number.isInteger(pagina) && pagina >= 1 && pagina <= 1000 ? pagina : 1,
  }
}

export function rotaDoAdmin(endereco: string): Rota {
  const [caminho, busca = ''] = endereco.split('?')
  const partes = caminho.replace(/\/+$/, '').split('/').slice(2)
  const q = new URLSearchParams(busca)
  const [a, b] = partes
  if (partes.length === 0) return { tela: 'inicio' }
  if (partes.length === 1 && a === 'entrar') return { tela: 'entrar' }
  if (partes.length === 1 && a === 'denuncias') return { tela: 'denuncias', conta: q.get('conta') }
  if (partes.length === 1 && a === 'posts-da-squad') return { tela: 'posts-da-squad' }
  if (a === 'contas' && partes.length <= 2) return { tela: 'contas', userId: b ?? null, busca: q.get('busca') }
  if (a === 'kits' && partes.length === 1) return { tela: 'kits' }
  if (a === 'kits' && partes.length === 2) return { tela: 'kit', id: b === 'novo' ? null : b }
  if (a === 'atendimento' && partes.length <= 2) return { tela: 'atendimento', id: b ?? null, ...filtroDoAtendimento(q) }
  if (a === 'liga' && b === 'configuracao' && partes.length === 2) return { tela: 'liga-configuracao', esporte: q.get('esporte') }
  if (a === 'liga' && b === 'temporadas' && partes.length === 2) return { tela: 'liga-temporadas', sub: 'lista', id: null }
  if (a === 'liga' && b === 'temporadas' && partes.length === 3) {
    return partes[2] === 'nova' ? { tela: 'liga-temporadas', sub: 'nova', id: null } : { tela: 'liga-temporadas', sub: 'detalhe', id: partes[2] }
  }
  if (a === 'liga' && b === 'suspeitas' && partes.length === 2) return { tela: 'liga-suspeitas' }
  if (a === 'liga' && b === 'contestacoes' && partes.length === 2) return { tela: 'liga-contestacoes' }
  if (a === 'campeonatos' && partes.length === 1) return { tela: 'campeonatos', busca: q.get('busca')?.trim() || null }
  if (a === 'campeonatos' && partes.length <= 4) return rotaDoCampeonato(partes, q)
  return { tela: 'outra', menu: null }
}

/** O nome da tela no aviso de sessão vencida ("você volta para Contas"). */
export function nomeDaTela(endereco: string): string {
  const rota = rotaDoAdmin(endereco)
  switch (rota.tela) {
    case 'inicio':
      return 'Visão geral'
    case 'denuncias':
      return 'Denúncias'
    case 'contas':
      return 'Contas'
    case 'kits':
    case 'kit':
      return 'Kits de perfil'
    case 'posts-da-squad':
      return 'Posts da Squad'
    case 'atendimento':
      return 'Atendimento'
    case 'campeonatos':
    case 'campeonato':
      return 'Campeonatos'
    case 'liga-configuracao':
      return 'Configuração da Liga'
    case 'liga-temporadas':
      return 'Temporadas'
    case 'liga-suspeitas':
      return 'Contas suspeitas'
    case 'liga-contestacoes':
      return 'Placar contestado'
    default:
      return 'a tela onde estava'
  }
}

/** Para onde voltar depois de entrar de novo: só caminho do próprio painel, e nunca a própria entrada. */
export function destinoDaVolta(endereco: string | null): string {
  if (!endereco || !/^\/admin(\/|$|\?)/.test(endereco)) return '/admin'
  return rotaDoAdmin(endereco).tela === 'entrar' ? '/admin' : endereco
}
