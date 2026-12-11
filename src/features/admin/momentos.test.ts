import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  chavesDesconhecidas,
  corpoDoFeed,
  erroDoMomento,
  etiquetaDoMomento,
  inserirChave,
  lerMomentos,
  MOMENTOS,
  moverFoto,
  numerosDoMomento,
  textoDeExemplo,
} from './momentos.ts'

test('No feed: os cinco momentos sempre na mesma ordem, o que faltar vem desligado', () => {
  const ms = lerMomentos([{ tipo: 'CAMPEAO', ligado: true, texto: 'É campeão!', situacao: 'ESPERA_A_FINAL' }, { tipo: 'X' }])
  assert.deepEqual(ms.map((m) => m.tipo), ['ANUNCIO', 'INSCRICOES_ABERTAS', 'JOGO_DO_DIA', 'CAMPEAO', 'MELHORES_MOMENTOS'])
  assert.deepEqual(MOMENTOS.map((m) => m.titulo), ['Anúncio', 'Inscrições abertas', 'Jogo do dia', 'Campeão', 'Melhores momentos'])
  assert.equal(ms[3].ligado, true)
  assert.equal(ms[0].ligado, false)
})

test('No feed: cada linha mostra a situação e os números', () => {
  const [m] = lerMomentos([{ tipo: 'ANUNCIO', situacao: 'SAIU_DO_AR', publicadoEm: '2026-10-01T12:00:00Z', vezes: 2, vistos: 3020, toques: 412 }])
  const agora = new Date('2026-12-09T12:00:00Z')
  assert.deepEqual(etiquetaDoMomento(m, agora), { texto: 'SAIU EM 1 OUT', classe: '' })
  assert.equal(numerosDoMomento(m), '2 vezes · 3.020 viram · 412 tocaram')
  const proximo = { ...m, situacao: 'PROXIMO' as const, proximoEm: '2026-12-09T12:00:00Z' }
  assert.deepEqual(etiquetaDoMomento(proximo, agora), { texto: 'PRÓXIMO: HOJE, 9H', classe: 'vd' })
  assert.equal(numerosDoMomento(lerMomentos([])[0]), '')
})

test('No feed: o texto aceita as chaves {fase}, {hora}, {jogos} e {local}, postas onde está o cursor', () => {
  assert.deepEqual(chavesDesconhecidas('Hoje tem {fase} às {hora} em {local}: {jogos}'), [])
  assert.deepEqual(chavesDesconhecidas('Hoje {dia}'), ['dia'])
  const m = lerMomentos([{ tipo: 'JOGO_DO_DIA', texto: 'Hoje {dia}' }])[2]
  assert.equal(erroDoMomento(m), 'A chave {dia} não existe. Use {fase}, {hora}, {jogos} ou {local}.')
  assert.deepEqual(inserirChave('Hoje às ', 'hora', 8, 8), { texto: 'Hoje às {hora}', cursor: 14 })
  assert.deepEqual(inserirChave('Jogo', 'fase', null, null), { texto: 'Jogo{fase}', cursor: 10 })
  assert.equal(textoDeExemplo('{fase} às {hora} em {local}', ''), 'quartas às 16h em Arena Norte')
})

test('Melhores momentos: até 10 fotos, na ordem de arrastar, e só elas vão no corpo', () => {
  assert.deepEqual(moverFoto(['a', 'b', 'c'], 0, 2), ['b', 'c', 'a'])
  assert.deepEqual(moverFoto(['a', 'b', 'c'], 2, 0), ['c', 'a', 'b'])
  assert.deepEqual(moverFoto(['a', 'b'], 0, 5), ['a', 'b'])
  const ms = lerMomentos([
    { tipo: 'MELHORES_MOMENTOS', fotoChaves: ['f1', 'f2'], fotoUrls: ['https://x/f1.jpg', 'https://x/f2.jpg'] },
    { tipo: 'ANUNCIO', fotoChaves: ['nao'] },
  ])
  const corpo = corpoDoFeed(ms)
  assert.deepEqual(corpo.momentos.find((m) => m.tipo === 'MELHORES_MOMENTOS')?.fotoChaves, ['f1', 'f2'])
  assert.deepEqual(corpo.momentos.find((m) => m.tipo === 'ANUNCIO')?.fotoChaves, [])
  const onze = { ...ms[4], fotos: Array.from({ length: 11 }, (_, i) => ({ chave: `f${i}`, url: null })) }
  assert.equal(erroDoMomento(onze), 'São até 10 fotos.')
  assert.equal(erroDoMomento({ ...ms[4], botaoTexto: 'x'.repeat(25) }), 'O texto do botão tem até 24 letras.')
})

test('red team: ligar um momento sem texto é recusado no próprio momento, como o servidor faz', () => {
  const anuncio = { ...lerMomentos([])[0], ligado: true, texto: '   ' }
  assert.notEqual(erroDoMomento(anuncio), null)
})

test('momento na base do Post da Squad: botão liga e desliga, degradê na borda e no botão', () => {
  const [anuncio] = lerMomentos([{ tipo: 'ANUNCIO', texto: 'Saiu!', botaoTexto: null, degradeDaBorda: { angulo: 90, cores: ['#A855F7', '#22C55E'] } }])
  assert.equal(anuncio.comBotao, false, 'sem texto de botão, salvo sem botão')
  assert.deepEqual(anuncio.degradeDaBorda?.cores, ['#A855F7', '#22C55E'])
  const sem = corpoDoFeed([{ ...anuncio, corBotao: '#22C55E', degradeDoBotao: { angulo: 0, cores: ['#FBBF24', '#F97316'] } }]).momentos[0]
  assert.equal(sem.botaoTexto, null)
  assert.equal(sem.corBotao, null)
  assert.equal(sem.degradeDoBotao, null)
  assert.deepEqual(sem.degradeDaBorda, anuncio.degradeDaBorda)
  const com = corpoDoFeed([{ ...anuncio, comBotao: true, degradeDoBotao: { angulo: 0, cores: ['#FBBF24', '#F97316'] } }]).momentos[0]
  assert.equal(com.botaoTexto, 'Ver campeonato', 'ligado sem texto sai com o padrão')
  assert.deepEqual(com.degradeDoBotao?.cores, ['#FBBF24', '#F97316'])
})
