import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ApiError } from '../../core/api/http.ts'
import {
  AJUDA_FORA_DO_FEED,
  avisoDoCorte,
  decisoesDoCartao,
  ehContestacao,
  etiquetasDoCartao,
  foraDoFeed,
  fotosDoPost,
  lerFila,
  mensagemDoErro,
  motivosContados,
  pedidoDaContestacao,
  rotuloDaDecisao,
  rotuloDoConfirmar,
  separarFila,
  textoDaConfirmacao,
  textosDaCopia,
  tipoDoAlvo,
  tituloDaFila,
  tituloDasContestacoes,
  tituloDoCartao,
} from './fila.ts'

// O formato é o de GET /admin/denuncias na branch epico/feed-fase1 do backend: a cópia do POST traz legenda e foto,
// a do COMENTARIO traz texto, e cada denúncia diz se é a contestação do autor.
const denuncia = (criadaEm: string, motivo = 'CONTEUDO_IMPROPRIO') => ({ motivo, comentario: null, criadaEm, contestacao: false })

const post = {
  alvo: 'POST',
  alvoId: 'p1',
  titulo: 'Racha de domingo na Arena',
  autor: { userId: 'u2', nome: 'Bruno', sobrenome: 'Lima', arroba: 'bruno', fotoUrl: 'https://fotos.squad/u/2.jpg' },
  copia: { legenda: 'Racha de domingo na Arena', foto: 'https://fotos.squad/posts/p1/1.jpg' },
  denuncias: [
    denuncia('2026-12-01T12:00:00Z'),
    denuncia('2026-12-01T13:00:00Z', 'OFENSA'),
    denuncia('2026-12-01T14:00:00Z'),
  ],
}

const comentario = {
  alvo: 'COMENTARIO',
  alvoId: 'c1',
  titulo: 'Joga muito mal, sai do time',
  autor: { userId: 'u3', nome: 'Carla', sobrenome: null, arroba: 'carla', fotoUrl: null },
  copia: { texto: 'Joga muito mal, sai do time' },
  denuncias: [{ motivo: 'OFENSA', comentario: 'Xingou', criadaEm: '2026-12-02T10:00:00Z', contestacao: false }],
}

const contestacao = {
  alvo: 'POST',
  alvoId: 'p2',
  titulo: 'Post sem legenda',
  autor: { userId: 'u4', nome: 'Davi', sobrenome: 'Reis', arroba: 'davi', fotoUrl: null },
  copia: { legenda: null, foto: 'https://fotos.squad/posts/p2/1.jpg' },
  denuncias: [
    {
      motivo: 'CONTEUDO_IMPROPRIO',
      comentario: 'É só a comemoração do gol, não tem nada de mais.',
      criadaEm: '2026-12-04T09:00:00Z',
      contestacao: true,
    },
  ],
}

const perfil = {
  alvo: 'PERFIL',
  alvoId: 'u1',
  titulo: 'Ana Souza',
  autor: { userId: 'u1', nome: 'Ana', sobrenome: 'Souza', arroba: 'ana', fotoUrl: null },
  copia: { nome: 'Ana', sobrenome: 'Souza', arroba: 'ana', bio: 'Bio ruim', foto: null },
  denuncias: [denuncia('2026-11-12T13:00:00Z'), denuncia('2026-11-12T14:00:00Z'), denuncia('2026-11-12T15:00:00Z')],
}

test('lê POST e COMENTARIO da fila, com o sinal de contestação em cada denúncia', () => {
  const fila = lerFila({ alvos: [post, comentario, contestacao] })
  assert.equal(fila.length, 3)
  assert.deepEqual(
    fila.map((c) => c.alvo),
    ['POST', 'COMENTARIO', 'POST'],
  )
  assert.equal(fila[0].autor.arroba, 'bruno')
  assert.equal(fila[0].autor.fotoUrl, 'https://fotos.squad/u/2.jpg')
  assert.deepEqual(fila[1].denuncias[0], {
    motivo: 'OFENSA',
    comentario: 'Xingou',
    criadaEm: '2026-12-02T10:00:00Z',
    contestacao: false,
  })
  assert.equal(fila[2].denuncias[0].contestacao, true)
})

