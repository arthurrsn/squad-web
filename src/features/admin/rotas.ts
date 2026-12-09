export type Rota =
  | { tela: 'entrar' }
  | { tela: 'inicio' }
  | { tela: 'denuncias'; conta: string | null }
  | { tela: 'contas'; userId: string | null; busca: string | null }
  | { tela: 'outra'; menu: string | null }

/** As telas dos outros pedaços do painel (campeonatos, posts, kits, atendimento): o menu marca, a tela é delas. */
const OUTRAS = ['campeonatos', 'posts-da-squad', 'kits', 'atendimento']

export function rotaDoAdmin(endereco: string): Rota {
  const [caminho, busca = ''] = endereco.split('?')
  const partes = caminho.replace(/\/+$/, '').split('/').slice(2)
  const q = new URLSearchParams(busca)
  const [a, b] = partes
  if (partes.length === 0) return { tela: 'inicio' }
  if (partes.length === 1 && a === 'entrar') return { tela: 'entrar' }
  if (partes.length === 1 && a === 'denuncias') return { tela: 'denuncias', conta: q.get('conta') }
  if (a === 'contas' && partes.length <= 2) return { tela: 'contas', userId: b ?? null, busca: q.get('busca') }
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
    default:
      return 'a tela onde estava'
  }
}

/** Para onde voltar depois de entrar de novo: só caminho do próprio painel, e nunca a própria entrada. */
export function destinoDaVolta(endereco: string | null): string {
  if (!endereco || !/^\/admin(\/|$|\?)/.test(endereco)) return '/admin'
  return rotaDoAdmin(endereco).tela === 'entrar' ? '/admin' : endereco
}
