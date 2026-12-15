import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ApiError } from '../../core/api/http.ts'
import {
  alvosDaDenuncia,
  avisoDosOutros,
  buscaDaFila,
  chamadoMudou,
  conferirAnexos,
  enderecoDoAtendimento,
  etiquetaDoAssunto,
  lerConversa,
  lerFila,
  textoDaOrdem,
  numeroDoChamado,
  paginacao,
  respostaFechada,
  respostasProntas,
  separadoresDoDia,
  SITUACOES,
  textoDoResponsavel,
} from './regrasDoChamado.ts'
import { rotaDoAdmin } from './rotas.ts'

const pessoa = { userId: 'p1', nome: 'Lucas Prado', arroba: 'lucasprado', fotoUrl: 'https://fotos.example/l.jpg' }

const fila = {
  itens: [
    {
      id: 'c1',
      numero: 1042,
      assunto: 'PARTIDA',
      situacao: 'ESPERANDO_SQUAD',
      encerrado: false,
      pessoa,
      ultimaMensagem: 'Paguei o Pix',
      esperandoDesde: '2026-12-09T09:12:00-03:00',
      reaberto: true,
      responsavel: { userId: 'eu', nome: 'Arthur Ribeiro' },
    },
    { id: 'quebrado' },
  ],
  total: 46,
  pagina: 1,
  tamanho: 20,
  porSituacao: { ESPERANDO_SQUAD: 46, ESPERANDO_PESSOA: 6, RESOLVIDO: 120 },
}

test('as abas são Esperando a Squad, Esperando a pessoa e Resolvidos, com a contagem de cada uma', () => {
  assert.deepEqual(SITUACOES.map((s) => s.rotulo), ['Esperando a Squad', 'Esperando a pessoa', 'Resolvidos'])
  const lida = lerFila(fila)
  assert.deepEqual(lida.porSituacao, { ESPERANDO_SQUAD: 46, ESPERANDO_PESSOA: 6, RESOLVIDO: 120 })
  // Item sem número ou sem pessoa não quebra a lista: fica de fora.
  assert.deepEqual(lida.itens.map((i) => i.id), ['c1'])
  assert.equal(lida.itens[0].reaberto, true)
  assert.equal(lerFila(null).porSituacao.RESOLVIDO, 0)
  assert.equal(textoDaOrdem(SITUACOES[0].situacao, null), 'QUEM ESPERA HÁ MAIS TEMPO PRIMEIRO')
})

test('a busca acha por nome, @ ou nº do chamado, e o que o backend recusa não vai', () => {
  assert.equal(buscaDaFila('#1042'), '#1042')
  assert.equal(buscaDaFila('1042'), '1042')
  assert.equal(buscaDaFila('@lu'), '@lu')
  assert.equal(buscaDaFila('Lucas '), 'Lucas')
  assert.equal(buscaDaFila('@l'), null)
  assert.equal(buscaDaFila('l'), null)
  assert.equal(buscaDaFila(''), null)
})

