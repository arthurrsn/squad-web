import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ApiError } from '../../core/api/http.ts'
import {
  ABAS_DA_LISTA,
  contagemDaAba,
  datasDaLinha,
  ESPORTES,
  erroDaMensagemDoCancelamento,
  etiquetaDaSituacao,
  faltaDoErro,
  lerLista,
  nomeDaProximaEdicao,
  opcoesDoMenu,
  precisaDeVoce,
  premioDaLinha,
  timesDaLinha,
  tituloDaProximaEdicao,
  type ItemDaLista,
} from './campeonatos.ts'
import { tamanhoDaPagina } from './posts.ts'
import { linkDaAba, nomeDaTela, rotaDoAdmin } from './rotas.ts'

const item = (extra: Partial<ItemDaLista> = {}): ItemDaLista => ({
  id: 'c1', nome: 'Fuligem 2026', local: 'Arena Norte', esporte: 'FUTEBOL', situacao: 'INSCRICOES',
  comecaEm: '2026-01-10T13:00:00Z', terminaEm: '2026-02-22T13:00:00Z', times: 5, maxTimes: 12, arteUrl: null,
  inscricoes: 0, jogosSemResultado: 0, falta: [], kits: 3, entregueA: null, canceladoPorque: null, ...extra,
})

test('lista: as seis abas com contagem, e Todos soma as situações', () => {
  assert.deepEqual(ABAS_DA_LISTA.map((a) => a.rotulo), ['Rascunhos', 'Inscrições', 'Em andamento', 'Encerrados', 'Cancelados', 'Todos'])
  const lida = lerLista({
    itens: [{ id: 'c1', situacao: 'RASCUNHO', nome: 'Fuligem', faltaParaPublicar: ['ARTE', 'QUALQUER'], premio: { kits: 2 } }, { id: 'x' }],
    total: 1,
    porSituacao: { RASCUNHO: 2, INSCRICOES: 3, EM_ANDAMENTO: 1, ENCERRADO: 4, CANCELADO: 0 },
  })
  assert.equal(lida.itens.length, 1)
  assert.deepEqual(lida.itens[0].falta, ['ARTE'])
  assert.equal(lida.itens[0].arteUrl, null)
  assert.equal(contagemDaAba(lida.porSituacao, 'ENCERRADO'), 4)
  assert.equal(contagemDaAba(lida.porSituacao, null), 10)
})

test('lista: beach tennis é lido com a cor do design-lab; esporte desconhecido vira sem esporte', () => {
  const lida = lerLista({
    itens: [
      { id: 'c1', situacao: 'INSCRICOES', nome: 'Areia Fina', esporte: 'BEACH_TENNIS' },
      { id: 'c2', situacao: 'INSCRICOES', nome: 'Outro', esporte: 'TENIS_DE_MESA' },
    ],
    total: 2,
    porSituacao: { RASCUNHO: 0, INSCRICOES: 2, EM_ANDAMENTO: 0, ENCERRADO: 0, CANCELADO: 0 },
  })
  assert.equal(lida.itens[0].esporte, 'BEACH_TENNIS')
  assert.equal(lida.itens[1].esporte, null)
  assert.deepEqual(ESPORTES.find((e) => e.esporte === 'BEACH_TENNIS'), {
    esporte: 'BEACH_TENNIS', rotulo: 'Beach tennis', cor: 'var(--esporte-beach-tennis)',
  })
  assert.equal(ESPORTES.length, 4)
})

test('lista: página de 10 no desktop, 8 no tablet e 5 no celular', () => {
  assert.equal(tamanhoDaPagina(1400), 10)
  assert.equal(tamanhoDaPagina(900), 8)
  assert.equal(tamanhoDaPagina(390), 5)
})

test('lista: cada linha mostra datas, times, prêmio e situação', () => {
  assert.equal(datasDaLinha(item()), '10 jan a 22 fev')
  assert.equal(datasDaLinha(item({ comecaEm: null })), 'sem datas')
  assert.equal(timesDaLinha(item()), '5 de 12')
  assert.equal(timesDaLinha(item({ situacao: 'RASCUNHO' })), '— de 12')
  assert.deepEqual(premioDaLinha(item()), { texto: '3 kits', alerta: false })
  assert.deepEqual(premioDaLinha(item({ situacao: 'RASCUNHO', falta: ['KIT_CAMPEAO'] })), { texto: 'Falta o kit do campeão', alerta: true })
  assert.deepEqual(premioDaLinha(item({ situacao: 'ENCERRADO', entregueA: 34 })), { texto: 'Entregue a 34', alerta: false })
  assert.equal(etiquetaDaSituacao('EM_ANDAMENTO').texto, 'EM ANDAMENTO')
})

