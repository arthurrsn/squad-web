import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ApiError } from '../../core/api/http.ts'
import {
  ABAS,
  brilhoDaBorda,
  fundoDe,
  lerDegrade,
  textoSobreDegrade,
  chaveDaArte,
  contagemDaAba,
  rotuloDaContagem,
  CORES_DA_BORDA,
  CORES_DO_BOTAO,
  erroDaArte,
  etiquetaDoPost,
  faixaDaPagina,
  filtrarPartidas,
  lerHex,
  lerPagina,
  lerPartidas,
  numerosDoPost,
  paginaNoNovoTamanho,
  paginasVisiveis,
  periodoDoPost,
  publicoDoPost,
  tamanhoDaPagina,
  textoSobre,
  totalDePaginas,
} from './posts.ts'
import { errosDoServidor, formDoPost, formVazio, montarCorpo, type Form } from './corpoDoPost.ts'
import { nomeDaTela, rotaDoAdmin } from './rotas.ts'

const AGORA = new Date('2026-12-08T14:00:00-03:00')
const ARTE = 'https://fotos.squad/squad/artes/post/0b8e6f4e-4c1b-4a0e-9d55-2f0f6f5d2a11.png'

const corpo = {
  itens: [
    {
      id: 'p1',
      titulo: 'Saiu o Fuligem',
      arteUrl: ARTE,
      texto: 'O Fuligem é o campeonato oficial',
      corDaBorda: '#FF6A1A',
      botao: { texto: 'Ver campeonato', cor: '#FBBF24', degrade: null, destino: { tipo: 'CAMPEONATO', id: 'k1' } },
      quemVe: { tipo: 'ESPORTE', esporte: 'FUTEBOL', cidade: null, latitude: null, longitude: null },
      inicio: '2026-10-01T00:00:00-03:00',
      fim: '2026-12-14T23:59:59-03:00',
      situacao: 'NO_AR',
      vistos: 4312,
      toques: 688,
      origem: 'EQUIPE',
    },
    {
      id: 'p2',
      titulo: 'Boas-vindas à Squad',
      arteUrl: 'javascript:alert(1)',
      texto: null,
      corDaBorda: 'roxo',
      botao: { texto: 'Bora', destino: { tipo: 'TELA', tela: 'NAO_EXISTE' } },
      quemVe: { tipo: 'NOVAS_CONTAS' },
      inicio: '2026-01-01T00:00:00-03:00',
      fim: null,
      situacao: 'NO_AR',
      vistos: 22410,
      toques: 0,
      origem: 'CAMPEONATO',
    },
    { id: 'p3', titulo: 'Sem situação' },
    null,
  ],
  total: 100,
  pagina: 1,
  tamanho: 10,
  porSituacao: { RASCUNHO: 5, AGENDADO: 3, NO_AR: 12, TERMINADO: 80 },
}

test('a lista lê título, público, período, visto, toques e situação, e descarta o que não confere', () => {
  const p = lerPagina(corpo)
  assert.equal(p.itens.length, 2)
  const [a, b] = p.itens
  assert.equal(a.titulo, 'Saiu o Fuligem')
  assert.equal(publicoDoPost(a.quemVe), 'Futebol')
  assert.equal(periodoDoPost(a.inicio, a.fim, AGORA), '1 out a 14 dez')
  assert.deepEqual(numerosDoPost(a), { vistos: '4.312', toques: '688' })
  assert.deepEqual(etiquetaDoPost(a, AGORA), { texto: 'NO AR', classe: 'vd' })
  // URL que não é http(s), cor fora de #RRGGBB e destino desconhecido não passam.
  assert.equal(b.arteUrl, null)
  assert.equal(b.corDaBorda, null)
  assert.equal(b.botao, null)
  assert.equal(b.origem, 'CAMPEONATO')
  assert.equal(publicoDoPost(b.quemVe), 'Quem acabou de criar conta')
  assert.equal(periodoDoPost(b.inicio, b.fim, AGORA), 'sempre')
  assert.deepEqual(etiquetaDoPost(b, AGORA), { texto: 'NO AR · FIXO', classe: 'vd' })
  assert.deepEqual(numerosDoPost(b), { vistos: '22.410', toques: '—' })
})

