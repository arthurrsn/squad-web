import { lista, numero, objeto, texto, url } from './ler.ts'

/**
 * A aba Organizar (w07): as pendências de GET /admin/campeonatos/{id}/pendencias e o campeonato como o app lê
 * (GET /campeonatos/{id}: times, jogos e tabela), mais as contas do resultado.
 */

export const CORES_DOS_TIMES: Record<string, string> = {
  VERDE: '#22C55E', AMARELO: '#FBBF24', ROXO: '#A855F7', VERMELHO: '#EF4444',
  AZUL: '#38BDF8', LARANJA: '#FF6A1A', PRETO: '#8A8B84', BRANCO: '#F4F2EC',
}
export const corDoTime = (c: string | null) => (c && CORES_DOS_TIMES[c]) || '#8A8B84'

const inteiro = (v: unknown) => Math.max(0, Math.trunc(numero(v) ?? 0))
const inteiroOuNulo = (v: unknown) => {
  const n = numero(v)
  return n === null ? null : Math.trunc(n)
}

export type TimeDoJogo = { id: string; nome: string; cor: string | null }
export type Placar = { placarA: number; placarB: number; penaltisA: number | null; penaltisB: number | null; wo: 'A' | 'B' | null }
export type JogoPendente = {
  jogoId: string; quando: string | null; fase: string; local: string; timeA: TimeDoJogo; timeB: TimeDoJogo
  placar: Placar | null; nota: string | null
}
export type Pedido = {
  timeId: string; nome: string; pessoas: number; pedidoEm: string | null; elencoAbaixoDoMinimo: boolean
  responsavel: { arroba: string | null; fotoUrl: string | null }
}
export type Pendencias = {
  inscricoes: Pedido[]
  jogosSemResultado: JogoPendente[]
  lancadosHaPouco: JogoPendente[]
  sorteio: { inscritos: number; maxTimes: number; inscricoesAte: string | null; liberado: boolean }
}

function lerTimeDoJogo(v: unknown): TimeDoJogo {
  const o = objeto(v)
  return { id: texto(o?.id) ?? '', nome: texto(o?.nome) ?? 'A definir', cor: texto(o?.cor) }
}

function lerPlacar(v: unknown): Placar | null {
  const o = objeto(v)
  if (!o) return null
  return {
    placarA: inteiro(o.placarA),
    placarB: inteiro(o.placarB),
    penaltisA: inteiroOuNulo(o.penaltisA),
    penaltisB: inteiroOuNulo(o.penaltisB),
    wo: o.wo === 'A' || o.wo === 'B' ? o.wo : null,
  }
}

function lerJogoPendente(v: unknown): JogoPendente | null {
  const o = objeto(v)
  const jogoId = texto(o?.jogoId)
  if (!o || !jogoId) return null
  return {
    jogoId, quando: texto(o.quando), fase: texto(o.fase) ?? '', local: texto(o.local) ?? '',
    timeA: lerTimeDoJogo(o.timeA), timeB: lerTimeDoJogo(o.timeB), placar: lerPlacar(o.placar), nota: texto(o.nota),
  }
}

export function lerPendencias(corpo: unknown): Pendencias {
  const o = objeto(corpo)
  const s = objeto(o?.sorteio)
  return {
    inscricoes: lista(o?.inscricoes).flatMap((v): Pedido[] => {
      const p = objeto(v)
      const timeId = texto(p?.timeId)
      if (!p || !timeId) return []
      const r = objeto(p.responsavel)
      return [{
        timeId, nome: texto(p.nome) ?? 'Time', pessoas: inteiro(p.pessoas), pedidoEm: texto(p.pedidoEm),
        elencoAbaixoDoMinimo: p.elencoAbaixoDoMinimo === true,
        responsavel: { arroba: texto(r?.arroba), fotoUrl: url(r?.fotoUrl) },
      }]
    }),
    jogosSemResultado: lista(o?.jogosSemResultado).flatMap((j) => lerJogoPendente(j) ?? []),
    lancadosHaPouco: lista(o?.lancadosHaPouco).flatMap((j) => lerJogoPendente(j) ?? []),
    sorteio: {
      inscritos: inteiro(s?.inscritos), maxTimes: inteiro(s?.maxTimes), inscricoesAte: texto(s?.inscricoesAte),
      liberado: s?.liberado === true,
    },
  }
}

