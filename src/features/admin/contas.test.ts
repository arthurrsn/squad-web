import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { ApiError } from '../../core/api/http.ts'
import { aguardar, erroDoCodigo, erroDoLogin, perdeuOPainel, SENHA_ERRADA } from './erros.ts'
import type { Eu } from './eu.ts'
import {
  arrobaConfere,
  botoesDaFicha,
  detalheDoItem,
  etiquetaDaFicha,
  filtrarHistorico,
  lerFicha,
  linkDasDenuncias,
  linkDosChamados,
  MOTIVOS,
  ROTULO_DA_ACAO,
  tipoDeConta,
  type Ficha,
} from './regrasDaConta.ts'

const DONO: Eu = { userId: 'eu-dono', nome: 'Arthur', nivel: 'DONO', podeMexerNaEquipe: true, podeCriarCampeonato: true }
const ADMIN: Eu = { userId: 'eu-admin', nome: 'Davi', nivel: 'ADMIN', podeMexerNaEquipe: true, podeCriarCampeonato: true }
const MEMBRO: Eu = { userId: 'eu-membro', nome: 'Marcos', nivel: 'MEMBRO_EQUIPE', podeMexerNaEquipe: false, podeCriarCampeonato: false }

const base = {
  userId: 'u1',
  nome: 'Rafa Lima',
  arroba: 'rafalima',
  fotoUrl: 'https://fotos.squad/u1.jpg',
  emailMascarado: 'r•••••@hotmail.com',
  desde: '2026-01-03T10:00:00Z',
  situacao: 'ATIVA',
  suspensaAte: null,
  papel: 'PADRAO',
  partidas: 31,
  posts: 58,
  denunciasRecebidas: 9,
  chamados: 1,
  bloqueadaPor: 0,
  genero: 'F',
  historico: [
    { tipo: 'PUNICAO', titulo: 'Suspensa por 7 dias', detalhe: 'Ofensa ou assédio.', porQuem: { userId: 'x', nome: 'Arthur', nivel: 'DONO' }, em: '2026-12-07T10:00:00Z' },
    { tipo: 'CONTESTACAO', titulo: 'Contestou a remoção do post', detalhe: '"Era brincadeira."', porQuem: null, em: '2026-12-06T10:00:00Z' },
    { tipo: 'CHAMADO', titulo: 'Abriu o chamado #0871 · Conta', detalhe: null, porQuem: { nome: 'Marcos', nivel: 'MEMBRO_EQUIPE' }, em: '2026-11-02T10:00:00Z' },
    { tipo: 'CONTA', titulo: 'Criou a conta', detalhe: 'Cadastro com e-mail', porQuem: null, em: '2026-01-03T10:00:00Z' },
    { tipo: 'OUTRO', titulo: 'ignorado', em: '2026-01-01T10:00:00Z' },
  ],
}

const ficha = (mudancas: Record<string, unknown> = {}): Ficha => {
  const f = lerFicha({ ...base, ...mudancas })
  assert.ok(f)
  return f
}

const acoes = (f: Ficha, eu: Eu) => botoesDaFicha(f, eu).botoes.map((b) => `${b.acao}${b.travado ? ':travado' : ''}`)

test('a ficha lê o e-mail mascarado, o tipo de conta e o histórico; o gênero nunca entra', () => {
  const f = ficha()
  assert.equal(f.emailMascarado, 'r•••••@hotmail.com')
  assert.equal(tipoDeConta(f.papel), 'Jogador')
  assert.equal(tipoDeConta('DONO_QUADRA'), 'Dono de quadra')
  assert.equal(tipoDeConta('MEMBRO_EQUIPE'), 'Membro da equipe')
  assert.equal(f.historico.length, 4)
  assert.ok(!('genero' in f))
  assert.equal(f.historicoOculto, false)
  assert.equal(ficha({ papel: 'DONO', historico: [], historicoOculto: true }).historicoOculto, true)
  assert.equal(lerFicha({ nome: 'sem id' }), null)
})

test('atalhos da ficha: Denúncias recebidas abre a fila filtrada e Chamados abre o Atendimento buscando o @', () => {
  assert.equal(linkDasDenuncias('u1'), '/admin/denuncias?conta=u1')
  assert.equal(linkDosChamados('rafalima'), '/admin/atendimento?busca=%40rafalima')
  assert.equal(linkDosChamados(null), null)
})

test('o histórico filtra Tudo, Punições, Contestações, Chamados e Conta, dizendo quem fez', () => {
  const f = ficha()
  assert.equal(filtrarHistorico(f.historico, 'TUDO').length, 4)
  assert.deepEqual(filtrarHistorico(f.historico, 'PUNICAO').map((i) => i.titulo), ['Suspensa por 7 dias'])
  assert.equal(filtrarHistorico(f.historico, 'CONTESTACAO').length, 1)
  assert.equal(filtrarHistorico(f.historico, 'CHAMADO').length, 1)
  assert.equal(filtrarHistorico(f.historico, 'CONTA').length, 1)
  assert.equal(detalheDoItem(f.historico[0]), 'Ofensa ou assédio. Por Arthur (Dono da Squad).')
  assert.equal(detalheDoItem(f.historico[2]), 'Por Marcos (Membro da equipe).')
})