test('resposta quebrada vira lista vazia, sem derrubar a tela', () => {
  for (const ruim of [null, 'x', { itens: 'x' }, []]) {
    const p = lerPagina(ruim)
    assert.deepEqual(p.itens, [])
    assert.equal(contagemDaAba(p.porSituacao, null), 0)
  }
})

test('as abas seguem o desenho e contam por situação; Todos é a soma', () => {
  const p = lerPagina(corpo)
  assert.deepEqual(ABAS.map((a) => a.rotulo), ['No ar', 'Agendados', 'Rascunhos', 'Terminados', 'Todos'])
  assert.deepEqual(ABAS.map((a) => contagemDaAba(p.porSituacao, a.situacao)), [12, 3, 5, 80, 100])
})

test('com mais de 10 mil terminados, Terminados e Todos viram "mais de" e a faixa também', () => {
  const p = lerPagina({ ...corpo, porSituacao: { NO_AR: 12, AGENDADO: 3, RASCUNHO: 5, TERMINADO: 10000 }, total: 10020, aproximado: true })
  assert.equal(p.aproximado, true)
  assert.deepEqual(ABAS.map((a) => rotuloDaContagem(p, a.situacao)), ['12', '3', '5', '10.000+', '10.020+'])
  assert.equal(faixaDaPagina(1, 10, 10020, true), '1–10 de mais de 10.020')
  const exato = lerPagina(corpo)
  assert.equal(exato.aproximado, false)
  assert.deepEqual(ABAS.map((a) => rotuloDaContagem(exato, a.situacao)), ['12', '3', '5', '80', '100'])
})

test('situação: termina hoje ou amanhã em amarelo; agendado, rascunho e terminado', () => {
  assert.deepEqual(etiquetaDoPost({ situacao: 'NO_AR', fim: '2026-12-09T23:59:59-03:00' }, AGORA), { texto: 'TERMINA AMANHÃ', classe: 'am' })
  assert.deepEqual(etiquetaDoPost({ situacao: 'NO_AR', fim: '2026-12-08T23:59:59-03:00' }, AGORA), { texto: 'TERMINA HOJE', classe: 'am' })
  assert.equal(etiquetaDoPost({ situacao: 'AGENDADO', fim: null }, AGORA).texto, 'AGENDADO')
  assert.equal(etiquetaDoPost({ situacao: 'RASCUNHO', fim: null }, AGORA).texto, 'RASCUNHO')
  assert.equal(etiquetaDoPost({ situacao: 'TERMINADO', fim: null }, AGORA).texto, 'TERMINADO')
})

test('período: mesmo mês, sem início, começando no futuro', () => {
  assert.equal(periodoDoPost('2026-12-01T00:00:00-03:00', '2026-12-08T23:59:59-03:00', AGORA), '1 a 8 dez')
  assert.equal(periodoDoPost('2026-12-05T00:00:00-03:00', '2027-01-10T23:59:59-03:00', AGORA), '5 dez a 10 jan')
  assert.equal(periodoDoPost(null, null, AGORA), '—')
  assert.equal(periodoDoPost('2026-12-15T00:00:00-03:00', null, AGORA), 'a partir de 15 dez')
})

test('visto e toques só contam depois de entrar no ar', () => {
  const [a] = lerPagina(corpo).itens
  assert.deepEqual(numerosDoPost({ ...a, situacao: 'AGENDADO' }), { vistos: '—', toques: '—' })
  assert.deepEqual(numerosDoPost({ ...a, situacao: 'RASCUNHO' }), { vistos: '—', toques: '—' })
})

test('página menor em tela menor: 10 no desktop, 8 no tablet, 5 no celular', () => {
  assert.equal(tamanhoDaPagina(1440), 10)
  assert.equal(tamanhoDaPagina(1100), 8)
  assert.equal(tamanhoDaPagina(820), 8)
  assert.equal(tamanhoDaPagina(760), 5)
  assert.equal(tamanhoDaPagina(390), 5)
  // Ao trocar de tamanho, a página mostra o mesmo primeiro post.
  assert.equal(paginaNoNovoTamanho(3, 10, 5), 5)
  assert.equal(paginaNoNovoTamanho(5, 5, 10), 3)
  assert.equal(paginaNoNovoTamanho(1, 10, 8), 1)
})