// ---------- o campeonato como o app lê ----------

export type Fase = 'GRUPOS' | 'MATA_MATA' | 'PONTOS_CORRIDOS'
export type Jogo = {
  id: string; fase: Fase; grupo: string | null; rodada: number; ordem: number; timeA: string | null; timeB: string | null
  inicio: string | null; localNome: string | null; placarA: number | null; placarB: number | null
  penaltisA: number | null; penaltisB: number | null; wo: 'A' | 'B' | null
}
export type Time = {
  id: string; nome: string; cor: string | null; grupo: string | null; jogadores: number; confirmado: boolean
  responsavel: string | null
}
export type Linha = { posicao: number; timeId: string; pontos: number; jogos: number; saldo: number }
export type Tabela = { grupo: string | null; linhas: Linha[] }
export type Detalhe = {
  esporte: string; formato: string; situacao: string; classificadosPorGrupo: number | null; times: Time[]; jogos: Jogo[]
  classificacao: Tabela[]; campeaoId: string | null; sorteadoEm: string | null; gruposFechadosEm: string | null
}

const FASES: Fase[] = ['GRUPOS', 'MATA_MATA', 'PONTOS_CORRIDOS']

export function lerDetalhe(corpo: unknown): Detalhe {
  const o = objeto(corpo)
  return {
    esporte: texto(o?.esporte) ?? 'FUTEBOL',
    formato: texto(o?.formato) ?? '',
    situacao: texto(o?.situacao) ?? '',
    classificadosPorGrupo: inteiroOuNulo(o?.classificadosPorGrupo),
    campeaoId: texto(o?.campeaoId),
    sorteadoEm: texto(o?.sorteadoEm),
    gruposFechadosEm: texto(o?.gruposFechadosEm),
    times: lista(o?.times).flatMap((v): Time[] => {
      const t = objeto(v)
      const id = texto(t?.id)
      if (!t || !id) return []
      return [{
        id, nome: texto(t.nome) ?? 'Time', cor: texto(t.cor), grupo: texto(t.grupo), jogadores: inteiro(t.jogadores),
        confirmado: t.inscricao === 'CONFIRMADO', responsavel: texto(objeto(t.responsavel)?.arroba),
      }]
    }),
    jogos: lista(o?.jogos).flatMap((v): Jogo[] => {
      const j = objeto(v)
      const id = texto(j?.id)
      if (!j || !id || !FASES.includes(j.fase as Fase)) return []
      return [{
        id, fase: j.fase as Fase, grupo: texto(j.grupo), rodada: inteiro(j.rodada), ordem: inteiro(j.ordem),
        timeA: texto(j.timeA), timeB: texto(j.timeB), inicio: texto(j.inicio), localNome: texto(j.localNome),
        placarA: inteiroOuNulo(j.placarA), placarB: inteiroOuNulo(j.placarB), penaltisA: inteiroOuNulo(j.penaltisA),
        penaltisB: inteiroOuNulo(j.penaltisB), wo: j.wo === 'A' || j.wo === 'B' ? j.wo : null,
      }]
    }),
    classificacao: lista(o?.classificacao).map((v): Tabela => {
      const t = objeto(v)
      return {
        grupo: texto(t?.grupo),
        linhas: lista(t?.linhas).flatMap((l): Linha[] => {
          const x = objeto(l)
          const timeId = texto(x?.timeId)
          return x && timeId
            ? [{ posicao: inteiro(x.posicao), timeId, pontos: inteiro(x.pontos), jogos: inteiro(x.jogos), saldo: Math.trunc(numero(x.saldo) ?? 0) }]
            : []
        }),
      }
    }),
  }
}

export const temResultado = (j: Pick<Jogo, 'placarA' | 'wo'>) => j.placarA !== null || j.wo !== null

const NOMES_DA_RODADA: Record<number, string> = { 1: 'Final', 2: 'Semifinal', 4: 'Quartas', 8: 'Oitavas' }

