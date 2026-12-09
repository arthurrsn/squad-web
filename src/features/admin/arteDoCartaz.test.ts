import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  aplicarModelo,
  ARTE_PADRAO,
  contrasteDoNome,
  corpoDaArte,
  FUNDOS,
  lerArte,
  MODELOS,
  modeloAtual,
  POSICOES,
  problemaDaArte,
  SELO,
  TEXTURAS,
  textoDoContraste,
  travaDaArte,
  type Arte,
} from './arteDoCartaz.ts'
import { moverPino, fraseDoExplorar, lerLugares, lerQuadras } from './local.ts'

test('Arte e cores: posições, quatro modelos de fundo, fundos e texturas', () => {
  assert.deepEqual(POSICOES.map((p) => p.posicao), ['CANTO', 'GIGANTE', 'NENHUMA'])
  assert.deepEqual(MODELOS.map((m) => m.rotulo), ['Degradê e pontos', 'Foto do local', 'Grafite', 'Cor lisa e listras'])
  assert.deepEqual(FUNDOS.map((f) => f.tipo), ['DEGRADE', 'FOTO', 'LISO'])
  assert.deepEqual(TEXTURAS.map((t) => t.tipo), ['NENHUMA', 'PONTOS', 'LISTRAS', 'GRAFITE'])
})

test('Arte e cores: o modelo é ponto de partida e dá para ajustar depois', () => {
  const grafite = aplicarModelo(ARTE_PADRAO, 'grafite')
  assert.equal(grafite.fundo.tipo, 'DEGRADE')
  assert.equal(grafite.textura.tipo, 'GRAFITE')
  assert.equal(grafite.artePosicao, 'GIGANTE')
  assert.equal(modeloAtual(grafite), 'grafite')
  assert.equal(modeloAtual({ ...grafite, textura: { ...grafite.textura, tipo: 'LISTRAS' } }), null)
})

test('Arte e cores: o selo SQUAD OFICIAL não muda, e o corpo só leva o que o tipo usa', () => {
  const a = lerArte({ selo: 'OUTRO', fundo: { tipo: 'LISO', fotoChave: 'f1', escurecer: 200 }, fita: '  ', corPrincipal: '#22c55e' })
  assert.equal(a.selo, SELO)
  assert.equal(a.fundo.escurecer, 90)
  assert.equal(a.corPrincipal, '#22C55E')
  const corpo = corpoDaArte(a)
  assert.equal(corpo.selo, 'SQUAD OFICIAL')
  assert.deepEqual(corpo.fundo, { tipo: 'LISO', fotoChave: null, escurecer: null })
  assert.equal(corpo.fita, null)
})

test('contraste do nome abaixo de 4,5:1 trava o Salvar', () => {
  const liso = (corFundo: string): Arte => ({ ...ARTE_PADRAO, fundo: { ...ARTE_PADRAO.fundo, tipo: 'LISO' }, corFundo })
  assert.equal(textoDoContraste(contrasteDoNome(liso('#000000'))), '21,0:1')
  assert.equal(travaDaArte(liso('#000000')), null)
  assert.equal(travaDaArte(liso('#F4F2EC'))?.startsWith('Nome ilegível sobre o fundo: contraste 1,'), true)
  const foto = (escurecer: number): Arte => ({ ...ARTE_PADRAO, fundo: { tipo: 'FOTO', fotoChave: 'f1', fotoUrl: null, escurecer } })
  assert.equal(travaDaArte(foto(60)), null)
  assert.notEqual(travaDaArte(foto(20)), null)
  assert.equal(travaDaArte({ ...foto(60), fundo: { ...foto(60).fundo, fotoChave: null } }), 'Suba a foto do fundo ou escolha outro fundo.')
  assert.equal(travaDaArte({ ...ARTE_PADRAO, fita: 'x'.repeat(25) }), 'A fita tem até 24 letras.')
})

test('arquivo fora da regra é recusado antes de enviar', () => {
  assert.equal(problemaDaArte('CAMPEONATO', 'image/jpeg', 1000, [500, 500]), 'Use PNG.')
  assert.equal(problemaDaArte('CAMPEONATO', 'image/png', 2_500_000, [500, 500]), 'A imagem pode ter até 2 MB.')
  assert.equal(problemaDaArte('CAMPEONATO_TEXTURA', 'image/png', 300_000, [64, 64]), 'A imagem pode ter até 200 KB.')
  assert.equal(problemaDaArte('CAMPEONATO_FUNDO', 'image/jpeg', 500_000, [1000, 900]), 'A foto precisa ter 1080 × 900 (essa tem 1000 × 900).')
  assert.equal(problemaDaArte('POST', 'image/png', 500_000, [1000, 1000]), 'A imagem precisa ser 4:5 (em pé), como o post no app.')
  assert.equal(problemaDaArte('POST', 'image/png', 500_000, [1080, 1350]), null)
  assert.equal(problemaDaArte('MOMENTO_FOTO', 'image/gif', 10, null), 'Use JPG ou PNG.')
})

test('Onde: quadra da Squad traz a coordenada, endereço não; o pino se arrasta e a frase usa o raioKm', () => {
  assert.deepEqual(lerQuadras([{ quadraId: 'q1', nome: 'Arena', latitude: -25.4, longitude: -49.2 }, { quadraId: 'q2' }]), [
    { quadraId: 'q1', nome: 'Arena', endereco: '', latitude: -25.4, longitude: -49.2 },
  ])
  assert.deepEqual(lerLugares([{ id: 'l1', titulo: 'Rua A', descricao: 'Curitiba' }, { id: 'l2' }]), [{ id: 'l1', titulo: 'Rua A', descricao: 'Curitiba' }])
  const p = moverPino(0, 0, 100, 0)
  assert.equal(p.latitude, 0)
  assert.equal(p.longitude, 0.003593)
  assert.equal(moverPino(0, 0, 0, 100).latitude, -0.003593)
  assert.equal(fraseDoExplorar('Futebol', 15), 'Aparece no Explorar para quem joga futebol até 15 km daqui')
  assert.equal(fraseDoExplorar('Vôlei', 7.5), 'Aparece no Explorar para quem joga vôlei até 7,5 km daqui')
})
