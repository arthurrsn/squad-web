import assert from 'node:assert/strict'
import { test } from 'node:test'
import { lerAchados, buscaValida, lerPessoas, telaDeTodos } from './busca.ts'
import {
  contagemDoMenu,
  etiquetaDoItem,
  lerResumo,
  linkDoOrganizar,
  semResultado,
  tendencia,
} from './resumo.ts'
import { contagem, dataDoTopo, haQuanto, haQuantoFrase, quandoDoJogo, saudacao, segundosAte } from './tempo.ts'

const AGORA = new Date('2026-12-08T14:00:00-03:00')

const resumo = {
  contadores: {
    denunciasAbertas: { quantos: 7, ontem: 5, quando: '2026-12-07T19:00:00-03:00', detalhe: null },
    chamadosEsperando: { quantos: 46, ontem: 49, quando: '2026-12-08T11:00:00-03:00', detalhe: null },
    campeonatosNoAr: { quantos: 1, ontem: 1, quando: null, detalhe: 'Fuligem · semifinal' },
    rascunhos: { quantos: 1, ontem: null, quando: null, detalhe: null },
    postsNoAr: { quantos: 3, ontem: null, quando: '2026-12-09T23:59:00-03:00', detalhe: 'Um termina amanhã' },
  },
  precisaDeVoce: {
    total: 9,
    itens: [
      { tipo: 'DENUNCIA', titulo: 'Denúncia de post · Ofensa ou assédio', texto: '3 pessoas', desde: '2026-12-07T19:00:00-03:00', link: '/admin/denuncias' },
      { tipo: 'CHAMADO', titulo: 'Chamado #482 · Partida', texto: '"Paguei o Pix"', desde: '2026-12-08T11:00:00-03:00', link: '/admin/atendimento/c1' },
      { tipo: 'RESULTADO', titulo: 'Fuligem · Semifinal', texto: 'Lançar', desde: '2026-12-07T20:00:00-03:00', link: '/admin/campeonatos/k1/organizar' },
      { tipo: 'CONTESTACAO', titulo: 'Contestação', texto: null, desde: '2026-12-08T09:00:00-03:00', link: '/admin/denuncias' },
      { tipo: 'RASCUNHO', titulo: 'Fuligem 2027 · Rascunho', texto: 'Faltam datas', desde: '2026-12-05T10:00:00-03:00', link: '/admin/campeonatos/k2' },
      { tipo: 'PRAZO', titulo: 'Copa da Orla · Inscrições', texto: 'Fecham amanhã', desde: '2026-12-09T23:59:00-03:00', link: 'https://fora.example' },
      { tipo: 'NO_FEED', titulo: 'Fuligem · Melhores momentos', texto: '3 fotos', desde: '2026-12-06T10:00:00-03:00', link: null },
      { tipo: 'OUTRA_COISA', titulo: 'ignorado' },
    ],
  },
  campeonatoDoDia: {
    id: 'k1',
    nome: 'Fuligem',
    jogos: [
      { jogoId: 'j1', quando: '2026-12-07T20:00:00-03:00', fase: 'Semifinal', quadra: 'quadra 1', timeA: { id: 't1', nome: 'Ferrugem', cor: '#FF6A1A' }, timeB: { id: 't2', nome: 'Os Brabos', cor: 'red' }, temResultado: false },
      { jogoId: 'j2', quando: '2026-12-08T16:00:00-03:00', fase: 'Semifinal', quadra: 'quadra 2', timeA: null, timeB: { nome: 'Pé de Pano' }, temResultado: false },
    ],
    travas: [{ tipo: 'JOGO_SEM_HORA', texto: 'A final está sem hora e sem quadra', jogoId: 'j3' }, { tipo: 'X', texto: 'y' }],
    premioPronto: null,
  },
  proximoJogo: null,
}

