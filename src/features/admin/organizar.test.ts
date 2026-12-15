import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  corpoDoResultado,
  corpoDoWo,
  erroDoLancamento,
  jogoDaJanela,
  jogosSemMarcacao,
  lancamentoDoPlacar,
  lerDetalhe,
  lerElenco,
  lerPendencias,
  lerPrevia,
  MOTIVOS_DA_RECUSA,
  oQueACorrecaoMuda,
  pedePenaltis,
  placarDoWo,
  rodadasDoMataMata,
  situacaoDoTime,
  textoDoPlacar,
  vencedor,
} from './organizar.ts'

const time = (id: string, nome: string, grupo: string | null = 'A') => ({ id, nome, cor: 'VERDE', grupo, jogadores: 9, inscricao: 'CONFIRMADO', responsavel: { arroba: `r${id}` } })
const detalhe = lerDetalhe({
  esporte: 'FUTEBOL',
  classificadosPorGrupo: 2,
  sorteadoEm: '2026-10-11T12:00:00Z',
  times: [time('t1', 'Fuligem'), time('t2', 'Várzea'), time('t3', 'Leões'), time('t4', 'Areia'), { id: 't5', nome: 'Novo', inscricao: 'PEDIDO' }],
  jogos: [
    { id: 'g1', fase: 'GRUPOS', grupo: 'A', rodada: 1, ordem: 1, timeA: 't1', timeB: 't2', placarA: 2, placarB: 1 },
    { id: 's1', fase: 'MATA_MATA', rodada: 2, ordem: 1, timeA: 't1', timeB: 't3', placarA: 1, placarB: 1, penaltisA: 4, penaltisB: 3 },
    { id: 's2', fase: 'MATA_MATA', rodada: 2, ordem: 2, timeA: 't2', timeB: 't4', inicio: '2026-10-20T12:00:00Z' },
    { id: 'f1', fase: 'MATA_MATA', rodada: 3, ordem: 1, timeA: 't1', timeB: null },
  ],
  classificacao: [{ grupo: 'A', linhas: [{ posicao: 1, timeId: 't1', pontos: 3, jogos: 1, saldo: 1 }] }],
})

test('Agora: pedidos com o aviso de elenco abaixo do mínimo, quadro do sorteio e jogos', () => {
  const p = lerPendencias({
    inscricoes: [{ timeId: 't5', nome: 'Novo', pessoas: 4, elencoAbaixoDoMinimo: true, responsavel: { arroba: 'ana' } }, { nome: 'sem id' }],
    jogosSemResultado: [{ jogoId: 's2', fase: 'MATA_MATA', timeA: { id: 't2', nome: 'Várzea' }, timeB: { id: 't4', nome: 'Areia' } }],
    lancadosHaPouco: [],
    sorteio: { inscritos: 7, maxTimes: 8, liberado: false },
  })
  assert.equal(p.inscricoes.length, 1)
  assert.equal(p.inscricoes[0].elencoAbaixoDoMinimo, true)
  assert.deepEqual(p.sorteio, { inscritos: 7, maxTimes: 8, inscricoesAte: null, liberado: false })
  assert.equal(p.jogosSemResultado[0].timeB.nome, 'Areia')
})

test('Fazer sorteio: a prévia traz a semente que o Confirmar manda de volta', () => {
  assert.deepEqual(lerPrevia({ semente: 42, grupos: [{ nome: 'A', times: [{ id: 't1', nome: 'Fuligem', cor: 'ROXO' }] }] }), {
    semente: 42,
    grupos: [{ nome: 'A', times: [{ id: 't1', nome: 'Fuligem', cor: 'ROXO' }] }],
  })
  assert.equal(lerPrevia({ grupos: [] }), null)
})

