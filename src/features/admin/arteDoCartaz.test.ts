import assert from 'node:assert/strict'
import { test } from 'node:test'
import {
  aplicarModelo,
  AJUSTE_PADRAO,
  ajusteValido,
  recorteCentral,
  ARTE_PADRAO,
  comForca,
  CONTRASTE_MINIMO,
  FORCA_MIN,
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
import { lerEnderecoDoPonto, linkDoLugar, temNomeProprio, moverPino, fraseDoExplorar, ladrilhos, lerLugarResolvido, lerLugares, lerQuadras } from './local.ts'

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
  assert.equal(problemaDaArte('CAMPEONATO', 'image/png', 4_500_000, [500, 500]), 'A imagem pode ter até 4 MB.')
  assert.equal(problemaDaArte('CAMPEONATO_TEXTURA', 'image/png', 4_100_000, [64, 64]), 'A imagem pode ter até 4 MB.')
  assert.equal(problemaDaArte('CAMPEONATO_FUNDO', 'image/jpeg', 500_000, [1000, 900]), 'A foto precisa ter pelo menos 1080 × 900 (essa tem 1000 × 900).')
  assert.equal(problemaDaArte('POST', 'image/png', 500_000, [1000, 1000]), 'A imagem precisa ser 4:5 (em pé), como o post no app.')
  assert.equal(problemaDaArte('POST', 'image/png', 500_000, [1080, 1350]), null)
  assert.equal(problemaDaArte('MOMENTO_FOTO', 'image/gif', 10, null), 'Use JPG ou PNG.')
})