test('conta ativa: Suspender, Tornar dono de quadra, Adicionar à equipe (só administrador) e Banir', () => {
  assert.deepEqual(acoes(ficha(), ADMIN), ['suspender', 'dono', 'equipe', 'banir'])
  assert.deepEqual(acoes(ficha(), DONO), ['suspender', 'dono', 'equipe', 'banir'])
  assert.deepEqual(acoes(ficha(), MEMBRO), ['dono'])
  assert.deepEqual(etiquetaDaFicha(ficha()), { texto: 'CONTA ATIVA', classe: 'ok' })
  // Dono de quadra não entra na equipe; pode voltar a ser conta comum.
  assert.deepEqual(acoes(ficha({ papel: 'DONO_QUADRA' }), ADMIN), ['suspender', 'semDono', 'banir'])
})

test('conta suspensa: Encerrar a suspensão, Tornar dono de quadra e Banir', () => {
  const f = ficha({ situacao: 'SUSPENSA', suspensaAte: '2026-12-14T12:00:00Z' })
  assert.deepEqual(acoes(f, ADMIN), ['encerrar', 'dono', 'banir'])
  // O membro não pune: não vê Encerrar nem Banir.
  assert.deepEqual(acoes(f, MEMBRO), ['dono'])
  assert.deepEqual(etiquetaDaFicha(f), { texto: 'SUSPENSA ATÉ 14 DEZ', classe: 'sus' })
})

test('conta banida: só Liberar e-mail, dizendo que a conta não volta', () => {
  const f = ficha({ situacao: 'BANIDA', nome: null, arroba: null })
  assert.deepEqual(acoes(f, DONO), ['liberar'])
  assert.match(ROTULO_DA_ACAO.liberar, /a conta não volta/)
  assert.ok(!Object.values(ROTULO_DA_ACAO).some((r) => /desfazer banimento/i.test(r)))
})

test('ficha de membro: etiqueta roxa; o Dono vê Tornar administrador e Tirar da equipe, e não dá para punir', () => {
  const f = ficha({ papel: 'MEMBRO_EQUIPE' })
  assert.deepEqual(etiquetaDaFicha(f), { texto: 'MEMBRO DA EQUIPE', classe: 'eq' })
  assert.deepEqual(acoes(f, DONO), ['tornarAdmin', 'tirar'])
  assert.match(botoesDaFicha(f, DONO).aviso ?? '', /não pode ser suspensa nem banida/)
})

test('o administrador vê na ficha de membro só Tirar da equipe, com Tornar administrador travado', () => {
  const r = botoesDaFicha(ficha({ papel: 'MEMBRO_EQUIPE' }), ADMIN)
  assert.deepEqual(r.botoes.map((b) => `${b.acao}${b.travado ? ':travado' : ''}`), ['tornarAdmin:travado', 'tirar'])
  assert.match(r.aviso ?? '', /Só o Dono da Squad promove a administrador/)
})

test('membro vê os botões de equipe travados com "Só administrador mexe na equipe"', () => {
  const r = botoesDaFicha(ficha({ papel: 'MEMBRO_EQUIPE' }), MEMBRO)
  assert.ok(r.botoes.every((b) => b.travado))
  assert.match(r.aviso ?? '', /Só administrador mexe na equipe/)
  const admin = botoesDaFicha(ficha({ papel: 'ADMIN' }), MEMBRO)
  assert.ok(admin.botoes.every((b) => b.travado))
})

test('red team: membro na ficha de administrador vê "Só administrador mexe na equipe" (w11-contas-membro-ve-administrador)', () => {
  const r = botoesDaFicha(ficha({ papel: 'ADMIN' }), MEMBRO)
  assert.deepEqual(r.botoes.map((b) => `${b.acao}${b.travado ? ':travado' : ''}`), ['tornarMembro:travado', 'tirar:travado'])
  assert.match(r.aviso ?? '', /Só administrador mexe na equipe/)
  assert.doesNotMatch(r.aviso ?? '', /Só o Dono da Squad muda ou tira administrador/)
})

test('ficha de administrador: etiqueta amarela; o Dono vê Tornar membro e Tirar; o administrador vê travado', () => {
  const f = ficha({ papel: 'ADMIN' })
  assert.deepEqual(etiquetaDaFicha(f), { texto: 'ADMINISTRADOR', classe: 'adm' })
  assert.deepEqual(acoes(f, DONO), ['tornarMembro', 'tirar'])
  const r = botoesDaFicha(f, ADMIN)
  assert.deepEqual(r.botoes.map((b) => b.travado), [true, true])
  assert.match(r.aviso ?? '', /Só o Dono da Squad muda ou tira administrador/)
})

