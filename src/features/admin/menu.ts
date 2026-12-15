import type { NomeDoIcone } from './Icone'

export type ItemDoMenu = {
  chave: string
  para: string
  icone: NomeDoIcone
  rotulo: string
  contador?: 'chamados' | 'denuncias'
}

/** O menu do painel. Ranking e elos fica de fora até o épico do ranking por elo (SQUAD-111). */
export const ITENS_DO_MENU: ItemDoMenu[] = [
  { chave: 'inicio', para: '/admin', icone: 'inicio', rotulo: 'Visão geral' },
  { chave: 'campeonatos', para: '/admin/campeonatos', icone: 'trofeu', rotulo: 'Campeonatos' },
  { chave: 'posts-da-squad', para: '/admin/posts-da-squad', icone: 'feed', rotulo: 'Posts da Squad' },
  { chave: 'kits', para: '/admin/kits', icone: 'coroa', rotulo: 'Kits de perfil' },
  { chave: 'atendimento', para: '/admin/atendimento', icone: 'chat', rotulo: 'Atendimento', contador: 'chamados' },
  { chave: 'denuncias', para: '/admin/denuncias', icone: 'bandeira', rotulo: 'Denúncias', contador: 'denuncias' },
  { chave: 'contas', para: '/admin/contas', icone: 'pessoa', rotulo: 'Contas' },
]

/** Aparecem desligados, com "SEM DATA". */
export const DEPOIS: { icone: NomeDoIcone; rotulo: string }[] = [
  { icone: 'megafone', rotulo: 'Patrocinadores' },
  { icone: 'escudo', rotulo: 'Prêmios por ação' },
  { icone: 'anuncio', rotulo: 'Anúncios' },
]