test('paginação: "1 2 3 … 10" no desktop e "Página 1 de 20" no celular', () => {
  assert.deepEqual(paginasVisiveis(1, 10), [1, 2, 3, '…', 10])
  assert.deepEqual(paginasVisiveis(5, 10), [1, '…', 4, 5, 6, '…', 10])
  assert.deepEqual(paginasVisiveis(10, 10), [1, '…', 8, 9, 10])
  assert.deepEqual(paginasVisiveis(1, 1), [1])
  assert.equal(totalDePaginas(100, 5), 20)
  assert.equal(totalDePaginas(0, 10), 1)
  assert.equal(faixaDaPagina(1, 10, 100), '1–10 de 100')
  assert.equal(faixaDaPagina(13, 8, 100), '97–100 de 100')
})

const preenchido = (): Form => ({
  ...formVazio(),
  titulo: '  Saiu o Fuligem ',
  arteChave: 'artes/post/a.png',
  texto: ' O Fuligem é o campeonato oficial. ',
  inicio: '2026-12-08',
  fim: '2026-12-15',
})

test('novo post começa pelo título: rascunho só precisa dele', () => {
  const sem = montarCorpo(formVazio(), false)
  assert.ok('erros' in sem)
  assert.equal(sem.erros.titulo, 'Dê um título ao post.')
  const so = montarCorpo({ ...formVazio(), titulo: 'Ranking de dezembro' }, false)
  assert.ok('corpo' in so)
  assert.equal(so.corpo.publicar, false)
  assert.equal(so.corpo.arteChave, null)
  assert.equal(so.corpo.inicio, null)
})

test('publicar pede imagem, descrição e início', () => {
  const r = montarCorpo({ ...formVazio(), titulo: 'x' }, true)
  assert.ok('erros' in r)
  assert.deepEqual(Object.keys(r.erros).sort(), ['arteChave', 'inicio', 'texto'])
})

test('o corpo leva arte, texto, cor da borda, período em Brasília e público', () => {
  const r = montarCorpo({ ...preenchido(), corDaBorda: '#111111', publico: 'ESPORTE', esporte: 'VOLEI' }, true)
  assert.ok('corpo' in r)
  assert.deepEqual(r.corpo, {
    titulo: 'Saiu o Fuligem',
    arteChave: 'artes/post/a.png',
    texto: 'O Fuligem é o campeonato oficial.',
    corDaBorda: '#111111',
    degradeDaBorda: null,
    botao: null,
    quemVe: { tipo: 'ESPORTE', esporte: 'VOLEI', cidade: null, latitude: null, longitude: null },
    inicio: '2026-12-08T00:00:00-03:00',
    fim: '2026-12-15T23:59:59-03:00',
    publicar: true,
  })
  const fixo = montarCorpo({ ...preenchido(), fim: '' }, true)
  assert.ok('corpo' in fixo)
  assert.equal(fixo.corpo.fim, null)
  const invertido = montarCorpo({ ...preenchido(), fim: '2026-12-01' }, true)
  assert.ok('erros' in invertido)
  assert.equal(invertido.erros.fim, 'O fim precisa ser depois do início.')
})

test('público: um esporte pede o esporte; uma cidade pede o nome e o ponto no mapa', () => {
  const esporte = montarCorpo({ ...preenchido(), publico: 'ESPORTE' }, true)
  assert.ok('erros' in esporte)
  assert.equal(esporte.erros['quemVe.esporte'], 'Escolha o esporte.')
  const semPonto = montarCorpo({ ...preenchido(), publico: 'CIDADE', cidade: 'Curitiba', coordenada: 'perto' }, true)
  assert.ok('erros' in semPonto)
  assert.ok(semPonto.erros['quemVe.cidade'])
  const cidade = montarCorpo({ ...preenchido(), publico: 'CIDADE', cidade: ' Curitiba ', coordenada: '-25.4284, -49.2733' }, true)
  assert.ok('corpo' in cidade)
  assert.deepEqual(cidade.corpo.quemVe, { tipo: 'CIDADE', esporte: null, cidade: 'Curitiba', latitude: -25.4284, longitude: -49.2733 })
  const beach = montarCorpo({ ...preenchido(), publico: 'ESPORTE', esporte: 'BEACH_TENNIS' }, true)
  assert.ok('corpo' in beach)
  assert.equal(beach.corpo.quemVe.esporte, 'BEACH_TENNIS')
  const novas = montarCorpo({ ...preenchido(), publico: 'NOVAS_CONTAS', esporte: 'FUTEBOL' }, true)
  assert.ok('corpo' in novas)
  assert.equal(novas.corpo.quemVe.esporte, null)
})