test('Onde: quadra da Squad traz a coordenada, endereço resolvido também; o pino se arrasta e a frase usa o raioKm', () => {
  assert.deepEqual(lerQuadras([{ quadraId: 'q1', nome: 'Arena', latitude: -25.4, longitude: -49.2 }, { quadraId: 'q2' }]), [
    { quadraId: 'q1', nome: 'Arena', endereco: '', latitude: -25.4, longitude: -49.2 },
  ])
  assert.deepEqual(lerLugares([{ id: 'l1', titulo: 'Rua A', descricao: 'Curitiba' }, { id: 'l2' }]), [{ id: 'l1', titulo: 'Rua A', descricao: 'Curitiba' }])
  const p = moverPino(0, 0, 100, 0)
  assert.equal(p.latitude, 0)
  assert.equal(p.longitude, 0.002146)
  assert.equal(moverPino(0, 0, 0, 100).latitude, -0.002146)
  // Ir e voltar o mesmo tanto devolve o ponto: o pino não escorrega ao ser solto.
  const ida = moverPino(-25.4284, -49.2733, 37, -21)
  const volta = moverPino(ida.latitude, ida.longitude, -37, 21)
  assert.ok(Math.abs(volta.latitude + 25.4284) < 1e-5 && Math.abs(volta.longitude + 49.2733) < 1e-5)
  assert.deepEqual(lerLugarResolvido({ endereco: 'Rua A - Curitiba', latitude: -25.4, longitude: -49.2 }), { endereco: 'Rua A - Curitiba', latitude: -25.4, longitude: -49.2 })
  assert.equal(lerLugarResolvido({ endereco: 'Rua A' }), null)
  // 9 x 5 ladrilhos, e o ponto cai dentro do ladrilho do meio; com zoom, o mesmo arrasto anda menos.
  const l = ladrilhos(-25.4284, -49.2733)
  assert.equal(l.length, 45)
  const meio = l[22]
  assert.ok(Math.abs(moverPino(0, 0, 100, 0, 17).longitude - 0.001073) < 1e-6)
  assert.match(ladrilhos(0, 0, 18)[0].url, /^https:\/\/tile\.openstreetmap\.org\/18\//)
  assert.ok(meio.x <= 0 && meio.x > -256 && meio.y <= 0 && meio.y > -256)
  assert.match(meio.url, /^https:\/\/tile\.openstreetmap\.org\/16\/\d+\/\d+\.png$/)
  assert.equal(fraseDoExplorar('Futebol', 15), 'Aparece no Explorar para quem joga futebol até 15 km daqui')
  assert.equal(fraseDoExplorar('Vôlei', 7.5), 'Aparece no Explorar para quem joga vôlei até 7,5 km daqui')
})

test('conferir no Google Maps busca o nome com o endereço e, sem os dois, a coordenada', () => {
  assert.equal(linkDoLugar('FTM Beach Sports', 'Rua Pedro Gusso, 1306', -25.4, -49.3), 'https://www.google.com/maps/search/?api=1&query=FTM%20Beach%20Sports%2C%20Rua%20Pedro%20Gusso%2C%201306')
  assert.equal(linkDoLugar('', 'Rua Pedro Gusso, 1306', -25.4, -49.3), 'https://www.google.com/maps/search/?api=1&query=Rua%20Pedro%20Gusso%2C%201306')
  assert.equal(linkDoLugar(' ', '  ', -25.4, -49.3), 'https://www.google.com/maps?q=-25.4,-49.3')
  assert.equal(lerEnderecoDoPonto({ endereco: ' Rua A, 1 ' }), 'Rua A, 1')
  assert.equal(lerEnderecoDoPonto({}), null)
})

test('ao arrastar o pino, só o endereço sem nome próprio acompanha o ponto', () => {
  assert.equal(temNomeProprio({ localNome: 'FTM Beach Sports', endereco: 'Rua Pedro Gusso, 1306 - Capão Raso, Curitiba' }), true)
  assert.equal(temNomeProprio({ localNome: 'Rua Pedro Gusso, 1306', endereco: 'Rua Pedro Gusso, 1306 - Capão Raso, Curitiba' }), false)
  assert.equal(temNomeProprio({ localNome: '', endereco: 'Rua A' }), false)
})

test('ajustes do cartaz: lê dentro dos limites do servidor, completa o que falta e manda no corpo', () => {
  const a = lerArte({ ajustes: { arte: { dx: -80, dy: 12.4, escala: 999, opacidade: 0 }, grafite: { escala: 150 } } })
  assert.deepEqual(a.ajustes.arte, { dx: -50, dy: 12, escala: 300, opacidade: 5 })
  assert.deepEqual(a.ajustes.grafite, { dx: 0, dy: 0, escala: 150, opacidade: 25 })
  assert.deepEqual(a.ajustes.textura, AJUSTE_PADRAO.textura)
  assert.deepEqual(lerArte({}).ajustes, AJUSTE_PADRAO)
  assert.deepEqual(corpoDaArte(a).ajustes, a.ajustes)
  assert.deepEqual(ajusteValido({ dx: Number.NaN }, AJUSTE_PADRAO.arte), AJUSTE_PADRAO.arte)
})

test('cor de destaque: separada do fundo, e sem ela vem a cor principal (arte salva antes)', () => {
  assert.equal(lerArte({ corPrincipal: '#22c55e' }).corDestaque, '#22C55E')
  assert.equal(lerArte({ corPrincipal: '#22c55e', corDestaque: '#a855f7' }).corDestaque, '#A855F7')
  assert.equal(corpoDaArte({ ...ARTE_PADRAO, corDestaque: '#A855F7' }).corDestaque, '#A855F7')
})

test('foto do local: até 4 MB, qualquer medida a partir de 1080 × 900, cortada pelo centro', () => {
  assert.equal(problemaDaArte('CAMPEONATO_FUNDO', 'image/jpeg', 3_900_000, [1200, 1080]), null)
  assert.equal(problemaDaArte('CAMPEONATO_FUNDO', 'image/jpeg', 4_100_000, [4000, 3000]), 'A imagem pode ter até 4 MB.')
  assert.match(problemaDaArte('CAMPEONATO_FUNDO', 'image/png', 1000, [800, 600]) ?? '', /pelo menos 1080 × 900/)
  // 1200 × 1080 é mais alta que 6:5: usa a largura toda e corta 30 px em cima e embaixo.
  assert.deepEqual(recorteCentral(1200, 1080, [1080, 900]), { x: 0, y: 40, l: 1200, a: 1000 })
  // 4000 × 2250 (16:9) é mais larga: usa a altura toda e corta dos lados.
  const r = recorteCentral(4000, 2250, [1080, 900])
  assert.equal(r.a, 2250)
  assert.equal(r.x, (4000 - 2700) / 2)
})

test('força da cor: mistura com o preto do app, entra no contraste e vai no corpo', () => {
  assert.equal(comForca('#FF00CC', 100), '#FF00CC')
  assert.equal(comForca('#FFFFFF', 50), '#878786')
  const clara = { ...ARTE_PADRAO, fundo: { ...ARTE_PADRAO.fundo, tipo: 'LISO' as const }, corFundo: '#F5F5F5' }
  assert.ok(contrasteDoNome(clara) < CONTRASTE_MINIMO)
  assert.ok(contrasteDoNome({ ...clara, forcaDaCor: 30 }) >= CONTRASTE_MINIMO)
  assert.equal(lerArte({}).forcaDaCor, 100)
  assert.equal(lerArte({ forcaDaCor: 3 }).forcaDaCor, FORCA_MIN)
  assert.equal(corpoDaArte({ ...ARTE_PADRAO, forcaDaCor: 40 }).forcaDaCor, 40)
})