test('contestação que não vem como booleano verdadeiro conta como denúncia comum', () => {
  const [cartao] = lerFila({
    alvos: [
      {
        ...post,
        denuncias: [
          { motivo: 'OFENSA', comentario: null, criadaEm: '2026-12-01T12:00:00Z', contestacao: 'sim' },
          { motivo: 'OFENSA', comentario: null, criadaEm: '2026-12-01T13:00:00Z' },
        ],
      },
    ],
  })
  assert.deepEqual(
    cartao.denuncias.map((d) => d.contestacao),
    [false, false],
  )
  assert.equal(ehContestacao(cartao), false)
})

test('o tipo do alvo aparece como Post e Comentário', () => {
  assert.equal(tipoDoAlvo('POST'), 'Post')
  assert.equal(tipoDoAlvo('COMENTARIO'), 'Comentário')
})

test('o POST mostra a legenda e as fotos como miniaturas, e só endereço http(s) vira imagem', () => {
  const [cartao] = lerFila({ alvos: [post] })
  assert.equal(tituloDoCartao(cartao), 'Racha de domingo na Arena')
  assert.deepEqual(textosDaCopia(cartao.copia), [{ rotulo: 'Legenda', valor: 'Racha de domingo na Arena' }])
  assert.deepEqual(fotosDoPost(cartao.copia), [{ url: 'https://fotos.squad/posts/p1/1.jpg', alt: 'Foto 1 de 1 do post' }])
  assert.deepEqual(fotosDoPost({ legenda: 'x', foto: 'javascript:alert(1)' }), [])
  assert.deepEqual(fotosDoPost({ legenda: 'x', foto: null }), [])
})

test('post sem legenda não mostra a linha da legenda', () => {
  const [cartao] = lerFila({ alvos: [contestacao] })
  assert.deepEqual(textosDaCopia(cartao.copia), [])
  assert.deepEqual(textosDaCopia({ legenda: '   ', foto: 'https://fotos.squad/x.jpg' }), [])
  assert.equal(tituloDoCartao(cartao), 'Post sem legenda')
})

test('o COMENTARIO mostra o texto do comentário e o autor', () => {
  const [cartao] = lerFila({ alvos: [comentario] })
  assert.deepEqual(textosDaCopia(cartao.copia), [{ rotulo: 'Comentário', valor: 'Joga muito mal, sai do time' }])
  assert.deepEqual(fotosDoPost(cartao.copia), [])
})

test('as decisões do post vêm em ordem de gravidade, e os outros alvos só arquivam ou removem', () => {
  const [p, c, , pf] = lerFila({ alvos: [post, comentario, contestacao, perfil] })
  assert.deepEqual(decisoesDoCartao(p), ['arquivar', 'sensivel', 'reduzir', 'remover'])
  assert.deepEqual(decisoesDoCartao(c), ['arquivar', 'remover'])
  assert.deepEqual(decisoesDoCartao(pf), ['arquivar', 'remover'])
})

test('a contestação oferece desfazer a decisão, e manter a decisão é arquivar', () => {
  const [, , cartao] = lerFila({ alvos: [post, comentario, contestacao] })
  const decisoes = decisoesDoCartao(cartao)
  assert.ok(decisoes.includes('desfazer'))
  assert.ok(decisoes.includes('arquivar'))
  assert.ok(!decisoesDoCartao(lerFila({ alvos: [post] })[0]).includes('desfazer'))
})

