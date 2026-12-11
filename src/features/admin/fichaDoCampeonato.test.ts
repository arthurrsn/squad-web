import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  conferenciaDaPublicacao,
  contaDosGrupos,
  corpoDoPremio,
  corpoDosDados,
  errosDasDatas,
  faltaParaPublicar,
  FORM_NOVO,
  formDosDados,
  lerFicha,
  oQueMudou,
  paraOCampo,
  pecasEmTexto,
} from './fichaDoCampeonato.ts'

const corpo = {
  id: 'k1',
  situacao: 'RASCUNHO',
  dados: {
    nome: 'Fuligem', edicao: '2ª edição', esporte: 'FUTEBOL', localNome: 'Arena Norte', endereco: 'Rua A, 1', latitude: -25.4,
    longitude: -49.2, inscricoesAte: '2026-10-05T23:59:00-03:00', comecaEm: '2026-10-10T00:00:00-03:00', terminaEm: null,
    formato: 'GRUPOS_E_MATA_MATA', maxTimes: 8, grupos: { tamanho: 4, passam: 2 }, raioKm: 15, sorteadoEm: null,
  },
  arte: { arteChave: null },
  premio: { titulo: '1º lugar', quando: 'NA_FINAL', premios: [{ colocacao: 'VICE', kitId: 'kit2', kitNome: 'Prata', pecas: ['CAPA', 'MOLDURA'] }] },
  feed: { momentos: [{ tipo: 'ANUNCIO', ligado: true }] },
  pendentes: 3,
}

test('rascunho: a faixa "Para publicar falta" diz o que falta e o que já está pronto', () => {
  const f = lerFicha(corpo)
  assert.ok(f)
  assert.deepEqual(faltaParaPublicar(f), ['DATAS', 'ARTE', 'KIT_CAMPEAO'])
  assert.deepEqual(faltaParaPublicar({ ...f, dados: { ...f.dados, latitude: null } }), ['DATAS', 'ARTE', 'KIT_CAMPEAO', 'DADOS'])
})

test('publicar confere o que vai para o app', () => {
  const f = lerFicha(corpo)
  assert.ok(f)
  const c = conferenciaDaPublicacao(f, { ANUNCIO: 'Anúncio' })
  assert.deepEqual(c.map((x) => x.ok), [false, false, false, true])
  assert.equal(c[0].titulo, 'Falta: datas')
  assert.equal(c[2].titulo, 'Falta o kit do campeão')
  assert.equal(c[3].titulo, '1 momento do feed ligado')
  assert.equal(c[3].detalhe, 'Anúncio')
})

test('Dados: a conta dos grupos é conferida enquanto digita', () => {
  assert.deepEqual(contaDosGrupos('8', '4', '2'), { erro: null, texto: '2 grupos de 4 → semifinal com 4 times.' })
  assert.deepEqual(contaDosGrupos('16', '4', '2'), { erro: null, texto: '4 grupos de 4 → quartas com 8 times.' })
  assert.equal(contaDosGrupos('10', '4', '2').erro, '10 times não fecham em grupos de 4. Use 8, 16 ou 32, ou mude o tamanho do grupo.')
  assert.equal(contaDosGrupos('8', '4', '4').erro, 'Passam menos times do que cada grupo tem.')
})

test('Dados: as datas na ordem certa; no rascunho a data que falta não trava', () => {
  assert.deepEqual(errosDasDatas({ inscricoesAte: '', comecaEm: '', terminaEm: '' }, true), {})
  assert.deepEqual(Object.keys(errosDasDatas({ inscricoesAte: '', comecaEm: '', terminaEm: '' }, false)), ['inscricoesAte', 'comecaEm'])
  assert.equal(
    errosDasDatas({ inscricoesAte: '2026-10-12', comecaEm: '2026-10-10', terminaEm: '2026-10-20' }, true).inscricoesAte,
    'As inscrições fecham antes de o campeonato começar.',
  )
  assert.equal(errosDasDatas({ inscricoesAte: '', comecaEm: '2026-10-10', terminaEm: '2026-10-01' }, true).comecaEm, 'O fim tem que ser depois do começo.')
})

