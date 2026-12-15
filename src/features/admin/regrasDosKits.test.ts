import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ApiError } from '../../core/api/http.ts'
import {
  avisoDeUso, camadasMexiveis, conferenciasDaFonte, contrasteDoNome, corpoDoKit, erroDaFonte, errosDoKit, estadoDoContraste,
  etiquetaDoKit, faixaDaPagina, lerEnvio, lerFontes, lerHex, lerKit, lerListaDeKits, linhaDaOrigem, nomeDaFonte,
  arquivoDeFonte, paginas, PECAS_VAZIAS, POR_PAGINA, problemaDoArquivo, rotuloDasPecas, tipoDoArquivo, trocarCor,
  type Arquivo,
} from './regrasDosKits.ts'
import { ITENS_DO_MENU } from './menu.ts'
import { nomeDaTela, rotaDoAdmin } from './rotas.ts'

test('o menu tem "Kits de perfil", e /admin/kits abre a biblioteca, /novo e /{id} o editor', () => {
  assert.equal(ITENS_DO_MENU.find((i) => i.chave === 'kits')?.para, '/admin/kits')
  assert.deepEqual(rotaDoAdmin('/admin/kits'), { tela: 'kits' })
  assert.deepEqual(rotaDoAdmin('/admin/kits/novo'), { tela: 'kit', id: null })
  assert.deepEqual(rotaDoAdmin('/admin/kits/k1'), { tela: 'kit', id: 'k1' })
  assert.equal(nomeDaTela('/admin/kits/k1'), 'Kits de perfil')
})

test('a biblioteca lê cada cartão com situação, origem e peças, e conta as abas', () => {
  const lista = lerListaDeKits({
    itens: [
      { id: 'k1', nome: 'Fuligem · Campeão', situacao: 'EM_USO', miniaturaUrl: 'https://cdn/k1.png', origem: 'Campeonato Fuligem', usadoPor: 9, pecas: ['EFEITO', 'CAPA', 'PALETA', 'NOVA_PECA'] },
      { id: 'k2', nome: 'Copa de Verão', situacao: 'RASCUNHO', miniaturaUrl: 'javascript:alert(1)', origem: 'Ainda sem prêmio', usadoPor: 0, pecas: ['MOLDURA'] },
      { id: 'k3', situacao: 'OUTRA' },
      null,
    ],
    total: 14,
    porSituacao: { EM_USO: 9, RASCUNHO: 2, MODELO: 3 },
  })
  assert.equal(lista.itens.length, 2)
  assert.equal(lista.total, 14)
  assert.deepEqual(lista.porSituacao, { EM_USO: 9, RASCUNHO: 2, MODELO: 3 })
  const [fuligem, copa] = lista.itens
  assert.equal(rotuloDasPecas(fuligem.pecas), 'CAPA · CORES · EFEITO')
  assert.equal(linhaDaOrigem(fuligem), 'Campeonato Fuligem · 9 pessoas')
  assert.equal(linhaDaOrigem(copa), 'Ainda sem prêmio')
  assert.equal(copa.miniaturaUrl, null)
  assert.deepEqual(etiquetaDoKit('EM_USO'), { texto: 'EM USO', classe: 'vd' })
  assert.deepEqual(etiquetaDoKit('EM_USO', 9), { texto: 'EM USO · 9 PESSOAS', classe: 'vd' })
  assert.equal(etiquetaDoKit('RASCUNHO').texto, 'RASCUNHO')
  assert.equal(etiquetaDoKit('MODELO').texto, 'MODELO')
  assert.deepEqual(lerListaDeKits(null), { itens: [], total: 0, pastas: [], porSituacao: { EM_USO: 0, RASCUNHO: 0, MODELO: 0 } })
  const comPastas = lerListaDeKits({ itens: [{ id: 'k1', situacao: 'MODELO', pasta: 'Fuligem' }], pastas: [{ nome: 'Fuligem', kits: 4 }, { kits: 2 }] })
  assert.equal(comPastas.itens[0].pasta, 'Fuligem')
  assert.deepEqual(comPastas.pastas, [{ nome: 'Fuligem', kits: 4 }])
})

