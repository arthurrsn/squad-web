import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  ESPORTES, esportesDaTemporada, corDaLiga, esporteEmTexto, corpoDoPut, diaDoRegistro, doTexto, eloDosPontos, errosDeFormato, formatar, lerConfig, lerHistorico, mudancas,
  paraTexto, planoDoTexto, porSalvar, textosDaConfig, valorDoRegistro,
} from './liga.ts'
import { ITENS_DO_MENU } from './menu.ts'
import { nomeDaTela, rotaDoAdmin } from './rotas.ts'
import { lerCastigos } from './contestacoes.ts'
import { lerFila } from './suspeitas.ts'

test('Liga e temporada oferecem beach tennis com a configuração do painel', () => {
  assert.equal(esportesDaTemporada, 'futebol, vôlei, futevôlei e beach tennis')
  const esporte = 'BEACH_TENNIS'
  assert.equal(ESPORTES.find((e) => e.valor === esporte)?.rotulo, 'Beach tennis')
  assert.deepEqual(lerConfig({ ...CORPO, esporte }), lerConfig(CORPO))
})

test('castigos e suspeitas identificam beach tennis pelo nome e pela cor', () => {
  const corpo = { itens: [{ id: '1', pessoa: { userId: '2' }, esporte: 'BEACH_TENNIS' }] }
  for (const fila of [lerCastigos(corpo), lerFila(corpo)]) {
    const esporte = fila.itens[0].esporte
    assert.ok(esporte)
    assert.equal(esporteEmTexto(esporte), 'beach tennis')
    assert.equal(corDaLiga(esporte), 'var(--esporte-beach-tennis)')
  }
})

const CORPO = {
  esporte: 'FUTEBOL',
  k: { colocacao: 120, ate20: 60, depois: 40 },
  pesos: { desafio: 1, galera: 0.5, oficial: 1.5 },
  bonus: { campeao: 40, vice: 25, semi: 10 },
  faixas: [
    { elo: 0, nome: 'Base', minimo: 0, maximo: 849 },
    { elo: 1, nome: 'Titular', minimo: 850, maximo: 949 },
    { elo: 2, nome: 'Destaque', minimo: 950, maximo: 1074 },
    { elo: 3, nome: 'Craque', minimo: 1075, maximo: 1174 },
    { elo: 4, nome: 'Fenômeno', minimo: 1175, maximo: null },
  ],
  idolo: { percentual: 1, minimo: 1250, ranqueadas: 30 },
  prazos: { umDiaMin: 60, maisDiasMin: 1440, desafioMin: 1440, respostaContestacaoMin: 4320 },
  fairPlay: {
    regua: 80, janela: 20, minimoParaValer: 10, escadaDias: [7, 30, 90], janelaDaEscadaDias: 180,
    observacao: { jogos: 10, desacordos: 3 },
  },
  inatividade: { dias: 21, pontosPorSemana: 15, piso: 950 },
  atualizadaEm: '2026-12-16T17:02:00Z',
  atualizadaPor: { userId: 'u1', nome: 'Arthur Ribeiro' },
}

const config = () => {
  const c = lerConfig(CORPO)
  assert.ok(c)
  return c
}

test('lê a configuração do servidor, com prazos em minutos e a escada em três campos', () => {
  const c = config()
  assert.equal(c.plano['pesos.oficial'], 1.5)
  assert.equal(c.plano['prazos.maisDiasMin'], 1440)
  assert.deepEqual([0, 1, 2].map((i) => c.plano[`fairPlay.escadaDias.${i}`]), [7, 30, 90])
  assert.equal(c.faixas.length, 5)
  assert.equal(c.atualizadaPor, 'Arthur Ribeiro')
})

test('resposta sem algum número não vira formulário', () => {
  assert.equal(lerConfig(null), null)
  assert.equal(lerConfig({ ...CORPO, k: { colocacao: 120 } }), null)
  assert.equal(lerConfig({ ...CORPO, idolo: null }), null)
})

test('o corpo do PUT devolve o que foi lido, no formato do servidor e sem faixas', () => {
  const c = config()
  const corpo = corpoDoPut(c.plano, c.idolo)
  const esperado: Record<string, unknown> = { ...CORPO }
  delete esperado.esporte
  delete esperado.faixas
  delete esperado.atualizadaEm
  delete esperado.atualizadaPor
  assert.deepEqual(corpo, esperado)
})

