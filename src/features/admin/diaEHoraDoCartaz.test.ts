import assert from 'node:assert/strict'
import { test } from 'node:test'
import { diaEHoraDoCartaz } from './tempo.ts'

test('o dia e a hora do cartaz saem em Brasília, como no app', () => {
  assert.equal(diaEHoraDoCartaz('2026-12-13T11:00:00Z'), 'Dom 13 dez · 8h')
  assert.equal(diaEHoraDoCartaz('2026-12-12T22:30:00Z'), 'Sáb 12 dez · 19h30')
})

test('sem data, o cartaz não mostra o dia', () => {
  assert.equal(diaEHoraDoCartaz(null), '')
  assert.equal(diaEHoraDoCartaz('lixo'), '')
})