test('a biblioteca mostra 6 por página, com a faixa e os números do rodapé', () => {
  assert.equal(POR_PAGINA, 6)
  assert.equal(faixaDaPagina(1, 14), '1–6 de 14')
  assert.equal(faixaDaPagina(3, 14), '13–14 de 14')
  assert.deepEqual(paginas(1, 14), [1, 2, 3])
  assert.deepEqual(paginas(1, 0), [1])
  assert.deepEqual(paginas(10, 120), [8, 9, 10, 11, 12])
  assert.deepEqual(paginas(20, 120), [16, 17, 18, 19, 20])
})

test('kit em uso avisa quantas pessoas mudam ao salvar; sem ninguém, sem aviso', () => {
  assert.equal(avisoDeUso(9), 'Este kit já está em 9 perfis. Salvar muda o perfil dessas pessoas na hora.')
  assert.equal(avisoDeUso(1), 'Este kit já está em 1 perfil. Salvar muda o perfil dessa pessoa na hora.')
  assert.equal(avisoDeUso(0), null)
})

test('o editor lê o kit do servidor e manda de volta só as chaves, com peça ausente como null', () => {
  const kit = lerKit({
    id: 'k1', nome: 'Fuligem · Campeão', rascunho: false, situacao: 'EM_USO', usadoPor: 9,
    pecas: {
      capa: { arquivoChave: 'painel/artes/capa.png', animada: false, url: 'https://cdn/capa.png', contraste: 9.42 },
      moldura: { arquivoChave: 'painel/artes/moldura.json', animada: true, url: 'https://cdn/moldura.json' },
      selo: null,
      paleta: { principal: '#ff6a1a', destaque: '#FBBF24' },
      textura: { chave: 'BRASA', arquivoChave: null, url: null },
      fonteNome: { fonteId: 'f1' },
      efeito: { chave: null, arquivoChave: 'painel/artes/efeito.json', url: 'https://cdn/efeito.json' },
    },
  })
  assert.ok(kit)
  assert.equal(kit.pecas.capa?.contraste, 9.42)
  assert.equal(kit.pecas.capa?.nome, 'capa.png')
  assert.equal(kit.pecas.moldura?.animada, true)
  assert.deepEqual(kit.pecas.paleta, { principal: '#FF6A1A', destaque: '#FBBF24' })
  assert.deepEqual(corpoDoKit('  Fuligem · Campeão ', false, kit.pecas), {
    nome: 'Fuligem · Campeão',
    rascunho: false,
    pecas: {
      capa: { arquivoChave: 'painel/artes/capa.png', ajuste: { dx: 0, dy: 0, escala: 100, opacidade: 100 } },
      moldura: { arquivoChave: 'painel/artes/moldura.json' },
      selo: null,
      paleta: { principal: '#FF6A1A', destaque: '#FBBF24' },
      textura: { chave: 'BRASA', ajuste: { dx: 0, dy: 0, escala: 100, opacidade: 55 } },
      fonteNome: { fonteId: 'f1' },
      efeito: { arquivoChave: 'painel/artes/efeito.json' },
      fundo: null,
      grafite: null,
    },
  })
  assert.deepEqual(corpoDoKit('Novo', true, PECAS_VAZIAS).pecas, {
    capa: null, moldura: null, selo: null, paleta: null, textura: null, fonteNome: null, efeito: null, fundo: null, grafite: null,
  })
  assert.equal(lerKit({ id: 'k1', situacao: 'X' }), null)
})