test('cada botão diz a decisão, e o de confirmar diz o resultado e o progresso', () => {
  assert.equal(rotuloDaDecisao('arquivar'), 'Arquivar')
  assert.equal(rotuloDaDecisao('sensivel'), 'Marcar sensível')
  assert.equal(rotuloDaDecisao('reduzir'), 'Reduzir')
  assert.equal(rotuloDaDecisao('remover'), 'Remover')
  assert.equal(rotuloDaDecisao('desfazer'), 'Desfazer decisão')

  assert.equal(rotuloDoConfirmar('sensivel', false), 'Confirmar: marcar sensível')
  assert.equal(rotuloDoConfirmar('sensivel', true), 'Marcando…')
  assert.equal(rotuloDoConfirmar('reduzir', false), 'Confirmar: reduzir')
  assert.equal(rotuloDoConfirmar('reduzir', true), 'Reduzindo…')
  assert.equal(rotuloDoConfirmar('remover', false), 'Confirmar remoção')
  assert.equal(rotuloDoConfirmar('remover', true), 'Removendo…')
  assert.equal(rotuloDoConfirmar('arquivar', false), 'Confirmar arquivamento')
  assert.equal(rotuloDoConfirmar('arquivar', true), 'Arquivando…')
  assert.equal(rotuloDoConfirmar('desfazer', true), 'Desfazendo…')
})

test('a confirmação de sensível, reduzir, remover post e desfazer diz a consequência', () => {
  const sensivel = textoDaConfirmacao('sensivel', 'POST')
  assert.match(sensivel, /sensível/)
  assert.match(sensivel, /fora do feed/)
  const reduzir = textoDaConfirmacao('reduzir', 'POST')
  assert.match(reduzir, /perfil/)
  assert.match(reduzir, /fora do feed/)
  assert.notEqual(sensivel, reduzir)
  assert.match(textoDaConfirmacao('remover', 'POST'), /post/)
  assert.match(textoDaConfirmacao('remover', 'COMENTARIO'), /comentário/)
  assert.match(textoDaConfirmacao('desfazer', 'POST'), /advertência/)
  assert.equal(textoDaConfirmacao('arquivar', 'POST'), 'As denúncias saem da fila e nada muda no conteúdo.')
})

test('as contestações ficam separadas das denúncias novas, com o título e o pedido do autor', () => {
  const fila = lerFila({ alvos: [post, contestacao, comentario] })
  const { contestacoes, denuncias } = separarFila(fila)
  assert.deepEqual(
    contestacoes.map((c) => c.alvoId),
    ['p2'],
  )
  assert.deepEqual(
    denuncias.map((c) => c.alvoId),
    ['p1', 'c1'],
  )
  assert.equal(tituloDasContestacoes(contestacoes), 'Contestações (1)')
  assert.equal(tituloDaFila(denuncias), 'Denúncias abertas (4)')
  assert.equal(pedidoDaContestacao(contestacoes[0]), 'É só a comemoração do gol, não tem nada de mais.')
  assert.equal(pedidoDaContestacao(denuncias[0]), null)
})

test('contestação sem pedido escrito e fila só com contestações', () => {
  const semPedido = { ...contestacao, denuncias: [{ ...contestacao.denuncias[0], comentario: null }] }
  const fila = lerFila({ alvos: [semPedido] })
  const { contestacoes, denuncias } = separarFila(fila)
  assert.equal(contestacoes.length, 1)
  assert.deepEqual(denuncias, [])
  assert.equal(pedidoDaContestacao(contestacoes[0]), null)
  assert.equal(tituloDaFila(denuncias), 'Denúncias abertas (0)')
  assert.deepEqual(separarFila([]), { contestacoes: [], denuncias: [] })
})

test('post com 3 denúncias abertas está fora do feed; com menos, ou outro alvo, não', () => {
  const [tres, , contestado, perfilComTres] = lerFila({ alvos: [post, comentario, contestacao, perfil] })
  assert.equal(foraDoFeed(tres), true)
  assert.equal(foraDoFeed({ ...tres, abertas: 2 }), false)
  assert.equal(foraDoFeed(perfilComTres), false)
  assert.equal(foraDoFeed(contestado), false)
  assert.equal(AJUDA_FORA_DO_FEED, '3 denúncias: o post saiu do feed até a decisão. Arquivar devolve.')
})

