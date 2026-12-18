import assert from 'node:assert/strict'
import { test } from 'node:test'
import { lerEntrada, lerEu, montarEu, rotuloDoNivel } from './eu.ts'
import { DEPOIS, ITENS_DO_MENU } from './menu.ts'
import { destinoDaVolta, nomeDaTela, rotaDoAdmin } from './rotas.ts'

test('/admin abre a Visão geral, e cada caminho do painel tem a sua tela', () => {
  assert.deepEqual(rotaDoAdmin('/admin'), { tela: 'inicio' })
  assert.deepEqual(rotaDoAdmin('/admin/'), { tela: 'inicio' })
  assert.deepEqual(rotaDoAdmin('/admin/entrar'), { tela: 'entrar' })
  assert.deepEqual(rotaDoAdmin('/admin/denuncias?conta=u1'), { tela: 'denuncias', conta: 'u1' })
  assert.deepEqual(rotaDoAdmin('/admin/contas'), { tela: 'contas', userId: null, busca: null })
  assert.deepEqual(rotaDoAdmin('/admin/contas/u9'), { tela: 'contas', userId: 'u9', busca: null })
  assert.deepEqual(rotaDoAdmin('/admin/contas?busca=rafa'), { tela: 'contas', userId: null, busca: 'rafa' })
  assert.deepEqual(rotaDoAdmin('/admin/atendimento?busca=%40rafa'), {
    tela: 'atendimento',
    id: null,
    situacao: 'ESPERANDO_SQUAD',
    busca: '@rafa',
    pagina: 1,
  })
  assert.deepEqual(rotaDoAdmin('/admin/campeonatos'), { tela: 'campeonatos', busca: null })
  assert.deepEqual(rotaDoAdmin('/admin/qualquer'), { tela: 'outra', menu: null })
})

test('sessão que venceu diz para onde volta e, depois de entrar, volta para a tela onde estava', () => {
  assert.equal(nomeDaTela('/admin/contas/u9'), 'Contas')
  assert.equal(nomeDaTela('/admin/denuncias'), 'Denúncias')
  assert.equal(nomeDaTela('/admin'), 'Visão geral')
  assert.equal(destinoDaVolta('/admin/contas/u9?x=1'), '/admin/contas/u9?x=1')
  assert.equal(destinoDaVolta(null), '/admin')
  assert.equal(destinoDaVolta('/admin/entrar'), '/admin')
  // Só caminho do próprio painel: nada de mandar para fora depois de entrar.
  assert.equal(destinoDaVolta('https://golpe.example/admin'), '/admin')
  assert.equal(destinoDaVolta('/painel'), '/admin')
})

test('o menu tem as telas do desenho, sem Ranking e elos, e os itens de Depois ficam desligados', () => {
  const rotulos = ITENS_DO_MENU.map((i) => i.rotulo)
  assert.deepEqual(rotulos, ['Visão geral', 'Campeonatos', 'Posts da Squad', 'Kits de perfil', 'Atendimento', 'Denúncias', 'Contas', 'Configuração da Liga', 'Temporadas', 'Placar contestado', 'Contas suspeitas'])
  assert.ok(!rotulos.some((r) => /ranking/i.test(r)))
  assert.deepEqual(DEPOIS.map((d) => d.rotulo), ['Patrocinadores', 'Prêmios por ação', 'Anúncios'])
  assert.equal(ITENS_DO_MENU.find((i) => i.rotulo === 'Atendimento')?.contador, 'chamados')
  assert.equal(ITENS_DO_MENU.find((i) => i.rotulo === 'Denúncias')?.contador, 'denuncias')
})

test('a entrada lê o nível e o que a pessoa pode; sem nível conhecido, nada', () => {
  const entrada = lerEntrada({
    emailMascarado: 'a•••••@gmail.com',
    reenviarEm: '2026-12-09T12:01:00Z',
    nivel: 'ADMIN',
    pode: { criarCampeonato: true, mexerNaEquipe: true },
  })
  assert.deepEqual(entrada, {
    emailMascarado: 'a•••••@gmail.com',
    reenviarEm: '2026-12-09T12:01:00Z',
    nivel: 'ADMIN',
    podeMexerNaEquipe: true,
    podeCriarCampeonato: true,
  })
  assert.equal(lerEntrada({ nivel: 'PADRAO' }), null)
  assert.equal(lerEntrada(null), null)
  assert.equal(lerEntrada({ nivel: 'MEMBRO_EQUIPE' })?.podeMexerNaEquipe, false)
})

test('o rodapé do menu mostra o nome e o nível de quem está no painel', () => {
  const entrada = lerEntrada({ nivel: 'DONO', pode: { mexerNaEquipe: true } })
  assert.ok(entrada)
  const eu = montarEu(entrada, { userId: 'u1', nome: 'Arthur', sobrenome: 'Ribeiro' })
  assert.deepEqual(eu, { userId: 'u1', nome: 'Arthur Ribeiro', fotoUrl: null, nivel: 'DONO', podeMexerNaEquipe: true, podeCriarCampeonato: false })
  assert.equal(rotuloDoNivel('DONO'), 'Dono da Squad')
  assert.equal(rotuloDoNivel('ADMIN'), 'Administrador')
  assert.equal(rotuloDoNivel('MEMBRO_EQUIPE'), 'Membro da equipe')
  // Sem o perfil, o painel entra igual, sem nome.
  assert.equal(montarEu(entrada, null).nome, null)
})

test('o que fica guardado da entrada volta igual, e lixo no armazenamento não entra no painel', () => {
  const eu = { userId: 'u1', nome: 'Ana', nivel: 'MEMBRO_EQUIPE' as const, podeMexerNaEquipe: false, podeCriarCampeonato: false }
  assert.deepEqual(lerEu(JSON.stringify(eu)), eu)
  assert.equal(lerEu('{quebrado'), null)
  assert.equal(lerEu(JSON.stringify({ nivel: 'ADMINISTRADOR' })), null)
  assert.equal(lerEu(null), null)
})