test('"Precisa de você": atalhos para Organizar, o que falta no rascunho, Nada no encerrado e o motivo no cancelado', () => {
  assert.deepEqual(precisaDeVoce(item({ inscricoes: 2, jogosSemResultado: 1 })), {
    tipo: 'atalhos',
    atalhos: [
      { texto: '2 inscrições', para: '/admin/campeonatos/c1/organizar' },
      { texto: '1 jogo sem resultado', para: '/admin/campeonatos/c1/organizar' },
    ],
  })
  assert.deepEqual(precisaDeVoce(item({ situacao: 'RASCUNHO', falta: ['DATAS', 'ARTE', 'KIT_CAMPEAO'] })), {
    tipo: 'falta',
    texto: 'Falta: datas, arte e kit do campeão',
  })
  assert.deepEqual(precisaDeVoce(item({ situacao: 'RASCUNHO' })), { tipo: 'pronto', texto: 'Pronto para publicar' })
  assert.deepEqual(precisaDeVoce(item({ situacao: 'ENCERRADO' })), { tipo: 'nada', texto: 'Nada' })
  assert.deepEqual(precisaDeVoce(item({ situacao: 'CANCELADO', canceladoPorque: 'TEMPO' })), { tipo: 'nada', texto: 'Cancelado: tempo ou chuva' })
})

test('publicar: o 409 FALTA_PARA_PUBLICAR diz o que falta', () => {
  const e = new ApiError(409, { codigo: 'FALTA_PARA_PUBLICAR', falta: ['DATAS', 'KIT_CAMPEAO', 'OUTRA'] })
  assert.deepEqual(faltaDoErro(e), ['DATAS', 'KIT_CAMPEAO'])
  assert.deepEqual(faltaDoErro(new Error('rede')), [])
})

test('menu da linha: Abrir, Ver no app, Duplicar e Cancelar só em inscrições ou em andamento', () => {
  const acoes = (s: ItemDaLista['situacao']) => opcoesDoMenu(s, true).map((o) => o.acao)
  assert.deepEqual(acoes('INSCRICOES'), ['abrir', 'ver-no-app', 'duplicar', 'cancelar'])
  assert.deepEqual(acoes('EM_ANDAMENTO'), ['abrir', 'ver-no-app', 'duplicar', 'cancelar'])
  assert.deepEqual(acoes('RASCUNHO'), ['abrir', 'ver-no-app', 'duplicar'])
  assert.deepEqual(acoes('ENCERRADO'), ['abrir', 'ver-no-app', 'duplicar'])
  assert.equal(opcoesDoMenu('INSCRICOES', true).find((o) => o.acao === 'cancelar')?.travada, false)
})

test('membro: Duplicar e Cancelar aparecem travados no menu', () => {
  const travadas = opcoesDoMenu('INSCRICOES', false).filter((o) => o.travada).map((o) => o.acao)
  assert.deepEqual(travadas, ['ver-no-app', 'duplicar', 'cancelar'])
})

test('duplicar: o nome da nova edição e o título do prêmio vêm preenchidos', () => {
  const agora = new Date('2026-12-09T12:00:00Z')
  assert.equal(nomeDaProximaEdicao('Fuligem 2026', agora), 'Fuligem 2027')
  assert.equal(nomeDaProximaEdicao('Copa da Areia', agora), 'Copa da Areia 2027')
  assert.equal(tituloDaProximaEdicao('Fuligem 2027'), '1º lugar · Fuligem 2027')
})

test('cancelar: a mensagem da novidade tem de 10 a 500 letras', () => {
  assert.equal(erroDaMensagemDoCancelamento('curta'), 'Escreva pelo menos 10 letras.')
  assert.equal(erroDaMensagemDoCancelamento('Choveu demais no fim de semana.'), null)
  assert.equal(erroDaMensagemDoCancelamento('a'.repeat(501)), 'Use até 500 letras.')
})

test('rotas: novo campeonato abre a aba Dados de um rascunho, e cada aba tem o seu caminho', () => {
  assert.deepEqual(rotaDoAdmin('/admin/campeonatos/novo'), { tela: 'campeonato', id: null, aba: 'dados', sub: 'agora', jogo: null })
  assert.deepEqual(rotaDoAdmin('/admin/campeonatos/k1'), { tela: 'campeonato', id: 'k1', aba: 'dados', sub: 'agora', jogo: null })
  assert.deepEqual(rotaDoAdmin('/admin/campeonatos/k1/organizar?jogo=j1'), { tela: 'campeonato', id: 'k1', aba: 'organizar', sub: 'agora', jogo: 'j1' })
  assert.deepEqual(rotaDoAdmin('/admin/campeonatos/k1/organizar/tabela'), { tela: 'campeonato', id: 'k1', aba: 'organizar', sub: 'tabela', jogo: null })
  assert.deepEqual(rotaDoAdmin('/admin/campeonatos?busca=fuligem'), { tela: 'campeonatos', busca: 'fuligem' })
  assert.deepEqual(rotaDoAdmin('/admin/campeonatos/k1/xyz'), { tela: 'outra', menu: null })
  assert.equal(linkDaAba('k1', 'dados'), '/admin/campeonatos/k1')
  assert.equal(linkDaAba('k1', 'arte'), '/admin/campeonatos/k1/arte')
  assert.equal(linkDaAba('k1', 'organizar', 'times'), '/admin/campeonatos/k1/organizar/times')
  assert.equal(nomeDaTela('/admin/campeonatos/k1/premio'), 'Campeonatos')
})
