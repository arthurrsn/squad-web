import { ehSituacao, type Filtro } from './regrasDoChamado.ts'

export type Rota =
  | { tela: 'entrar' }
  | { tela: 'inicio' }
  | { tela: 'denuncias'; conta: string | null }
  | { tela: 'contas'; userId: string | null; busca: string | null }
  | { tela: 'posts-da-squad' }
  | { tela: 'kits' }
  | { tela: 'kit'; id: string | null }
  | ({ tela: 'atendimento'; id: string | null } & Filtro)
  | { tela: 'outra'; menu: string | null }

/** As telas dos outros pedaços do painel (campeonatos): o menu marca, a tela é delas. */
const OUTRAS = ['campeonatos']

function filtroDoAtendimento(q: URLSearchParams): Filtro {
  const situacao = q.get('situacao')
  const pagina = Number(q.get('pagina'))
  return {
    situacao: ehSituacao(situacao) ? situacao : 'ESPERANDO_SQUAD',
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
  return { tela: 'outra', menu: OUTRAS.includes(a) ? a : null }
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
    default:
      return 'a tela onde estava'
  }
}

/** Para onde voltar depois de entrar de novo: só caminho do próprio painel, e nunca a própria entrada. */
export function destinoDaVolta(endereco: string | null): string {
  if (!endereco || !/^\/admin(\/|$|\?)/.test(endereco)) return '/admin'
  return rotaDoAdmin(endereco).tela === 'entrar' ? '/admin' : endereco
}
