import { test } from 'node:test'
import assert from 'node:assert/strict'
import { previaDoFormato } from './previaDoFormato.ts'

test('grupos: rodízio como no sorteio e cruzamento 1ºA x 2ºB, depois 1ºB x 2ºA', () => {
  const p = previaDoFormato('GRUPOS_E_MATA_MATA', 8, 4, 2)
  assert.ok(p && p.tipo === 'grupos')
  assert.deepEqual(p.grupos[0].times, ['Time 1', 'Time 3', 'Time 5', 'Time 7'])
  assert.deepEqual(p.chave.map((r) => r.nome), ['Semifinal', 'Final'])
  assert.deepEqual(p.chave[0].jogos.map((j) => `${j.a} x ${j.b}`), ['1º A x 2º B', '1º B x 2º A'])
  assert.deepEqual(p.chave[1].jogos[0], { n: 3, a: 'Venc. jogo 1', b: 'Venc. jogo 2', centro: 1, seguinte: null })
})

const jogosDe = (times: number) => {
  const p = previaDoFormato('MATA_MATA', times, null, null)
  assert.ok(p && p.tipo === 'mata')
  return p.chave
}

test('mata-mata com 9 times: 4 jogos e só o Time 1 passa direto', () => {
  const chave = jogosDe(9)
  assert.deepEqual(chave.map((r) => r.nome), ['Oitavas', 'Quartas', 'Semifinal', 'Final'])
  assert.deepEqual(chave[0].jogos.map((j) => `${j.a} x ${j.b}`), ['Time 8 x Time 9', 'Time 1 x folga', 'Time 4 x Time 5', 'Time 2 x Time 7', 'Time 3 x Time 6'])
  assert.deepEqual(chave[1].jogos.map((j) => `${j.a} x ${j.b}`), ['Venc. jogo 1 x folga', 'Time 1 x Venc. jogo 2', 'Venc. jogo 3 x Venc. jogo 4'])
})

test('de 2 a 64 times: todos jogam em pares, no máximo 1 passa direto por fase e a chave fecha com um campeão', () => {
  for (let times = 2; times <= 64; times++) {
    const chave = jogosDe(times)
    let vivos = times
    for (const fase of chave) {
      const jogos = fase.jogos.filter((j) => j.n > 0).length
      assert.equal(jogos, Math.floor(vivos / 2), `${times} times`)
      assert.equal(fase.jogos.length - jogos, vivos % 2, `${times} times`)
      vivos -= jogos
    }
    assert.equal(vivos, 1)
    assert.equal(chave.flatMap((f) => f.jogos).filter((j) => j.n > 0).length, times - 1)
  }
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
