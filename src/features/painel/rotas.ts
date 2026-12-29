export type Rota =
  | { tela: 'entrar' }
  | { tela: 'agenda'; localId: string | null; dia: string | null }
  | { tela: 'locais' }
  | { tela: 'novoLocal' }
  | { tela: 'local'; localId: string }
  | { tela: 'novaQuadra'; localId: string }
  | { tela: 'quadra'; localId: string; quadraId: string }
  | { tela: 'naoEncontrada' }

export function rotaDoPainel(endereco: string): Rota {
  const [caminho, busca = ''] = endereco.split('?')
  const partes = caminho.replace(/\/+$/, '').split('/').slice(2)
  const [a, b, c, d] = partes
  if (partes.length === 0) {
    const parametros = new URLSearchParams(busca)
    return { tela: 'agenda', localId: parametros.get('local'), dia: parametros.get('dia') }
  }
  if (partes.length === 1 && a === 'locais') return { tela: 'locais' }
  if (partes.length === 1 && a === 'entrar') return { tela: 'entrar' }
  if (a === 'locais' && partes.length === 2) return b === 'novo' ? { tela: 'novoLocal' } : { tela: 'local', localId: b }
  if (a === 'locais' && c === 'quadras' && partes.length === 4) {
    return d === 'nova' ? { tela: 'novaQuadra', localId: b } : { tela: 'quadra', localId: b, quadraId: d }
  }
  return { tela: 'naoEncontrada' }
}

export function enderecoDaAgenda(localId: string, dia?: string): string {
  return `/painel?local=${localId}${dia ? `&dia=${dia}` : ''}`
}