/** O nome de cada rodada do mata-mata pela distância até a final: com folga, a fase tem menos jogos do que o nome diz. */
export function rodadasDoMataMata(jogos: Jogo[]): { rodada: number; nome: string; jogos: Jogo[] }[] {
  const porRodada = new Map<number, Jogo[]>()
  for (const j of jogos.filter((x) => x.fase === 'MATA_MATA')) porRodada.set(j.rodada, [...(porRodada.get(j.rodada) ?? []), j])
  const ultima = Math.max(0, ...porRodada.keys())
  return [...porRodada.entries()]
    .sort(([a], [b]) => a - b)
    .map(([rodada, js]) => ({
      rodada,
      nome: NOMES_DA_RODADA[2 ** (ultima - rodada)] ?? `Rodada ${rodada}`,
      jogos: js.sort((a, b) => a.ordem - b.ordem),
    }))
}

/** "Semifinal", "Grupo A", "Rodada 3": a fase de um jogo como a equipe fala. */
export function faseDoJogo(jogoId: string, d: Detalhe | null): string {
  const j = d?.jogos.find((x) => x.id === jogoId)
  if (!j) return ''
  if (j.fase === 'GRUPOS') return j.grupo ? `Grupo ${j.grupo}` : 'Grupos'
  if (j.fase === 'PONTOS_CORRIDOS') return `Rodada ${j.rodada}`
  return rodadasDoMataMata(d?.jogos ?? []).find((r) => r.rodada === j.rodada)?.nome ?? 'Mata-mata'
}

export const ehMataMata = (jogoId: string, d: Detalhe | null) => d?.jogos.find((x) => x.id === jogoId)?.fase === 'MATA_MATA'

/** Para onde vai quem vence: "a final", "a semifinal"; nulo na final ou fora do mata-mata. */
export function proximaFase(jogoId: string, d: Detalhe | null): string | null {
  const j = d?.jogos.find((x) => x.id === jogoId)
  if (!j || j.fase !== 'MATA_MATA') return null
  const rodadas = rodadasDoMataMata(d?.jogos ?? [])
  // Onde alguém passa direto não há jogo: o vencedor segue para a fase depois dela.
  let ordem = j.ordem
  const proxima = rodadas.filter((r) => r.rodada > j.rodada).find((r) => {
    ordem = Math.ceil(ordem / 2)
    return r.jogos.some((x) => x.ordem === ordem)
  })
  return proxima ? `a ${proxima.nome.toLowerCase()}` : null
}

export type Lancamento = { placarA: string; placarB: string; penaltisA: string; penaltisB: string }

const placarDoCampo = (t: string): number | null => (/^\d{1,2}$/.test(t.trim()) ? Number(t.trim()) : null)

/** Pênaltis só no mata-mata empatado (a regra de Resultado no servidor). */
export function pedePenaltis(l: Lancamento, mataMata: boolean): boolean {
  const a = placarDoCampo(l.placarA)
  const b = placarDoCampo(l.placarB)
  return mataMata && a !== null && a === b
}

/** Quem venceu pelo lançamento: 'A', 'B', empate, ou nulo se ainda falta número. */
export function vencedor(l: Lancamento, mataMata: boolean): 'A' | 'B' | 'EMPATE' | null {
  const a = placarDoCampo(l.placarA)
  const b = placarDoCampo(l.placarB)
  if (a === null || b === null) return null
  if (a !== b) return a > b ? 'A' : 'B'
  if (!mataMata) return 'EMPATE'
  const pa = placarDoCampo(l.penaltisA)
  const pb = placarDoCampo(l.penaltisB)
  if (pa === null || pb === null || pa === pb) return null
  return pa > pb ? 'A' : 'B'
}

/** O erro do lançamento antes de mandar; nulo quando dá para lançar. */
export function erroDoLancamento(l: Lancamento, mataMata: boolean): string | null {
  if (placarDoCampo(l.placarA) === null || placarDoCampo(l.placarB) === null) return 'Preencha o placar dos dois times (0 a 99).'
  if (pedePenaltis(l, mataMata)) {
    const pa = placarDoCampo(l.penaltisA)
    const pb = placarDoCampo(l.penaltisB)
    if (pa === null || pb === null) return 'Empate no mata-mata: preencha os pênaltis.'
    if (pa === pb) return 'Os pênaltis não podem empatar.'
  }
  return null
}

export function corpoDoResultado(l: Lancamento, mataMata: boolean, extra: { nota?: string; motivo?: string }) {
  const penaltis = pedePenaltis(l, mataMata)
  return {
    placarA: placarDoCampo(l.placarA),
    placarB: placarDoCampo(l.placarB),
    penaltisA: penaltis ? placarDoCampo(l.penaltisA) : null,
    penaltisB: penaltis ? placarDoCampo(l.penaltisB) : null,
    wo: null,
    nota: extra.nota?.trim() || null,
    motivo: extra.motivo?.trim() || null,
  }
}