test('a Visão geral lê os contadores, os 7 tipos de "Precisa de você" e o campeonato do dia', () => {
  const r = lerResumo(resumo)
  assert.equal(r.contadores.denunciasAbertas.quantos, 7)
  assert.equal(r.contadores.campeonatosNoAr.detalhe, 'Fuligem · semifinal')
  assert.deepEqual(
    r.precisaDeVoce.itens.map((i) => i.tipo),
    ['DENUNCIA', 'CHAMADO', 'RESULTADO', 'CONTESTACAO', 'RASCUNHO', 'PRAZO', 'NO_FEED'],
  )
  assert.equal(r.precisaDeVoce.total, 9)
  // Link de fora do painel não vira link.
  assert.equal(r.precisaDeVoce.itens[5].link, null)
  assert.equal(r.campeonatoDoDia?.jogos.length, 2)
  assert.equal(r.campeonatoDoDia?.jogos[0].timeA?.cor, '#FF6A1A')
  assert.equal(r.campeonatoDoDia?.jogos[0].timeB?.cor, null)
  assert.equal(r.campeonatoDoDia?.jogos[1].timeA, null)
  assert.equal(r.campeonatoDoDia?.travas.length, 1)
  assert.equal(r.campeonatoDoDia?.premioPronto, null)
})

test('resposta quebrada não derruba a Visão geral: tudo zerado e nada esperando', () => {
  const r = lerResumo({ contadores: 'x', precisaDeVoce: { itens: 'y' }, campeonatoDoDia: { nome: 'sem id' } })
  assert.equal(r.contadores.denunciasAbertas.quantos, 0)
  assert.equal(r.precisaDeVoce.total, 0)
  assert.equal(r.campeonatoDoDia, null)
  assert.equal(r.proximoJogo, null)
  assert.equal(lerResumo(null).precisaDeVoce.itens.length, 0)
})

test('sem nada esperando, o próximo jogo vem no lugar do campeonato do dia e o menu fica sem números', () => {
  const r = lerResumo({
    contadores: { denunciasAbertas: { quantos: 0 }, chamadosEsperando: { quantos: 0 } },
    precisaDeVoce: { total: 0, itens: [] },
    campeonatoDoDia: null,
    proximoJogo: { campeonatoId: 'k1', campeonatoNome: 'Fuligem', jogoId: 'j9', quando: '2026-12-14T10:00:00-03:00', fase: 'Final', quadra: 'Quadra 1', timeA: null, timeB: null },
  })
  assert.equal(r.precisaDeVoce.total, 0)
  assert.equal(r.proximoJogo?.campeonatoNome, 'Fuligem')
  assert.equal(r.proximoJogo?.fase, 'Final')
  assert.equal(contagemDoMenu(r.contadores.denunciasAbertas), null)
  assert.equal(contagemDoMenu(r.contadores.chamadosEsperando), null)
  assert.equal(contagemDoMenu(lerResumo(resumo).contadores.chamadosEsperando), '46')
})

test('a tendência desde ontem sobe ou desce, e some sem a contagem de ontem', () => {
  const r = lerResumo(resumo)
  assert.deepEqual(tendencia(r.contadores.denunciasAbertas), { texto: '+2 DESDE ONTEM', sobe: true })
  assert.deepEqual(tendencia(r.contadores.chamadosEsperando), { texto: '−3 DESDE ONTEM', sobe: false })
  assert.equal(tendencia(r.contadores.campeonatosNoAr), null)
  assert.equal(tendencia(r.contadores.postsNoAr), null)
})

test('Lançar abre o Organizar naquele jogo, e só jogo que passou da hora fica "sem resultado"', () => {
  assert.equal(linkDoOrganizar('k1', 'j1'), '/admin/campeonatos/k1/organizar?jogo=j1')
  assert.equal(linkDoOrganizar('k1'), '/admin/campeonatos/k1/organizar')
  const [ontem, hoje] = lerResumo(resumo).campeonatoDoDia?.jogos ?? []
  assert.equal(semResultado(ontem, AGORA), true)
  assert.equal(semResultado(hoje, AGORA), false)
  assert.equal(etiquetaDoItem('NO_FEED').rotulo, 'NO FEED')
  assert.equal(etiquetaDoItem('CONTESTACAO').rotulo, 'CONTESTAÇÃO')
})