test('a paginação mostra "1–20 de 46" e "1 de 3", e o endereço guarda aba, busca e página', () => {
  assert.deepEqual(paginacao({ total: 46, pagina: 1, tamanho: 20 }), { faixa: '1–20 de 46', paginas: 3, texto: '1 de 3' })
  assert.deepEqual(paginacao({ total: 46, pagina: 3, tamanho: 20 }), { faixa: '41–46 de 46', paginas: 3, texto: '3 de 3' })
  assert.equal(paginacao({ total: 0, pagina: 1, tamanho: 20 }).faixa, '0–0 de 0')
  const filtro = { situacao: 'ESPERANDO_PESSOA' as const, busca: '@lu', pagina: 2 }
  const endereco = enderecoDoAtendimento(filtro, 'c1')
  assert.equal(endereco, '/admin/atendimento/c1?situacao=ESPERANDO_PESSOA&busca=%40lu&pagina=2')
  assert.deepEqual(rotaDoAdmin(endereco), { tela: 'atendimento', id: 'c1', ...filtro })
  assert.equal(enderecoDoAtendimento({ situacao: 'ESPERANDO_SQUAD', busca: null, pagina: 1 }), '/admin/atendimento')
  // Página ou aba fora do que o backend aceita volta para a primeira página de Esperando a Squad.
  const r = rotaDoAdmin('/admin/atendimento?pagina=-3&situacao=LIXO')
  assert.ok(r.tela === 'atendimento' && r.pagina === 1 && r.situacao === 'ESPERANDO_SQUAD')

  // Tocar de novo na aba marcada desmarca: todas as situações juntas, e o endereço guarda isso.
  const todos = enderecoDoAtendimento({ situacao: null, busca: null, pagina: 1 })
  assert.equal(todos, '/admin/atendimento?situacao=TODOS')
  const t = rotaDoAdmin(todos)
  assert.ok(t.tela === 'atendimento' && t.situacao === null)
})

test('filtro por responsável e ordem vão para o endereço e voltam dele; a ordem padrão da aba não suja o endereço', () => {
  const filtro = { situacao: 'RESOLVIDO' as const, busca: null, pagina: 1, responsavel: 'EU', ordem: 'ANTIGOS' as const }
  const endereco = enderecoDoAtendimento(filtro)
  assert.equal(endereco, '/admin/atendimento?situacao=RESOLVIDO&responsavel=EU&ordem=ANTIGOS')
  assert.deepEqual(rotaDoAdmin(endereco), { tela: 'atendimento', id: null, ...filtro })
  assert.equal(enderecoDoAtendimento({ ...filtro, ordem: 'RECENTES' }), '/admin/atendimento?situacao=RESOLVIDO&responsavel=EU')
  const id = '0a1b2c3d-0000-4000-8000-000000000001'
  const r = rotaDoAdmin(`/admin/atendimento?responsavel=${id}&ordem=RECENTES`)
  assert.ok(r.tela === 'atendimento' && r.responsavel === id && r.ordem === 'RECENTES')
  // Valor estranho no endereço não vira filtro.
  const lixo = rotaDoAdmin('/admin/atendimento?responsavel=DROP&ordem=ALEATORIA')
  assert.ok(lixo.tela === 'atendimento' && lixo.responsavel === undefined && lixo.ordem === undefined)
  assert.equal(textoDaOrdem('ESPERANDO_SQUAD', null), 'QUEM ESPERA HÁ MAIS TEMPO PRIMEIRO')
  assert.equal(textoDaOrdem('ESPERANDO_SQUAD', 'RECENTES'), 'OS QUE CHEGARAM AGORA PRIMEIRO')
  assert.equal(textoDaOrdem('RESOLVIDO', 'ANTIGOS'), 'OS RESOLVIDOS MAIS ANTIGOS PRIMEIRO')
})

test('a fila traz os atendentes e ignora os que vierem sem id', () => {
  const fila = lerFila({ itens: [], atendentes: [{ userId: 's1', nome: 'Sofia Ramos' }, { nome: 'sem id' }, 'lixo'] })
  assert.deepEqual(fila.atendentes, [{ userId: 's1', nome: 'Sofia Ramos', fotoUrl: null }])
  assert.deepEqual(lerFila({}).atendentes, [])
})

test('o responsável aparece como "Com você" ou "Marcos respondendo"', () => {
  assert.deepEqual(textoDoResponsavel({ userId: 'eu', nome: 'Arthur Ribeiro', fotoUrl: 'https://f/a.jpg' }, 'eu'), { texto: 'Com você', inicial: 'A', fotoUrl: 'https://f/a.jpg', eu: true })
  assert.deepEqual(textoDoResponsavel({ userId: 'm1', nome: 'Marcos Lima', fotoUrl: null }, 'eu'), {
    texto: 'Marcos respondendo',
    inicial: 'M',
    fotoUrl: null,
    eu: false,
  })
  assert.equal(textoDoResponsavel(null, 'eu'), null)
  assert.equal(textoDoResponsavel({ userId: 'm1', nome: null }, null)?.texto, 'Alguém da equipe respondendo')
})

