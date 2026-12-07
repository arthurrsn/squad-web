import assert from 'node:assert/strict'
import { test } from 'node:test'
import { decisoesDoCartao, etiquetasDoCartao, lerFila, separarFila } from './fila.ts'

const nova = (criadaEm: string) => ({ motivo: 'OFENSA', comentario: null, criadaEm, contestacao: false })

// Post contestado que depois recebeu 3 denúncias novas: sai do feed, mas o cartão só oferece arquivar e desfazer.
test('post contestado com 3 denúncias novas ainda permite remover, sensível e reduzir', () => {
  const [cartao] = lerFila({
    alvos: [
      {
        alvo: 'POST',
        alvoId: 'p1',
        titulo: 'x',
        autor: { nome: 'A', sobrenome: null, arroba: 'a', fotoUrl: null },
        copia: { legenda: 'x', foto: 'https://fotos.squad/1.jpg' },
        denuncias: [
          { motivo: 'OFENSA', comentario: 'pedido', criadaEm: '2026-12-01T10:00:00Z', contestacao: true },
          nova('2026-12-02T10:00:00Z'),
          nova('2026-12-02T11:00:00Z'),
          nova('2026-12-02T12:00:00Z'),
        ],
      },
    ],
  })
  assert.ok(etiquetasDoCartao(cartao).includes('FORA DO FEED'))
  assert.equal(separarFila([cartao]).contestacoes.length, 1)
  const decisoes = decisoesDoCartao(cartao)
  for (const d of ['sensivel', 'reduzir', 'remover'] as const) assert.ok(decisoes.includes(d), `falta ${d}`)
})