test('Lançar resultado: pênaltis só no mata-mata empatado, e quem passa', () => {
  const empate = { placarA: '1', placarB: '1', penaltisA: '', penaltisB: '' }
  assert.equal(pedePenaltis(empate, true), true)
  assert.equal(pedePenaltis(empate, false), false)
  assert.equal(erroDoLancamento(empate, true), 'Empate no mata-mata: preencha os pênaltis.')
  assert.equal(erroDoLancamento({ ...empate, penaltisA: '3', penaltisB: '3' }, true), 'Os pênaltis não podem empatar.')
  assert.equal(vencedor({ ...empate, penaltisA: '5', penaltisB: '4' }, true), 'A')
  assert.deepEqual(corpoDoResultado({ placarA: '2', placarB: '0', penaltisA: '9', penaltisB: '1' }, true, { nota: ' ' }), {
    placarA: 2, placarB: 0, penaltisA: null, penaltisB: null, wo: null, nota: null, motivo: null,
  })
  const j = jogoDaJanela('s2', detalhe)
  assert.equal(j?.fase, 'Semifinal')
  assert.equal(j?.proxima, 'a final')
  assert.equal(j?.mataMata, true)
  assert.equal(jogoDaJanela('f1', detalhe), null)
})

test('Recusar pede o motivo; W.O. mostra o placar do regulamento e manda quem venceu', () => {
  assert.deepEqual(MOTIVOS_DA_RECUSA.map((m) => m.valor), ['CHEIO', 'ELENCO_INCOMPLETO', 'REPETIDO', 'OUTRO'])
  assert.equal(placarDoWo('FUTEBOL'), 3)
  assert.equal(placarDoWo('VOLEI'), 2)
  assert.deepEqual(corpoDoWo('B', ''), { placarA: null, placarB: null, penaltisA: null, penaltisB: null, wo: 'B', nota: null, motivo: null })
  assert.equal(textoDoPlacar({ placarA: 0, placarB: 3, penaltisA: null, penaltisB: null, wo: 'B' }, 'Fuligem', 'Várzea'), 'W.O. · Fuligem faltou')
})

test('Corrigir mostra o que muda na tabela e na chave', () => {
  const antes = { placarA: 2, placarB: 1, penaltisA: null, penaltisB: null, wo: null }
  assert.deepEqual(lancamentoDoPlacar(antes), { placarA: '2', placarB: '1', penaltisA: '', penaltisB: '' })
  assert.deepEqual(oQueACorrecaoMuda(antes, { placarA: '1', placarB: '2', penaltisA: '', penaltisB: '' }, false, { a: 'Fuligem', b: 'Várzea' }, 'A'), [
    'Grupo A: os três pontos vão para Várzea',
    'Os dois elencos recebem uma novidade',
  ])
  assert.deepEqual(oQueACorrecaoMuda(antes, { placarA: '0', placarB: '1', penaltisA: '', penaltisB: '' }, true, { a: 'Fuligem', b: 'Várzea' }, null)[0], 'Quem passa muda: Várzea segue no lugar de Fuligem')
})

test('Jogos por fase, com aviso do jogo sem hora ou quadra; a chave nomeia cada rodada', () => {
  assert.deepEqual(rodadasDoMataMata(detalhe.jogos).map((r) => r.nome), ['Semifinal', 'Final'])
  assert.deepEqual(jogosSemMarcacao(detalhe.jogos).map((j) => j.id), ['s2', 'f1'])
})

test('Times: situação de cada time e o elenco', () => {
  const t = (id: string) => detalhe.times.find((x) => x.id === id)
  assert.equal(detalhe.times.length, 5)
  assert.equal(situacaoDoTime(t('t5')!, detalhe).texto, 'PEDIDO')
  assert.equal(situacaoDoTime(t('t3')!, detalhe).texto, 'SAIU NA SEMIFINAL')
  assert.equal(situacaoDoTime(t('t1')!, detalhe).texto, 'NA FINAL')
  assert.equal(t('t1')?.responsavel, 'rt1')
  assert.deepEqual(lerElenco({ jogadoresDoElenco: [{ nome: 'Ana', sobrenome: 'Lima', arroba: 'ana', posicoes: ['GOLEIRO'] }, null] }), [
    { nome: 'Ana Lima', arroba: 'ana', posicoes: ['GOLEIRO'] },
  ])
})