test('fundo da página, grafite e ajustes das camadas vão e voltam do servidor', () => {
  const kit = lerKit({
    id: 'k2', nome: 'Maré', rascunho: false, situacao: 'MODELO', usadoPor: 0,
    pecas: {
      capa: { arquivoChave: 'painel/artes/capa.png', url: 'https://cdn/capa.png', ajuste: { dx: 10, dy: -5, escala: 150, opacidade: 80 } },
      textura: { chave: 'REDE', ajuste: { dx: 3, dy: 4, escala: 999, opacidade: 40 } },
      fundo: { degrade: { angulo: 180, cores: ['#a855f7', '#0e0f0c'] } },
      grafite: { ajuste: { dx: 0, dy: 20, escala: 200, opacidade: 30 } },
    },
  })
  assert.ok(kit)
  assert.deepEqual(kit.pecas.fundo, { degrade: { angulo: 180, cores: ['#A855F7', '#0E0F0C'] } })
  assert.equal(kit.pecas.grafite, true)
  assert.deepEqual(kit.pecas.ajustes.capa, { dx: 10, dy: -5, escala: 150, opacidade: 80 })
  // Fora da faixa do servidor, a escala fica presa no teto.
  assert.equal(kit.pecas.ajustes.textura.escala, 300)
  assert.deepEqual(camadasMexiveis(kit.pecas), ['capa', 'textura', 'grafite'])
  const corpo = corpoDoKit('Maré', false, kit.pecas).pecas
  assert.deepEqual(corpo.fundo, { degrade: { angulo: 180, cores: ['#A855F7', '#0E0F0C'] } })
  assert.deepEqual(corpo.grafite, { ajuste: { dx: 0, dy: 20, escala: 200, opacidade: 30 } })
  // Sem grafite e com fundo liso; sem ajuste, cada camada fica no padrão dela (textura 55%, grafite 25%).
  const liso = lerKit({ id: 'k3', situacao: 'MODELO', pecas: { fundo: { cor: '#22c55e' }, textura: { chave: 'AREIA' } } })
  assert.deepEqual(liso?.pecas.fundo, { cor: '#22C55E' })
  assert.equal(liso?.pecas.grafite, false)
  assert.equal(liso?.pecas.ajustes.textura.opacidade, 55)
  assert.equal(liso?.pecas.ajustes.grafite.opacidade, 25)
  assert.deepEqual(camadasMexiveis(liso!.pecas), ['textura'])
})

test('cor livre: o campo hex aceita com ou sem #, e escolher uma cor completa a paleta com a da Squad', () => {
  assert.equal(lerHex('ff6a1a'), '#FF6A1A')
  assert.equal(lerHex(' #000000 '), '#000000')
  assert.equal(lerHex('#fff'), null)
  assert.equal(lerHex('vermelho'), null)
  assert.deepEqual(trocarCor(null, 'principal', '#ff6a1a'), { principal: '#FF6A1A', destaque: '#FBBF24' })
  assert.deepEqual(trocarCor({ principal: '#111111', destaque: '#222222' }, 'destaque', '#abcdef'), { principal: '#111111', destaque: '#ABCDEF' })
})

/** Uma capa 1080 × 900 de uma cor só, em RGBA. */
function capaLisa(r: number, g: number, b: number, a = 255, largura = 108, altura = 90): Uint8ClampedArray {
  const px = new Uint8ClampedArray(largura * altura * 4)
  for (let i = 0; i < px.length; i += 4) px.set([r, g, b, a], i)
  return px
}

test('o contraste do nome é medido como no servidor: 90º percentil da área do nome, transparente sobre o fundo do app', () => {
  assert.equal(contrasteDoNome(capaLisa(0, 0, 0), 108, 90), 21)
  assert.equal(contrasteDoNome(capaLisa(255, 255, 255), 108, 90), 1)
  const transparente = contrasteDoNome(capaLisa(255, 255, 255, 0), 108, 90)
  assert.ok(transparente > 18.7 && transparente < 18.8, String(transparente))
  // Uma faixa branca na área do nome (mais de 10% dela) derruba o contraste, mesmo com o resto preto.
  const px = capaLisa(0, 0, 0)
  for (let y = 60; y < 64; y++) for (let x = 0; x < 108; x++) px.set([255, 255, 255, 255], (y * 108 + x) * 4)
  assert.equal(contrasteDoNome(px, 108, 90), 1)
  // Branco fora da área do nome não conta.
  const fora = capaLisa(0, 0, 0)
  for (let y = 0; y < 50; y++) for (let x = 0; x < 108; x++) fora.set([255, 255, 255, 255], (y * 108 + x) * 4)
  assert.equal(contrasteDoNome(fora, 108, 90), 21)
})

