import assert from 'node:assert/strict'
import { test } from 'node:test'
import { buscaDaFila, lerConversa, paginacao } from './regrasDoChamado.ts'

const pessoa = { userId: 'p1', nome: 'Lucas Prado', arroba: 'lucasprado', fotoUrl: null }

// O backend (AtendimentoService.anterior) monta os anteriores com ChamadoService.situacaoNoApp: chamado resolvido há
// mais de 7 dias vem ENCERRADO e o que espera a pessoa vem ESPERANDO_VOCE.
test('red team - chamado anterior encerrado ou esperando a pessoa não aparece como "esperando a Squad" na ficha', () => {
  const c = lerConversa({
    id: 'c1',
    numero: 1042,
    pessoa,
    mensagens: [],
    anterior: { id: 'c0', numero: 987, assunto: 'CONTA', situacao: 'ENCERRADO', resolvidoEm: '2026-10-02T12:00:00Z' },
    anteriores: [
      { id: 'c0', numero: 987, assunto: 'CONTA', situacao: 'ENCERRADO', resolvidoEm: '2026-10-02T12:00:00Z', resolvidoPor: 'Marcos Lima' },
      { id: 'c9', numero: 990, assunto: 'PARTIDA', situacao: 'ESPERANDO_VOCE' },
    ],
  })
  assert.ok(c)
  assert.notEqual(c.anteriores[0].situacao, 'ESPERANDO_SQUAD')
  assert.notEqual(c.anterior?.situacao, 'ESPERANDO_SQUAD')
  assert.equal(c.anteriores[1].situacao, 'ESPERANDO_PESSOA')
})

// Resolver o único chamado da última página recarrega a mesma página, que volta vazia com o total menor.
test('red team - a paginação depois da última página não mostra "41–40 de 40" nem "3 de 2"', () => {
  const p = paginacao({ total: 40, pagina: 3, tamanho: 20 })
  assert.notEqual(p.faixa, '41–40 de 40')
  assert.notEqual(p.texto, '3 de 2')
})

// O backend aceita de 2 a 50 letras (AtendimentoService.BUSCA_MAX) e responde 400 acima disso.
test('red team - busca com 51 letras não vai ao servidor', () => {
  assert.equal(buscaDaFila('a'.repeat(51)), null)
})
