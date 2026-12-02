import assert from 'node:assert/strict'
import { readFileSync, readdirSync } from 'node:fs'
import { test } from 'node:test'

const css = readFileSync(new URL('../../index.css', import.meta.url), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '')

// Regras sem chave aninhada: pega também as que estão dentro de @media.
const regras = [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map(([, seletor, corpo]) => ({
  seletor: seletor.trim(),
  corpo,
}))

const fundoVerde = /background(-color)?\s*:\s*var\(--green\)/

test('todo fundo verde declara a cor do texto com --ink-sobre-marca', () => {
  const verdes = regras.filter((r) => fundoVerde.test(r.corpo))
  assert.ok(verdes.length > 0, 'nenhuma regra com fundo verde encontrada em index.css')
  for (const r of verdes) {
    // Sem cor própria, o texto herda --ink, que no tema escuro é claro e some no verde.
    assert.match(r.corpo, /(^|[;\s])color\s*:\s*var\(--ink-sobre-marca\)/, `"${r.seletor}" tem fundo verde sem color: var(--ink-sobre-marca)`)
  }
})

test('o botão de envio (verde) não usa --ink como cor do texto', () => {
  const submit = regras.filter((r) => r.seletor.includes("button[type='submit']") && fundoVerde.test(r.corpo))
  assert.ok(submit.length > 0, "regra de button[type='submit'] com fundo verde não encontrada")
  for (const r of submit) {
    assert.doesNotMatch(r.corpo, /(^|[;\s])color\s*:\s*var\(--ink\)/)
    assert.match(r.corpo, /(^|[;\s])color\s*:\s*var\(--ink-sobre-marca\)/)
  }
})

test('os componentes do painel não têm cor solta: só tokens de index.css', () => {
  const pasta = new URL('./', import.meta.url)
  const arquivos = readdirSync(pasta).filter((f) => f.endsWith('.tsx'))
  assert.ok(arquivos.length > 0)
  for (const f of arquivos) {
    const fonte = readFileSync(new URL(f, pasta), 'utf8')
    assert.doesNotMatch(fonte, /#[0-9a-fA-F]{3,8}\b|\b(rgb|rgba|hsl|hsla)\(/, `${f} tem cor fora dos tokens`)
  }
})