const capa = (contraste: number | null, animada = false): Arquivo => ({ chave: 'c', url: null, animada, nome: 'c.png', contraste })

test('contraste abaixo de 4,5:1 trava "Salvar kit" e mostra a medida embaixo; acima, libera', () => {
  assert.deepEqual(estadoDoContraste(capa(9.42)), { texto: 'Nome legível sobre a capa · contraste 9,4:1', ok: true, trava: false })
  assert.equal(estadoDoContraste(capa(4.5)).trava, false)
  const ruim = estadoDoContraste(capa(2.13))
  assert.equal(ruim.trava, true)
  assert.match(ruim.texto, /contraste 2,1:1, o mínimo é 4,5:1/)
  assert.equal(estadoDoContraste(null).trava, false)
  assert.equal(estadoDoContraste(capa(null, true)).trava, false)
  assert.equal(estadoDoContraste(capa(null)).trava, false)
})

test('cada peça confere tipo, tamanho e medida antes de subir, com a regra do servidor', () => {
  assert.equal(tipoDoArquivo('Capa.JPEG'), 'image/jpeg')
  assert.equal(tipoDoArquivo('chamas.json'), 'application/json')
  assert.equal(tipoDoArquivo('fonte.ttf'), null)
  assert.equal(problemaDoArquivo('KIT_CAPA', 'image/jpeg', 410_000, [1080, 900]), null)
  assert.equal(problemaDoArquivo('KIT_CAPA', 'image/png', 1_200_000, [1080, 900]), 'A imagem pode ter até 1 MB.')
  assert.equal(problemaDoArquivo('KIT_CAPA', 'image/png', 500_000, [1000, 900]), 'A imagem precisa ter 1080 × 900 (essa tem 1000 × 900).')
  assert.equal(problemaDoArquivo('KIT_CAPA', 'application/json', 310_000, null), 'A animação pode ter até 300 KB.')
  assert.equal(problemaDoArquivo('KIT_MOLDURA', 'image/jpeg', 100, null), 'Use PNG ou Lottie (JSON).')
  assert.equal(problemaDoArquivo('KIT_MOLDURA', 'image/png', 200_000, [512, 512]), null)
  assert.equal(problemaDoArquivo('KIT_SELO', 'application/json', 100, null), 'Use PNG.')
  assert.equal(problemaDoArquivo('KIT_SELO', 'image/png', 151_000, [256, 256]), 'A imagem pode ter até 150 KB.')
  assert.equal(problemaDoArquivo('KIT_TEXTURA', 'image/png', 210_000, [64, 64]), 'A imagem pode ter até 200 KB.')
  assert.equal(problemaDoArquivo('KIT_EFEITO', 'image/png', 100, [1, 1]), 'Use Lottie (JSON).')
  assert.equal(problemaDoArquivo('KIT_EFEITO', 'application/json', 299_000, null), null)
})

