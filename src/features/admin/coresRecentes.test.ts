import assert from 'node:assert/strict'
import { test } from 'node:test'
import { comMaisUma, lerRecentes } from './coresRecentes.ts'

test('recentes: a nova entra na frente, a repetida sobe e a mais antiga sai depois da terceira', () => {
  let l: string[] = []
  for (const c of ['#111111', '#222222', '#333333']) l = comMaisUma(l, c, (x) => x)
  assert.deepEqual(l, ['#333333', '#222222', '#111111'])
  assert.deepEqual(comMaisUma(l, '#111111', (x) => x), ['#111111', '#333333', '#222222'])
  assert.deepEqual(comMaisUma(l, '#444444', (x) => x), ['#444444', '#333333', '#222222'])
})

test('recentes: o que está guardado no navegador e não é cor nem degradê fica de fora', () => {
  assert.deepEqual(lerRecentes(null), { lisas: [], degrades: [] })
  assert.deepEqual(lerRecentes('{quebrado'), { lisas: [], degrades: [] })
  assert.deepEqual(
    lerRecentes(JSON.stringify({
      lisas: ['#a855f7', 'vermelho', 3, '#111111', '#222222', '#333333'],
      degrades: [{ angulo: 90, cores: ['#000000', '#FFFFFF'] }, { angulo: 400, cores: ['#000000', '#FFFFFF'] }],
    })),
    { lisas: ['#A855F7', '#111111', '#222222'], degrades: [{ angulo: 90, cores: ['#000000', '#FFFFFF'] }] },
  )
})