test('Dados: o formulário vai para a API com as datas no fuso de Brasília e a data intacta volta como veio', () => {
  const f = lerFicha(corpo)
  assert.ok(f)
  const form = formDosDados(f.dados)
  assert.equal(form.edicao, '2ª edição')
  assert.equal(paraOCampo('2026-10-06T02:59:00Z', false), '2026-10-05T23:59')
  const b = corpoDosDados({ ...form, terminaEm: '2026-10-20' }, f.dados)
  assert.equal(b.inscricoesAte, '2026-10-05T23:59:00-03:00')
  assert.equal(b.terminaEm, '2026-10-20T23:59:00-03:00')
  assert.deepEqual(b.grupos, { tamanho: 4, passam: 2 })
  assert.equal(corpoDosDados({ ...FORM_NOVO, formato: 'MATA_MATA' }, null).grupos, null)
})

test('Sair sem salvar: diz o que mudou', () => {
  assert.deepEqual(oQueMudou(FORM_NOVO, { ...FORM_NOVO, nome: 'X', comecaEm: '2026-10-10', terminaEm: '2026-10-20' }), ['o nome', 'as datas'])
  assert.deepEqual(oQueMudou(FORM_NOVO, FORM_NOVO), [])
})

test('Prêmio: as peças em texto e o corpo com um kit por colocação', () => {
  assert.equal(pecasEmTexto(['MOLDURA', 'CAPA', 'PALETA', 'SELO']), 'Capa, moldura, selo e cores')
  assert.equal(pecasEmTexto([]), 'Sem peças ainda')
  const f = lerFicha(corpo)
  assert.ok(f)
  assert.equal(f.premio.premios[0].kitNome, 'Prata')
  assert.deepEqual(f.premio.vitrine, { arte: 'CAMPEONATO', arteChave: null, arteUrl: null, cor: null, corFundo: null, fundo: 'DEGRADE' })
  assert.deepEqual(corpoDoPremio(' 1º lugar · Fuligem ', 'DEPOIS_DE_REVISAR', f.premio.premios, f.premio.vitrine), {
    titulo: '1º lugar · Fuligem',
    quando: 'DEPOIS_DE_REVISAR',
    premios: [{ colocacao: 'VICE', kitId: 'kit2' }],
    vitrine: { arte: 'CAMPEONATO', arteChave: null, cor: null, corFundo: null, fundo: 'DEGRADE' },
  })
})

test('Prêmio: o card da vitrine lido da API e mandado de volta', () => {
  const f = lerFicha({ ...corpo, premio: { ...corpo.premio, vitrine: { arte: 'ARQUIVO', arteChave: 'artes/campeonato_vitrine/a.png', arteUrl: 'https://cdn.squad/a.png', cor: '#ffc34d', corFundo: 'x', fundo: 'FOTO' } } })
  assert.ok(f)
  assert.equal(f.premio.vitrine.cor, '#FFC34D')
  assert.equal(f.premio.vitrine.corFundo, null, 'cor inválida vira a do cartaz')
  const card = corpoDoPremio('', 'NA_FINAL', [], { ...f.premio.vitrine, arte: 'TROFEU' }).vitrine
  assert.equal(card.arteChave, null, 'a chave só vai com Outra arte')
  const semChave = lerFicha({ ...corpo, premio: { vitrine: { arte: 'ARQUIVO' } } })
  assert.equal(semChave?.premio.vitrine.arte, 'CAMPEONATO', 'Outra arte sem arquivo não quebra a tela')
})

test('a ficha com formato inesperado não quebra a tela', () => {
  assert.equal(lerFicha({ id: 'k1', situacao: 'OUTRA' }), null)
  const f = lerFicha({ id: 'k1', situacao: 'INSCRICOES', dados: { esporte: 'BEACH' }, premio: { premios: [{ colocacao: 'X', kitId: 'a' }] } })
  assert.ok(f)
  assert.equal(f.dados.esporte, 'FUTEBOL')
  assert.deepEqual(f.premio.premios, [])
  assert.equal(f.momentos.length, 5)
})

test('red team: arrastar o pino só para o lado (muda só a longitude) conta como alteração não salva', () => {
  const antes = { ...FORM_NOVO, endereco: 'Rua A, 10', latitude: -25.4284, longitude: -49.2733 }
  const agora = { ...antes, longitude: -49.2729 }
  assert.deepEqual(oQueMudou(antes, agora), ['o pino'])
})