test('erro ao salvar: peça recusada cai na seção dela; nome ilegível vai no rodapé', () => {
  const peca = new ApiError(400, { codigo: 'PECA_INVALIDA', mensagem: 'A capa precisa ter 1080 × 900.', campos: { 'pecas.capa': 'A capa precisa ter 1080 × 900.' } })
  assert.deepEqual(errosDoKit(peca), { campos: { capa: 'A capa precisa ter 1080 × 900.' }, geral: null })
  const fonte = new ApiError(400, { codigo: 'PECA_INVALIDA', mensagem: 'x', campos: { 'pecas.fonteNome': 'Essa fonte não está na biblioteca.' } })
  assert.equal(errosDoKit(fonte).campos.fonteId, 'Essa fonte não está na biblioteca.')
  const ilegivel = new ApiError(422, { codigo: 'NOME_ILEGIVEL', mensagem: 'O nome em branco fica ilegível sobre a capa (contraste 2,1:1).', campos: { capa: 'x' } })
  assert.equal(errosDoKit(ilegivel).geral, 'O nome em branco fica ilegível sobre a capa (contraste 2,1:1).')
  assert.match(errosDoKit(new ApiError(500, null)).geral ?? '', /servidor/)
})

test('subir fonte: cada erro do contrato aparece no lugar dele da janela', () => {
  const semPortugues = erroDaFonte(new ApiError(422, { codigo: 'FONTE_SEM_PORTUGUES', mensagem: 'x', faltam: ['ã', 'ç'] }))
  assert.deepEqual(semPortugues, { onde: 'letras', texto: 'Faltam letras do português: ã ç. Escolha outra fonte.' })
  assert.deepEqual(erroDaFonte(new ApiError(422, { codigo: 'FONTE_INVALIDA', mensagem: 'Não deu para abrir essa fonte.' })),
    { onde: 'arquivo', texto: 'Não deu para abrir essa fonte.' })
  assert.equal(erroDaFonte(new ApiError(422, { codigo: 'LICENCA_NAO_CONFIRMADA', mensagem: 'x' })).onde, 'licenca')
  assert.equal(erroDaFonte(new ApiError(400, { codigo: 'VALIDACAO', mensagem: 'A fonte pode ter até 2 MB.' })).texto, 'A fonte pode ter até 2 MB.')
  assert.equal(erroDaFonte(new TypeError('Failed to fetch')).onde, 'geral')
})

test('subir fonte: o que o servidor conferiu, o nome tirado do arquivo e o arquivo aceito', () => {
  assert.deepEqual(conferenciasDaFonte(38_000), [
    'Abriu e foi recriada limpa no servidor',
    'Tem todas as letras do português: á à â ã é ê í ó ô õ ú ç',
    'Cortada para 38 KB',
  ])
  assert.equal(nomeDaFonte('Bungee-Regular.ttf'), 'Bungee')
  assert.equal(nomeDaFonte('Spray_Bold.otf'), 'Spray')
  assert.equal(nomeDaFonte('Minha Fonte.woff2'), 'Minha Fonte')
  assert.equal(arquivoDeFonte('Bungee.ttf', 132_000), null)
  assert.equal(arquivoDeFonte('Bungee.woff', 132_000), 'Use uma fonte TTF, OTF ou WOFF2.')
  assert.equal(arquivoDeFonte('Grande.otf', 2_100_000), 'A fonte pode ter até 2 MB.')
  const [f] = lerFontes([{ id: 'f1', nome: 'Bungee', tamanho: 38000, url: 'https://cdn/f.ttf', origem: 'Google Fonts', licenca: 'OFL', subidaPor: { nome: 'Arthur' }, subidaEm: '2026-12-02T10:00:00Z', usadaEm: ['Fuligem · Campeão'] }, { nome: 'sem id' }])
  assert.equal(f.licenca, 'OFL')
  assert.equal(f.subidaPor, 'Arthur')
  assert.deepEqual(f.usadaEm, ['Fuligem · Campeão'])
})

test('o link de envio só vale com chave e endereço https, e leva os cabeçalhos assinados', () => {
  assert.deepEqual(lerEnvio({ chave: 'k', url: 'https://r2/k?sig', cabecalhos: { 'content-type': 'image/png', x: 1 }, expiraEm: 'z' }),
    { chave: 'k', url: 'https://r2/k?sig', cabecalhos: { 'content-type': 'image/png' } })
  assert.equal(lerEnvio({ chave: 'k', url: 'ftp://x' }), null)
  assert.equal(lerEnvio(null), null)
})
