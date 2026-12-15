import { test } from 'node:test'
import assert from 'node:assert/strict'
import { previaDoFormato } from './previaDoFormato.ts'

test('grupos: rodízio como no sorteio e cruzamento 1ºA x 2ºB, depois 1ºB x 2ºA', () => {
  const p = previaDoFormato('GRUPOS_E_MATA_MATA', 8, 4, 2)
  assert.ok(p && p.tipo === 'grupos')
  assert.deepEqual(p.grupos[0].times, ['Time 1', 'Time 3', 'Time 5', 'Time 7'])
  assert.deepEqual(p.chave.map((r) => r.nome), ['Semifinal', 'Final'])
  assert.deepEqual(p.chave[0].jogos.map((j) => `${j.a} x ${j.b}`), ['1º A x 2º B', '1º B x 2º A'])
  assert.deepEqual(p.chave[1].jogos[0], { n: 3, a: 'Venc. jogo 1', b: 'Venc. jogo 2' })
})

test('mata-mata com folga: os primeiros da chave folgam e já aparecem na rodada seguinte', () => {
  const p = previaDoFormato('MATA_MATA', 6, null, null)
  assert.ok(p && p.tipo === 'mata')
  assert.deepEqual(p.chave[0].jogos.map((j) => `${j.a} x ${j.b}`), ['Time 1 x folga', 'Time 4 x Time 5', 'Time 2 x folga', 'Time 3 x Time 6'])
  assert.deepEqual(p.chave[1].jogos.map((j) => `${j.a} x ${j.b}`), ['Time 1 x Venc. jogo 1', 'Time 2 x Venc. jogo 2'])
  assert.equal(p.chave[2].nome, 'Final')
})

test('pontos corridos e números que não fecham', () => {
  assert.deepEqual(previaDoFormato('PONTOS_CORRIDOS', 5, null, null), { tipo: 'pontos', times: ['Time 1', 'Time 2', 'Time 3', 'Time 4', 'Time 5'], rodadas: 5, jogos: 10 })
  assert.equal(previaDoFormato('GRUPOS_E_MATA_MATA', 9, 4, 2), null)
  // Enquanto a pessoa digita: grupos ímpares, chave com folga, passam demais ou tamanho 0 não podem quebrar a tela.
  for (const [t, g, p] of [[12, 4, 2], [24, 4, 1], [8, 4, 4], [8, 0, 1], [8, 1, 1], [6, 2, 1], [80, 4, 2]]) {
    assert.equal(previaDoFormato('GRUPOS_E_MATA_MATA', t, g, p), null, `${t} times, grupos de ${g}, passam ${p}`)
  }
  assert.equal(previaDoFormato('MATA_MATA', null, null, null), null)
})