test('avisa quando outra pessoa da equipe está com o chamado aberto', () => {
  assert.equal(avisoDosOutros(['Marcos Lima']), 'Marcos também está com este chamado aberto agora')
  assert.equal(avisoDosOutros(['Marcos Lima', 'Bia Souza', 'Caio']), 'Marcos, Bia e Caio também estão com este chamado aberto agora')
  assert.equal(avisoDosOutros([]), null)
})

test('CHAMADO_MUDOU é reconhecido para recarregar a conversa sem perder o texto', () => {
  assert.equal(chamadoMudou(new ApiError(409, { codigo: 'CHAMADO_MUDOU', mensagem: 'Chegou mensagem nova' })), true)
  assert.equal(chamadoMudou(new ApiError(409, { codigo: 'CHAMADO_ENCERRADO' })), false)
  assert.equal(chamadoMudou(new Error('rede')), false)
})

const conversa = {
  id: 'c1',
  numero: 1042,
  assunto: 'PARTIDA',
  situacao: 'ESPERANDO_SQUAD',
  encerrado: false,
  reaberto: true,
  esperandoDesde: '2026-12-09T09:12:00-03:00',
  pessoa,
  responsavel: { userId: 'm1', nome: 'Marcos Lima' },
  outrosAbrindo: [{ nome: 'Marcos Lima' }],
  mensagens: [
    { id: 'm1', de: 'PESSOA', autor: null, texto: 'Paguei o Pix', fotoUrls: ['https://r2.example/p.jpg?sig=1', 'javascript:alert(1)'], criadaEm: '2026-12-08T09:12:00-03:00' },
    { id: 'm2', de: 'NOTA', autor: { userId: 'a1', nome: 'Arthur' }, texto: 'Falei com o Caio', fotoUrls: [], criadaEm: '2026-12-09T11:40:00-03:00' },
    { id: 'm3', de: 'SQUAD', autor: { userId: 'a1', nome: 'Arthur' }, texto: 'Oi, Lucas!', fotoUrls: [], criadaEm: '2026-12-09T11:45:00-03:00' },
    { id: 'm4', de: 'OUTRA_COISA', texto: 'x' },
  ],
  ultimaMensagemId: 'm3',
  ficha: { emailMascarado: 'l•••••@gmail.com', desde: '2026-03-01T00:00:00Z', situacaoDaConta: 'ATIVA', partidas: 48, chamados: 2, resolvidos: 1, punicoes: 0, email: 'lucas@gmail.com' },
  ligadoA: { tipo: 'PARTIDA', id: 'pa1', nome: 'Racha da sexta', resumo: 'Cancelada · 8 confirmados' },
  anterior: null,
  anteriores: [
    { id: 'c0', numero: 987, assunto: 'CONTA', situacao: 'RESOLVIDO', ultimaMensagem: 'Troquei de celular', resolvidoEm: '2026-10-02T12:00:00Z', resolvidoPor: 'Marcos Lima' },
  ],
}

test('a conversa traz mensagens da pessoa, da Squad e a nota interna; a ficha só tem o e-mail mascarado', () => {
  const c = lerConversa(conversa)
  assert.ok(c)
  assert.deepEqual(c.mensagens.map((m) => m.de), ['PESSOA', 'NOTA', 'SQUAD'])
  // Só link http(s) vira imagem.
  assert.deepEqual(c.mensagens[0].fotoUrls, ['https://r2.example/p.jpg?sig=1'])
  assert.equal(c.ficha.emailMascarado, 'l•••••@gmail.com')
  assert.ok(!JSON.stringify(c.ficha).includes('lucas@gmail.com'))
  assert.equal(c.reaberto, true)
  assert.deepEqual(c.outrosAbrindo, ['Marcos Lima'])
  assert.equal(c.ultimaMensagemId, 'm3')
  assert.equal(lerConversa({ id: 'x' }), null)
})