/** O placar do W.O. que o regulamento manda (Resultado.porWo): 3 × 0 no futebol, 2 × 0 em sets. */
export const placarDoWo = (esporte: string) => (esporte === 'FUTEBOL' ? 3 : 2)

/** "3 × 1", "2 × 2 (4 × 3 nos pênaltis)", "W.O. · Várzea Unida faltou". */
export function textoDoPlacar(p: Placar, timeA: string, timeB: string): string {
  if (p.wo) return `W.O. · ${p.wo === 'A' ? timeB : timeA} faltou`
  const base = `${p.placarA} × ${p.placarB}`
  return p.penaltisA !== null && p.penaltisB !== null ? `${base} (${p.penaltisA} × ${p.penaltisB} nos pênaltis)` : base
}

/**
 * O que a correção muda, para a equipe conferir antes: o placar novo, se quem passa muda (no mata-mata) e o aviso
 * aos elencos.
 */
export function oQueACorrecaoMuda(antes: Placar, l: Lancamento, mataMata: boolean, nomes: { a: string; b: string }, grupo: string | null): string[] {
  const novo = vencedor(l, mataMata)
  const velho: 'A' | 'B' | 'EMPATE' = antes.wo
    ? antes.wo
    : antes.placarA !== antes.placarB
      ? (antes.placarA > antes.placarB ? 'A' : 'B')
      : antes.penaltisA !== null && antes.penaltisB !== null ? (antes.penaltisA > antes.penaltisB ? 'A' : 'B') : 'EMPATE'
  const mudas: string[] = []
  const nome = (v: 'A' | 'B') => (v === 'A' ? nomes.a : nomes.b)
  if (!mataMata) {
    const onde = grupo ? `Grupo ${grupo}` : 'Tabela'
    if (novo === null || novo === velho) mudas.push(`${onde}: o saldo de gols muda, os pontos não`)
    else if (novo === 'EMPATE') mudas.push(`${onde}: vira empate, um ponto para cada`)
    else mudas.push(`${onde}: os três pontos vão para ${nome(novo)}`)
  } else if (novo !== null && novo !== 'EMPATE' && novo !== velho) {
    mudas.push(`Quem passa muda: ${nome(novo)} segue no lugar de ${nome(novo === 'A' ? 'B' : 'A')}`)
  } else {
    mudas.push('Quem passa não muda')
  }
  mudas.push('Os dois elencos recebem uma novidade')
  return mudas
}

/** A situação de cada time na aba Times: pedido, nos grupos, na fase em que está, eliminado ou campeão. */
export function situacaoDoTime(t: Time, d: Detalhe): { texto: string; classe: string } {
  if (!t.confirmado) return { texto: 'PEDIDO', classe: 'am' }
  if (d.campeaoId === t.id) return { texto: 'CAMPEÃO', classe: 'vd' }
  if (!d.sorteadoEm) return { texto: 'CONFIRMADO', classe: '' }
  const rodadas = rodadasDoMataMata(d.jogos)
  const doTime = rodadas.filter((r) => r.jogos.some((j) => j.timeA === t.id || j.timeB === t.id))
  const perdeu = doTime.find((r) => r.jogos.some((j) => (j.timeA === t.id || j.timeB === t.id) && temResultado(j) && ganhador(j) !== t.id))
  if (perdeu) return { texto: `SAIU NA ${perdeu.nome.toUpperCase()}`, classe: '' }
  const ultima = doTime[doTime.length - 1]
  if (ultima) return { texto: `NA ${ultima.nome.toUpperCase()}`, classe: 'vd' }
  if (d.gruposFechadosEm) return { texto: 'FICOU NOS GRUPOS', classe: '' }
  return { texto: t.grupo ? `GRUPO ${t.grupo}` : 'JOGANDO', classe: '' }
}

function ganhador(j: Jogo): string | null {
  if (j.wo) return j.wo === 'A' ? j.timeA : j.timeB
  if (j.placarA === null || j.placarB === null) return null
  if (j.placarA !== j.placarB) return j.placarA > j.placarB ? j.timeA : j.timeB
  if (j.penaltisA !== null && j.penaltisB !== null) return j.penaltisA > j.penaltisB ? j.timeA : j.timeB
  return null
}