test('botão opcional: texto, cor e destino (partida, campeonato ou tela)', () => {
  const desligado = montarCorpo({ ...preenchido(), comBotao: false, botaoTexto: 'x', destinoId: 'k1' }, true)
  assert.ok('corpo' in desligado)
  assert.equal(desligado.corpo.botao, null)
  const semDestino = montarCorpo({ ...preenchido(), comBotao: true, botaoTexto: 'Ver' }, true)
  assert.ok('erros' in semDestino)
  assert.equal(semDestino.erros['botao.destino'], 'Escolha para onde o botão leva.')
  const camp = montarCorpo({ ...preenchido(), comBotao: true, botaoTexto: ' Ver campeonato ', botaoCor: '#FBBF24', destinoTipo: 'CAMPEONATO', destinoId: 'k1' }, true)
  assert.ok('corpo' in camp)
  assert.deepEqual(camp.corpo.botao, { texto: 'Ver campeonato', cor: '#FBBF24', degrade: null, destino: { tipo: 'CAMPEONATO', id: 'k1' } })
  const partida = montarCorpo({ ...preenchido(), comBotao: true, botaoTexto: 'Entrar', destinoTipo: 'PARTIDA', destinoId: 'm1' }, true)
  assert.ok('corpo' in partida)
  assert.deepEqual(partida.corpo.botao?.destino, { tipo: 'PARTIDA', id: 'm1' })
  const tela = montarCorpo({ ...preenchido(), comBotao: true, botaoTexto: 'Abrir', destinoTipo: 'TELA', tela: 'AJUDA' }, true)
  assert.ok('corpo' in tela)
  assert.deepEqual(tela.corpo.botao, { texto: 'Abrir', cor: null, degrade: null, destino: { tipo: 'TELA', tela: 'AJUDA' } })
})

test('editar: o formulário volta com o que o post tem, e a chave da arte sai da URL', () => {
  const [a] = lerPagina(corpo).itens
  const f = formDoPost(a)
  assert.equal(f.titulo, 'Saiu o Fuligem')
  assert.equal(f.arteChave, 'artes/post/0b8e6f4e-4c1b-4a0e-9d55-2f0f6f5d2a11.png')
  assert.equal(f.inicio, '2026-10-01')
  assert.equal(f.fim, '2026-12-14')
  assert.equal(f.comBotao, true)
  assert.equal(f.destinoTipo, 'CAMPEONATO')
  assert.equal(f.destinoId, 'k1')
  assert.equal(f.publico, 'ESPORTE')
  const r = montarCorpo(f, true)
  assert.ok('corpo' in r)
  assert.equal(r.corpo.inicio, '2026-10-01T00:00:00-03:00')
  assert.equal(r.corpo.fim, '2026-12-14T23:59:59-03:00')
  // Arte de outro uso (campeonato) ou URL estranha não vira chave de post.
  assert.equal(chaveDaArte('https://fotos.squad/squad/artes/campeonato/x.png'), null)
  assert.equal(chaveDaArte('https://fotos.squad/artes/post/../../x.png'), null)
  assert.equal(chaveDaArte(null), null)
})

test('cores: as da marca como atalho e qualquer #RRGGBB pelo campo hex', () => {
  assert.equal(CORES_DA_BORDA.length, 6)
  assert.equal(CORES_DO_BOTAO[0].cor, '#22C55E')
  assert.equal(lerHex('ff6a1a'), '#FF6A1A')
  assert.equal(lerHex(' #000000 '), '#000000')
  assert.equal(lerHex('#12345'), null)
  assert.equal(lerHex('roxo'), null)
})

test('o texto do botão na prévia fica escuro ou claro sozinho', () => {
  assert.equal(textoSobre('#FBBF24'), '#0E0F0C')
  assert.equal(textoSobre('#22C55E'), '#0E0F0C')
  assert.equal(textoSobre('#111111'), '#FFFFFF')
  assert.equal(textoSobre('#A855F7'), '#0E0F0C')
  assert.equal(textoSobre('#1D4ED8'), '#FFFFFF')
})