test('chamados anteriores vêm com número e assunto para abrir o chamado antigo', () => {
  const c = lerConversa(conversa)
  assert.ok(c)
  assert.deepEqual(c.anteriores.map((a) => numeroDoChamado(a.numero)), ['#0987'])
  assert.equal(enderecoDoAtendimento({ situacao: 'ESPERANDO_SQUAD', busca: null, pagina: 1 }, c.anteriores[0].id), '/admin/atendimento/c0')
  assert.equal(etiquetaDoAssunto(c.assunto), 'PARTIDA')
})

test('a conversa separa os dias: "ONTEM · 9:12" e depois "HOJE · 11:40"', () => {
  const agora = new Date('2026-12-09T15:00:00-03:00')
  assert.deepEqual(separadoresDoDia(conversa.mensagens.slice(0, 3), agora), ['ONTEM · 9:12', 'HOJE · 11:40', null])
})

test('Virar denúncia escolhe entre uma conta e o que está ligado ao chamado', () => {
  const c = lerConversa(conversa)
  assert.ok(c)
  assert.deepEqual(alvosDaDenuncia(c.ligadoA), [
    { alvo: 'PERFIL', rotulo: 'Uma conta', id: null },
    { alvo: 'PARTIDA', rotulo: 'A partida Racha da sexta', id: 'pa1' },
  ])
  assert.deepEqual(alvosDaDenuncia({ tipo: 'CAMPEONATO', id: 'k1', nome: 'Fuligem', resumo: null })[1], {
    alvo: 'CAMPEONATO',
    rotulo: 'O campeonato Fuligem',
    id: 'k1',
  })
  assert.deepEqual(alvosDaDenuncia(null).map((a) => a.alvo), ['PERFIL'])
})

test('as respostas prontas do desenho usam o primeiro nome e viram texto editável', () => {
  const prontas = respostasProntas('Lucas Prado')
  assert.deepEqual(prontas.map((r) => r.rotulo), ['Pix entre vocês', 'Código não chega', 'Cadastrar quadra', 'Resultado errado'])
  assert.ok(prontas.every((r) => r.texto.startsWith('Oi, Lucas!')))
  assert.ok(respostasProntas(null)[0].texto.startsWith('Oi!'))
})

test('o anexo aceita até 3 imagens JPG ou PNG de até 5 MB', () => {
  const png = { type: 'image/png', size: 1000 }
  assert.equal(conferirAnexos(0, [png, png, png]), null)
  assert.equal(conferirAnexos(2, [png, png]), 'Mande até 3 imagens por resposta.')
  assert.equal(conferirAnexos(0, [{ type: 'image/gif', size: 10 }]), 'Use imagem JPG ou PNG.')
  assert.equal(conferirAnexos(0, [{ type: 'image/jpeg', size: 6 * 1024 * 1024 }]), 'Cada imagem pode ter até 5 MB.')
})

// Endurecimento do épico: a resposta da equipe num chamado resolvido dá 409 CHAMADO_MUDOU (o atendente com a conversa
// aberta respondia o chamado que outro acabou de resolver). Resolvido e encerrado fecham a resposta; a nota continua.
test('a resposta fecha no chamado resolvido e no encerrado, com o motivo', () => {
  const c = lerConversa(conversa)!
  assert.equal(respostaFechada(c), null)
  assert.match(respostaFechada({ ...c, situacao: 'RESOLVIDO' }) ?? '', /^Chamado resolvido/)
  assert.match(respostaFechada({ ...c, situacao: 'RESOLVIDO', encerrado: true }) ?? '', /^Chamado encerrado/)
})
