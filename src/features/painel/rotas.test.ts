import assert from 'node:assert/strict'
import { test } from 'node:test'
import { enderecoDaAgenda, rotaDoPainel } from './rotas.ts'

test('reconhece os caminhos do painel', () => {
  assert.deepEqual(rotaDoPainel('/painel'), { tela: 'agenda', localId: null, dia: null })
  assert.deepEqual(rotaDoPainel(enderecoDaAgenda('l1', '2027-01-04')), { tela: 'agenda', localId: 'l1', dia: '2027-01-04' })
  assert.deepEqual(rotaDoPainel('/painel/locais'), { tela: 'locais' })
  assert.deepEqual(rotaDoPainel('/painel/entrar'), { tela: 'entrar' })
  assert.deepEqual(rotaDoPainel('/painel/locais/novo'), { tela: 'novoLocal' })
  assert.deepEqual(rotaDoPainel('/painel/locais/a1'), { tela: 'local', localId: 'a1' })
  assert.deepEqual(rotaDoPainel('/painel/locais/a1/quadras/nova'), { tela: 'novaQuadra', localId: 'a1' })
  assert.deepEqual(rotaDoPainel('/painel/locais/a1/quadras/q1'), { tela: 'quadra', localId: 'a1', quadraId: 'q1' })
})

test('caminho desconhecido vira página não encontrada', () => {
  for (const caminho of ['/painel/x', '/painel/locais/a1/quadras', '/painel/quadras/q1', '/painel/entrar/x']) {
    assert.deepEqual(rotaDoPainel(caminho), { tela: 'naoEncontrada' }, caminho)
  }
})