test('as etiquetas do cartão: tipo, FORA DO FEED e CONTESTAÇÃO, sempre em texto', () => {
  const [tres, c, contestado, pf] = lerFila({ alvos: [post, comentario, contestacao, perfil] })
  assert.deepEqual(etiquetasDoCartao(tres), ['POST', 'FORA DO FEED'])
  assert.deepEqual(etiquetasDoCartao({ ...tres, abertas: 1 }), ['POST'])
  assert.deepEqual(etiquetasDoCartao(c), ['COMENTÁRIO'])
  assert.deepEqual(etiquetasDoCartao(contestado), ['POST', 'CONTESTAÇÃO'])
  assert.deepEqual(etiquetasDoCartao(pf), ['PERFIL'])
})

test('erros das decisões novas usam a mensagem do servidor, sem código', () => {
  const soPost = new ApiError(400, { codigo: 'DECISAO_SO_PARA_POST', mensagem: 'Essa decisão só vale para post.' })
  assert.equal(mensagemDoErro(soPost), 'Essa decisão só vale para post.')
  const semContestacao = new ApiError(404, {
    codigo: 'SEM_CONTESTACAO_ABERTA',
    mensagem: 'Não há contestação aberta para isso.',
  })
  assert.equal(mensagemDoErro(semContestacao), 'Não há contestação aberta para isso.')
})

test('payload de POST e COMENTARIO malformado não quebra a fila', () => {
  const fila = lerFila({
    alvos: [
      { alvo: 'POST', alvoId: 'p9', copia: { legenda: 42, foto: ['https://x'] }, denuncias: 'muitas' },
      { alvo: 'COMENTARIO', alvoId: 'c9', autor: 'Carla', copia: null, denuncias: [null, { motivo: 'OFENSA' }] },
      { alvo: 'COMENTARIO' },
    ],
  })
  assert.equal(fila.length, 2)
  assert.deepEqual(fotosDoPost(fila[0].copia), [])
  assert.deepEqual(textosDaCopia(fila[0].copia), [])
  assert.deepEqual(fila[1].denuncias, [])
  assert.equal(foraDoFeed(fila[0]), false)
  assert.deepEqual(etiquetasDoCartao(fila[1]), ['COMENTÁRIO'])
})

test('alvo viral: as contagens vêm do backend e o cartão avisa que os comentários são só das mais recentes', () => {
  const [viral] = lerFila({
    alvos: [{ ...post, abertas: 500, porMotivo: { GOLPE: 20, OFENSA: 480 }, desde: '2026-11-01T10:00:00Z' }],
  })
  assert.equal(viral.abertas, 500)
  assert.deepEqual(motivosContados(viral), [
    { motivo: 'OFENSA', vezes: 480 },
    { motivo: 'GOLPE', vezes: 20 },
  ])
  assert.equal(viral.desde, '2026-11-01T10:00:00Z')
  assert.equal(avisoDoCorte(viral), `Comentários das ${viral.denuncias.length} mais recentes de 500.`)
  assert.equal(tituloDaFila([viral]), 'Denúncias abertas (500)')
  const [antigo] = lerFila({ alvos: [post] })
  assert.equal(avisoDoCorte(antigo), null)
  assert.equal(antigo.abertas, antigo.denuncias.length)
})

// Endurecimento do épico: tirar do ar um campeonato oficial é cancelá-lo, e só administrador e Dono fazem isso
// (o back recusa o membro com 403 SO_ADMINISTRADOR). Arquivar continua com a equipe toda.
test('o membro não vê Remover no cartão de um campeonato da Squad', () => {
  const oficial = { alvo: 'CAMPEONATO', alvoId: 'k1', titulo: 'Copa Squad', autor: {}, copia: {}, denuncias: [], abertas: 1, daSquad: true }
  const daGalera = { ...oficial, alvoId: 'k2', daSquad: false }
  const [o, g] = lerFila({ alvos: [oficial, daGalera] })
  assert.deepEqual(decisoesDoCartao(o, false), ['arquivar'])
  assert.deepEqual(decisoesDoCartao(o, true), ['arquivar', 'remover'])
  assert.deepEqual(decisoesDoCartao(g, false), ['arquivar', 'remover'])
})