test('ficha do Dono: etiqueta verde e nenhum botão de equipe', () => {
  const f = ficha({ papel: 'DONO' })
  assert.deepEqual(etiquetaDaFicha(f), { texto: 'DONO DA SQUAD', classe: 'dono' })
  const r = botoesDaFicha(f, DONO)
  assert.deepEqual(r.botoes, [])
  assert.match(r.aviso ?? '', /Ninguém tira nem muda o Dono pelo painel/)
})

test('ninguém tira a si mesmo nem muda o próprio nível', () => {
  const eu = ficha({ papel: 'ADMIN', userId: 'eu-admin' })
  const r = botoesDaFicha(eu, ADMIN)
  assert.ok(r.botoes.every((b) => b.travado))
  assert.match(r.aviso ?? '', /não tira a si mesmo/)
})

test('o @ digitado confere sem o @ da frente e sem diferença de maiúscula', () => {
  assert.equal(arrobaConfere('@Rafa.Souza ', 'rafa.souza'), true)
  assert.equal(arrobaConfere('rafa', 'rafa.souza'), false)
  assert.equal(arrobaConfere('rafa', null), false)
})

test('suspender e banir usam os 7 motivos do backend', () => {
  assert.deepEqual(MOTIVOS.map((m) => m.valor), ['OFENSA', 'GOLPE', 'PERFIL_FALSO', 'NAO_EXISTE', 'MENOR_DE_IDADE', 'CONTEUDO_IMPROPRIO', 'OUTRO'])
})

test('senha errada vai para o campo da senha; o resto vai para o aviso do formulário', () => {
  assert.deepEqual(erroDoLogin(new ApiError(401, { codigo: 'CREDENCIAIS_INVALIDAS' })), { campo: 'senha', texto: SENHA_ERRADA })
  assert.deepEqual(erroDoLogin(new ApiError(400, { codigo: 'SENHA_INCORRETA' })), { campo: 'senha', texto: SENHA_ERRADA })
  assert.equal(erroDoLogin(new ApiError(403, { codigo: 'CONTA_SUSPENSA', mensagem: 'Sua conta está suspensa.' })).campo, null)
  assert.equal(erroDoLogin(new TypeError('rede')).campo, null)
})

test('código errado diz quantas tentativas restam; vencido pede um novo; AGUARDE diz quanto esperar', () => {
  assert.equal(erroDoCodigo(new ApiError(400, { codigo: 'CODIGO_INVALIDO', tentativasRestantes: 3 })), 'Código errado. Restam 3 tentativas.')
  assert.equal(erroDoCodigo(new ApiError(400, { codigo: 'CODIGO_INVALIDO', tentativasRestantes: 1 })), 'Código errado. Resta 1 tentativa.')
  assert.match(erroDoCodigo(new ApiError(400, { codigo: 'CODIGO_INVALIDO', tentativasRestantes: 0 })), /Peça um novo/)
  assert.match(erroDoCodigo(new ApiError(400, { codigo: 'CODIGO_VENCIDO' })), /venceu/)
  assert.equal(aguardar(new ApiError(429, { codigo: 'AGUARDE', aguardeSegundos: 42 })), 42)
  assert.equal(aguardar(new ApiError(400, { codigo: 'OUTRO' })), null)
})

test('código pendente ou conta fora da equipe derruba a sessão do painel; outros erros não', () => {
  const guardado = new Map<string, string>([['squad.sessao', 'tok']])
  const g = globalThis as { sessionStorage?: unknown }
  g.sessionStorage = { removeItem: (k: string) => guardado.delete(k) }
  try {
    assert.equal(perdeuOPainel(new ApiError(409, { codigo: 'JA_E_DA_EQUIPE' })), false)
    assert.equal(guardado.has('squad.sessao'), true)
    assert.equal(perdeuOPainel(new ApiError(403, { codigo: 'CODIGO_PENDENTE' })), true)
    assert.equal(guardado.has('squad.sessao'), false)
  } finally {
    delete g.sessionStorage
  }
})

test('os textos do painel não supõem o gênero da pessoa', () => {
  const pasta = new URL('.', import.meta.url)
  const textos = readdirSync(pasta)
    .filter((n) => /\.(tsx|ts)$/.test(n) && !n.endsWith('.test.ts'))
    .map((n) => readFileSync(new URL(n, pasta), 'utf8'))
    .join('\n')
  for (const palavra of [/'[^']*\b(ele|dele|o autor|a autora|bem-vind[oa]|o jogador|a jogadora)\b[^']*'/i]) {
    assert.doesNotMatch(textos, palavra)
  }
})