test('os tempos do painel em Brasília: há quanto espera, prazo que vence e hora do jogo', () => {
  assert.equal(haQuanto('2026-12-07T19:00:00-03:00', AGORA), '19 H')
  assert.equal(haQuanto('2026-12-08T13:30:00-03:00', AGORA), '30 MIN')
  assert.equal(haQuanto('2026-12-05T10:00:00-03:00', AGORA), '3 DIAS')
  assert.equal(haQuanto('2026-12-07T10:00:00-03:00', AGORA), 'ONTEM')
  assert.equal(haQuanto('2026-12-09T23:59:00-03:00', AGORA), 'AMANHÃ')
  assert.equal(haQuantoFrase('2026-12-07T19:00:00-03:00', AGORA), 'há 19 h')
  assert.equal(quandoDoJogo('2026-12-07T20:00:00-03:00', AGORA), 'ONTEM 20H')
  assert.equal(quandoDoJogo('2026-12-08T16:00:00-03:00', AGORA), 'HOJE 16H')
  assert.equal(quandoDoJogo('2026-12-13T10:00:00-03:00', AGORA), 'DOM 13 DEZ 10H')
  assert.equal(quandoDoJogo(null, AGORA), 'SEM HORA')
  assert.equal(dataDoTopo(AGORA), 'TERÇA · 8 DEZ')
  assert.equal(saudacao(AGORA), 'Boa tarde')
  assert.equal(saudacao(new Date('2026-12-08T09:00:00-03:00')), 'Bom dia')
})

test('o reenviar do código conta até poder pedir de novo', () => {
  assert.equal(segundosAte('2026-12-08T14:00:42-03:00', AGORA), 42)
  assert.equal(segundosAte('2026-12-08T13:59:00-03:00', AGORA), 0)
  assert.equal(segundosAte(null, AGORA), 0)
  assert.equal(contagem(42), '0:42')
  assert.equal(contagem(60), '1:00')
})

test('a busca do topo separa campeonatos, pessoas e chamados, e "Ver os N resultados" abre a tela de quem tem mais', () => {
  const achados = lerAchados({
    campeonatos: [{ id: 'k1', nome: 'Fuligem', situacao: 'EM_ANDAMENTO', localNome: 'Arena Norte' }, { nome: 'sem id' }],
    pessoas: [{ userId: 'u1', nome: 'Fulvio Andrade', arroba: 'fuli', fotoUrl: 'javascript:x', situacao: 'ATIVA' }],
    chamados: [{ id: 'c1', numero: 482, texto: 'Meu time', arroba: 'caio' }],
    total: 6,
  })
  assert.equal(achados.campeonatos.length, 1)
  assert.equal(achados.pessoas[0].fotoUrl, null)
  assert.equal(achados.chamados[0].numero, 482)
  assert.equal(achados.total, 6)
  assert.equal(telaDeTodos(achados, ' fuli '), '/admin/contas?busca=fuli')
  assert.equal(
    telaDeTodos({ ...achados, campeonatos: [...achados.campeonatos, ...achados.campeonatos] }, 'fu'),
    '/admin/campeonatos?busca=fu',
  )
  assert.equal(lerAchados('lixo').total, 0)
})

test('a busca de contas só vai ao servidor com 2 letras ou mais e lê a situação de cada conta', () => {
  assert.equal(buscaValida('r'), false)
  assert.equal(buscaValida(' ra '), true)
  const pessoas = lerPessoas([
    { userId: 'u1', nome: 'Rafa Lima', arroba: 'rafalima', situacao: 'SUSPENSA' },
    { userId: 'u2', nome: null, arroba: null, situacao: 'BANIDA' },
    { userId: 'u3', situacao: 'ESTRANHA' },
    { nome: 'sem id' },
  ])
  assert.deepEqual(pessoas.map((p) => p.situacao), ['SUSPENSA', 'BANIDA', 'ATIVA'])
})
