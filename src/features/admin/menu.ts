import type { NomeDoIcone } from './Icone'

export type ItemDoMenu = {
  chave: string
  para: string
  icone: NomeDoIcone
  rotulo: string
  contador?: 'chamados' | 'denuncias'
  /** O título da seção do menu que começa neste item. */
  secao?: string
}

/** O menu do painel. Da Liga entra só a Configuração; as outras telas dela entram com as suas tarefas. */
export const ITENS_DO_MENU: ItemDoMenu[] = [
  { chave: 'inicio', para: '/admin', icone: 'inicio', rotulo: 'Visão geral' },
  { chave: 'campeonatos', para: '/admin/campeonatos', icone: 'trofeu', rotulo: 'Campeonatos' },
  { chave: 'posts-da-squad', para: '/admin/posts-da-squad', icone: 'feed', rotulo: 'Posts da Squad' },
  { chave: 'kits', para: '/admin/kits', icone: 'coroa', rotulo: 'Kits de perfil' },
  { chave: 'atendimento', para: '/admin/atendimento', icone: 'chat', rotulo: 'Atendimento', contador: 'chamados' },
  { chave: 'denuncias', para: '/admin/denuncias', icone: 'bandeira', rotulo: 'Denúncias', contador: 'denuncias' },
  { chave: 'contas', para: '/admin/contas', icone: 'pessoa', rotulo: 'Contas' },
  { chave: 'liga-configuracao', para: '/admin/liga/configuracao', icone: 'grafico', rotulo: 'Configuração da Liga', secao: 'LIGA' },
  { chave: 'liga-temporadas', para: '/admin/liga/temporadas', icone: 'coroa', rotulo: 'Temporadas' },
  { chave: 'liga-contestacoes', para: '/admin/liga/contestacoes', icone: 'escudo', rotulo: 'Placar contestado' },
  { chave: 'liga-suspeitas', para: '/admin/liga/suspeitas', icone: 'olho', rotulo: 'Contas suspeitas' },
]

/** Aparecem desligados, com "SEM DATA". */
export const DEPOIS: { icone: NomeDoIcone; rotulo: string }[] = [
  { icone: 'megafone', rotulo: 'Patrocinadores' },
  { icone: 'escudo', rotulo: 'Prêmios por ação' },
  { icone: 'anuncio', rotulo: 'Anúncios' },
]