/** O W.O.: {@code vence} é o lado que compareceu; o placar sai do regulamento no servidor. */
export const corpoDoWo = (vence: 'A' | 'B', nota: string) =>
  ({ placarA: null, placarB: null, penaltisA: null, penaltisB: null, wo: vence, nota: nota.trim() || null, motivo: null })

/** O placar já lançado nos campos da correção. */
export const lancamentoDoPlacar = (p: Placar): Lancamento => ({
  placarA: String(p.placarA), placarB: String(p.placarB),
  penaltisA: p.penaltisA === null ? '' : String(p.penaltisA), penaltisB: p.penaltisB === null ? '' : String(p.penaltisB),
})

export type MotivoDaRecusa = 'CHEIO' | 'ELENCO_INCOMPLETO' | 'REPETIDO' | 'OUTRO'
export const MOTIVOS_DA_RECUSA: { valor: MotivoDaRecusa; rotulo: string }[] = [
  { valor: 'CHEIO', rotulo: 'Campeonato cheio' },
  { valor: 'ELENCO_INCOMPLETO', rotulo: 'Elenco incompleto' },
  { valor: 'REPETIDO', rotulo: 'Time repetido' },
  { valor: 'OUTRO', rotulo: 'Outro motivo' },
]
export const MENSAGEM_DA_RECUSA_MAX = 300

export type Jogador = { nome: string; arroba: string | null; posicoes: string[] }

/** O elenco de GET /campeonatos/{id}/times/{timeId} (jogadoresDoElenco). */
export function lerElenco(corpo: unknown): Jogador[] {
  return lista(objeto(corpo)?.jogadoresDoElenco).flatMap((v): Jogador[] => {
    const j = objeto(v)
    if (!j) return []
    const nome = [texto(j.nome), texto(j.sobrenome)].filter(Boolean).join(' ')
    return [{ nome: nome || 'Sem nome', arroba: texto(j.arroba), posicoes: lista(j.posicoes).flatMap((p) => texto(p) ?? []) }]
  })
}

export type PreviaDoSorteio = { semente: number; grupos: { nome: string; times: TimeDoJogo[] }[] }

/** A prévia do sorteio; nula sem semente (o confirmar manda a mesma semente que a pessoa viu). */
export function lerPrevia(corpo: unknown): PreviaDoSorteio | null {
  const o = objeto(corpo)
  const semente = numero(o?.semente)
  if (semente === null) return null
  return {
    semente,
    grupos: lista(o?.grupos).map((g) => ({ nome: texto(objeto(g)?.nome) ?? '', times: lista(objeto(g)?.times).map(lerTimeDoJogo) })),
  }
}

/** O jogo como as janelas de resultado precisam: os dois times com nome, a fase e o placar já lançado. */
export type JogoDaJanela = {
  jogoId: string; fase: string; grupo: string | null; timeA: TimeDoJogo; timeB: TimeDoJogo; placar: Placar | null
  mataMata: boolean; proxima: string | null
}

/** Monta o jogo da janela pelo detalhe; nulo se o jogo não existe ou ainda não tem os dois times. */
export function jogoDaJanela(jogoId: string, d: Detalhe | null): JogoDaJanela | null {
  const j = d?.jogos.find((x) => x.id === jogoId)
  const time = (id: string | null): TimeDoJogo | null => {
    const t = d?.times.find((x) => x.id === id)
    return t ? { id: t.id, nome: t.nome, cor: t.cor } : null
  }
  const a = time(j?.timeA ?? null)
  const b = time(j?.timeB ?? null)
  if (!j || !a || !b) return null
  const placar: Placar | null = temResultado(j)
    ? { placarA: j.placarA ?? 0, placarB: j.placarB ?? 0, penaltisA: j.penaltisA, penaltisB: j.penaltisB, wo: j.wo }
    : null
  return {
    jogoId, fase: faseDoJogo(jogoId, d), grupo: j.grupo, timeA: a, timeB: b, placar,
    mataMata: j.fase === 'MATA_MATA', proxima: proximaFase(jogoId, d),
  }
}

/** Jogos sem hora ou sem quadra, para o aviso embaixo da aba Jogos. */
export const jogosSemMarcacao = (jogos: Jogo[]) => jogos.filter((j) => !temResultado(j) && (!j.inicio || !j.localNome))
