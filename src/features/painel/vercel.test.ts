import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'

type Header = { key: string; value: string }
type Regra = { source: string; headers: Header[] }
type Config = { rewrites?: { source: string; destination: string }[]; headers?: Regra[] }

const config = JSON.parse(readFileSync(new URL('../../../vercel.json', import.meta.url), 'utf8')) as Config

// Aproximação do path-to-regexp que a Vercel usa no "source": cobre os formatos
// "/(.*)", "/painel/:path*", "/painel/:path" e "/painel(.*)".
function casa(source: string, caminho: string): boolean {
  const regex = source
    .replace(/\/:\w+\*/g, '(?:/.*)?')
    .replace(/\/:\w+\+/g, '/.+')
    .replace(/:\w+/g, '[^/]+')
  return new RegExp(`^${regex}$`).test(caminho)
}

function valoresDoHeader(caminho: string, nome: string): string[] {
  return (config.headers ?? [])
    .filter((regra) => casa(regra.source, caminho))
    .flatMap((regra) => regra.headers)
    .filter((h) => h.key.toLowerCase() === nome.toLowerCase())
    .map((h) => h.value)
}

function diretivas(csp: string): Map<string, string[]> {
  const mapa = new Map<string, string[]>()
  for (const parte of csp.split(';')) {
    const [nome, ...valores] = parte.trim().split(/\s+/)
    if (nome) mapa.set(nome.toLowerCase(), valores)
  }
  return mapa
}

function cspDe(caminho: string): Map<string, string[]> {
  const valores = valoresDoHeader(caminho, 'Content-Security-Policy')
  assert.equal(valores.length, 1, `esperava um único Content-Security-Policy em ${caminho}`)
  return diretivas(valores[0])
}

const rotas = ['/', '/termos', '/privacidade', '/excluir-conta', '/painel', '/painel/entrar', '/painel/locais/a1', '/admin', '/admin/x']

test('todas as rotas mandam Content-Security-Policy', () => {
  for (const rota of rotas) cspDe(rota)
})

test('o CSP não libera script inline, eval nem qualquer origem', () => {
  for (const rota of rotas) {
    const csp = cspDe(rota)
    const script = csp.get('script-src') ?? csp.get('default-src')
    assert.ok(script, `sem script-src nem default-src em ${rota}`)
    assert.ok(script.includes("'self'"), `script-src sem 'self' em ${rota}`)
    for (const proibido of ["'unsafe-inline'", "'unsafe-eval'", '*', 'http:', 'https:', 'data:']) {
      assert.ok(!script.includes(proibido), `script-src libera ${proibido} em ${rota}`)
    }
  }
})

test('o CSP tem default-src e não deixa a página ser embutida em frame', () => {
  for (const rota of rotas) {
    const csp = cspDe(rota)
    assert.ok(csp.has('default-src'), `sem default-src em ${rota}`)
    assert.deepEqual(csp.get('frame-ancestors'), ["'none'"], `frame-ancestors diferente de 'none' em ${rota}`)
  }
})

test('o CSP restringe para onde o front pode fazer requisição', () => {
  const csp = cspDe('/painel')
  const connect = csp.get('connect-src') ?? csp.get('default-src')
  assert.ok(connect, 'sem connect-src nem default-src')
  assert.ok(!connect.includes('*'), 'connect-src libera qualquer origem')
})

// O front só faz fetch para a própria origem e para a API (src/core/api/http.ts).
// Liberar o esquema inteiro deixa um XSS mandar a sessão do sessionStorage para
// qualquer domínio HTTPS, que é justamente o que o CSP deveria barrar.
test('red team: o connect-src não libera qualquer origem HTTPS', () => {
  for (const rota of rotas) {
    const csp = cspDe(rota)
    const connect = csp.get('connect-src') ?? csp.get('default-src') ?? []
    for (const proibido of ['https:', 'http:', 'wss:', 'ws:']) {
      assert.ok(!connect.includes(proibido), `connect-src libera o esquema ${proibido} inteiro em ${rota}`)
    }
  }
})

// Kits de perfil (w14): cada peça e cada fonte sobem do navegador direto ao armazenamento (PUT no link assinado de
// /admin/artes/envio e /admin/fontes/envio, em src/features/admin/api.ts), num domínio que não é o da API.
test('red team: o connect-src do painel libera o PUT no armazenamento, além da API', () => {
  const connect = cspDe('/admin/kits/k1').get('connect-src') ?? []
  const outros = connect.filter((o) => o !== "'self'" && o !== 'https://api.squadsport.com.br')
  assert.ok(outros.length > 0, `connect-src só libera ${connect.join(' ')}: o envio da capa, da moldura e da fonte é barrado`)
})

// A prévia do kit mostra a peça recém-escolhida por URL.createObjectURL (src/features/admin/envioDePeca.ts).
test('red team: o img-src do painel libera blob:, para a prévia mostrar a peça que acabou de subir', () => {
  const img = cspDe('/admin/kits/k1').get('img-src') ?? []
  assert.ok(img.includes('blob:'), `img-src é ${img.join(' ')}: a capa, a moldura e o selo somem da prévia`)
})

// O seletor de fonte e a prévia carregam a fonte do kit pela url de GET /admin/fontes (FontFace em Kit.tsx).
test('red team: o font-src do painel libera as fontes do kit, que vêm do armazenamento', () => {
  const font = cspDe('/admin/kits/k1').get('font-src') ?? []
  assert.ok(font.some((o) => o !== "'self'"), `font-src é ${font.join(' ')}: o nome nunca aparece na fonte do kit`)
})

test('as rotas do painel e da fila da equipe mandam noindex, nofollow', () => {
  for (const rota of ['/painel', '/painel/', '/painel/entrar', '/painel/locais/a1/quadras/q1', '/admin', '/admin/x']) {
    const valores = valoresDoHeader(rota, 'X-Robots-Tag').join(',').replace(/\s/g, '')
    assert.ok(valores.includes('noindex'), `sem noindex em ${rota}`)
    assert.ok(valores.includes('nofollow'), `sem nofollow em ${rota}`)
  }
})

test('a landing, os documentos legais e o /excluir-conta continuam indexáveis', () => {
  for (const rota of ['/', '/termos', '/privacidade', '/excluir-conta']) {
    assert.deepEqual(valoresDoHeader(rota, 'X-Robots-Tag'), [], `X-Robots-Tag indevido em ${rota}`)
  }
})

test('o rewrite da SPA para o index.html continua', () => {
  assert.deepEqual(config.rewrites, [{ source: '/(.*)', destination: '/index.html' }])
})