test('arte: só JPG ou PNG até 4 MB', () => {
  assert.equal(erroDaArte({ type: 'image/png', size: 4_000_000 }), null)
  assert.equal(erroDaArte({ type: 'image/gif', size: 10 }), 'Use uma imagem JPG ou PNG.')
  assert.ok(erroDaArte({ type: 'image/jpeg', size: 4_000_001 }))
})

test('erros do servidor vão para o campo certo', () => {
  const e = new ApiError(400, { codigo: 'DESTINO_INVALIDO', mensagem: 'Escolha para onde o botão leva.', campos: { 'botao.destino': 'Escolha para onde o botão leva.' } })
  assert.deepEqual(errosDoServidor(e), { 'botao.destino': 'Escolha para onde o botão leva.' })
  assert.deepEqual(errosDoServidor(new ApiError(500, null)), {})
  assert.deepEqual(errosDoServidor(new Error('x')), {})
})

test('destino: as partidas abertas são filtradas no navegador pelo nome, local ou esporte', () => {
  const partidas = lerPartidas([
    { id: 'm1', nome: 'Rachão dos Guri', esporte: 'FUTEBOL', localNome: 'Quadra do Zé', inicio: '2026-12-13T16:00:00-03:00' },
    { id: 'm2', nome: null, esporte: 'VOLEI', localNome: 'Praia Brava', inicio: '2026-12-14T09:00:00-03:00' },
    { id: null, nome: 'sem id' },
  ])
  assert.equal(partidas.length, 2)
  assert.equal(partidas[0].detalhe, 'Futebol · 13 dez · Quadra do Zé')
  assert.equal(partidas[1].nome, 'Praia Brava')
  assert.deepEqual(filtrarPartidas(partidas, 'racha').map((p) => p.id), ['m1'])
  assert.deepEqual(filtrarPartidas(partidas, 'volei').map((p) => p.id), ['m2'])
  assert.equal(filtrarPartidas(partidas, '').length, 2)
})

test('a rota /admin/posts-da-squad abre a tela de Posts da Squad', () => {
  assert.deepEqual(rotaDoAdmin('/admin/posts-da-squad'), { tela: 'posts-da-squad' })
  assert.equal(nomeDaTela('/admin/posts-da-squad'), 'Posts da Squad')
})

test('degradê: 2 a 5 cores e ângulo de 0 a 359; o resto vira cor lisa', () => {
  assert.deepEqual(lerDegrade({ angulo: 135, cores: ['#FF0000', '#00FF00'] }), { angulo: 135, cores: ['#FF0000', '#00FF00'] })
  assert.equal(lerDegrade({ angulo: 135, cores: ['#FF0000'] }), null)
  assert.equal(lerDegrade({ angulo: 360, cores: ['#FF0000', '#00FF00'] }), null)
  assert.equal(lerDegrade({ angulo: 10, cores: ['#1', '#2', '#3', '#4', '#5', '#6'] }), null)
  assert.equal(lerDegrade(null), null)
  assert.equal(fundoDe('#A855F7', null), '#A855F7')
  assert.equal(fundoDe('#A855F7', { angulo: 90, cores: ['#000000', '#FFFFFF'] }), 'linear-gradient(90deg, #000000, #FFFFFF)')
  assert.equal(brilhoDaBorda('#A855F7', { angulo: 90, cores: ['#000000', '#FFFFFF'] }).split(', ').length, 2)
})

test('texto do botão em degradê: o que lê melhor na pior cor', () => {
  assert.equal(textoSobreDegrade(['#FBBF24', '#F4F2EC']), '#0E0F0C')
  assert.equal(textoSobreDegrade(['#111111', '#3B0764']), '#FFFFFF')
})

test('o degradê vai no corpo da borda e do botão', () => {
  const f = {
    ...formVazio(),
    titulo: 'Degradê',
    degradeDaBorda: { angulo: 45, cores: ['#FF0000', '#0000FF'] },
    comBotao: true,
    botaoTexto: 'Ir',
    botaoDegrade: { angulo: 0, cores: ['#FBBF24', '#22C55E'] },
    destinoTipo: 'TELA' as const,
    tela: 'EXPLORAR' as const,
  }
  const r = montarCorpo(f, false)
  assert.ok('corpo' in r)
  assert.deepEqual(r.corpo.degradeDaBorda, f.degradeDaBorda)
  assert.deepEqual(r.corpo.botao?.degrade, f.botaoDegrade)
})