test('prazos aparecem em horas e voltam a minutos; vírgula e ponto valem', () => {
  assert.equal(paraTexto('prazos.umDiaMin', 60), '1')
  assert.equal(paraTexto('prazos.respostaContestacaoMin', 4320), '72')
  assert.equal(paraTexto('pesos.oficial', 1.5), '1,5')
  assert.equal(doTexto('prazos.umDiaMin', '0,5'), 30)
  assert.equal(doTexto('prazos.desafioMin', '24'), 1440)
  assert.equal(doTexto('pesos.galera', '0.75'), 0.75)
  assert.equal(doTexto('pesos.galera', '0,75'), 0.75)
})

test('texto que não é número, negativo ou decimal em campo inteiro não passa', () => {
  assert.equal(doTexto('k.depois', ''), null)
  assert.equal(doTexto('k.depois', 'abc'), null)
  assert.equal(doTexto('k.depois', '-5'), null)
  assert.equal(doTexto('k.depois', '40,5'), null)
  const digitado = { ...textosDaConfig(config()), 'k.depois': '4x' }
  assert.deepEqual(Object.keys(errosDeFormato(digitado)), ['k.depois'])
  assert.equal(planoDoTexto(digitado), null)
})

test('sem edição não há mudança por salvar; editar mostra de quê para quê', () => {
  const c = config()
  const base = textosDaConfig(c)
  assert.equal(porSalvar(c, base), 0)
  assert.deepEqual(mudancas(c, base), [])
  const editado = { ...base, 'pesos.oficial': '2', 'prazos.desafioMin': '48' }
  assert.equal(porSalvar(c, editado), 2)
  assert.deepEqual(mudancas(c, editado), [
    { chave: 'pesos.oficial', rotulo: 'peso do campeonato oficial', antes: '1,5×', depois: '2×' },
    { chave: 'prazos.desafioMin', rotulo: 'prazo para fechar o placar do desafio', antes: '24 h', depois: '48 h' },
  ])
})

test('trocar 24 por 24,0 não conta como mudança no valor', () => {
  const c = config()
  const editado = { ...textosDaConfig(c), 'prazos.desafioMin': '24,0' }
  assert.deepEqual(mudancas(c, editado), [])
})

test('formata valores com a unidade que a equipe lê', () => {
  assert.equal(formatar('fairPlay.regua', 80), '80%')
  assert.equal(formatar('prazos.umDiaMin', 30), '30 min')
  assert.equal(formatar('prazos.desafioMin', 90), '1,5 h')
  assert.equal(formatar('fairPlay.escadaDias.2', 90), '90 dias')
  assert.equal(formatar('bonus.vice', 25), '+25')
  assert.equal(formatar('inatividade.pontosPorSemana', 15), '−15')
})

test('o piso mostra o elo em que os pontos caem', () => {
  assert.equal(eloDosPontos(config().faixas, 950)?.nome, 'Destaque')
  assert.equal(eloDosPontos(config().faixas, 1300)?.nome, 'Fenômeno')
})

test('histórico: lê o cursor, descarta item sem campo e formata antes e depois', () => {
  const h = lerHistorico({
    itens: [
      { campo: 'prazos.desafioMin', antes: '2880', depois: '1440', por: { userId: 'u1', nome: 'Arthur' }, em: '2026-12-16T17:02:00Z' },
      { antes: '1', depois: '2' },
    ],
    proximo: 'c2',
  })
  assert.equal(h.itens.length, 1)
  assert.equal(h.proximo, 'c2')
  assert.equal(valorDoRegistro(h.itens[0].campo, h.itens[0].antes), '48 h')
  assert.equal(valorDoRegistro('fairPlay.escadaDias', '[7, 30, 90]'), '7, 30, 90 dias')
  assert.equal(valorDoRegistro('idolo.percentual', '1'), '1')
  assert.equal(diaDoRegistro('2026-12-16T17:02:00Z'), '16 DEZ')
  assert.deepEqual(lerHistorico(undefined), { itens: [], proximo: null })
})

test('rota e menu da tela', () => {
  assert.deepEqual(rotaDoAdmin('/admin/liga/configuracao'), { tela: 'liga-configuracao', esporte: null })
  assert.deepEqual(rotaDoAdmin('/admin/liga/configuracao?esporte=VOLEI'), { tela: 'liga-configuracao', esporte: 'VOLEI' })
  assert.equal(rotaDoAdmin('/admin/liga').tela, 'outra')
  assert.equal(nomeDaTela('/admin/liga/configuracao'), 'Configuração da Liga')
  const item = ITENS_DO_MENU.find((i) => i.chave === 'liga-configuracao')
  assert.equal(item?.para, '/admin/liga/configuracao')
})
