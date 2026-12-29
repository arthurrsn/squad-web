// A Squad é do Brasil: datas e horas do painel no horário de Brasília, como o backend fala.
const FUSO = 'America/Sao_Paulo'
const HORA = 3_600_000
const DIA = 24 * HORA

const partes = (formato: Intl.DateTimeFormat, d: Date) =>
  Object.fromEntries(formato.formatToParts(d).map((p) => [p.type, p.value])) as Record<string, string>

const formatoDia = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, year: 'numeric', month: '2-digit', day: '2-digit' })
const formatoHora = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, hour: 'numeric', minute: '2-digit', hourCycle: 'h23' })
const formatoSemana = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, weekday: 'long' })
const formatoDiaMes = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, day: 'numeric', month: 'short' })
const formatoMesAno = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, month: 'short', year: 'numeric' })

const data = (iso: string | null): Date | null => {
  if (!iso) return null
  const d = new Date(iso)
  return Number.isNaN(d.getTime()) ? null : d
}

/** Dias de calendário em Brasília entre dois instantes (amanhã = 1, ontem = -1). */
function diasEntre(de: Date, ate: Date): number {
  const dia = (d: Date) => {
    const p = partes(formatoDia, d)
    return Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day))
  }
  return Math.round((dia(ate) - dia(de)) / DIA)
}

const semPonto = (t: string) => t.replace('.', '')

function hora(d: Date): string {
  const p = partes(formatoHora, d)
  return p.minute === '00' ? `${p.hour}H` : `${p.hour}H${p.minute}`
}

/** "19 H", "3 DIAS", "ONTEM" para o que espera; "AMANHÃ", "EM 3 DIAS" para prazo que vence. */
export function haQuanto(iso: string | null, agora: Date): string {
  const d = data(iso)
  if (!d) return ''
  const ms = agora.getTime() - d.getTime()
  if (ms < 0) {
    const dias = diasEntre(agora, d)
    if (dias === 0) return `HOJE ${hora(d)}`
    if (dias === 1) return 'AMANHÃ'
    return `EM ${dias} DIAS`
  }
  if (ms < HORA) return `${Math.max(1, Math.floor(ms / 60_000))} MIN`
  if (ms < DIA) return `${Math.floor(ms / HORA)} H`
  const dias = diasEntre(d, agora)
  return dias <= 1 ? 'ONTEM' : `${dias} DIAS`
}

/** Para a frase do cartão: "há 19 h", "há 3 dias". */
export function haQuantoFrase(iso: string | null, agora: Date): string | null {
  const d = data(iso)
  if (!d) return null
  const ms = Math.max(0, agora.getTime() - d.getTime())
  if (ms < HORA) return `há ${Math.max(1, Math.floor(ms / 60_000))} min`
  if (ms < DIA) return `há ${Math.floor(ms / HORA)} h`
  const dias = Math.floor(ms / DIA)
  return dias === 1 ? 'há 1 dia' : `há ${dias} dias`
}

/** A hora do jogo na lista do dia: "ONTEM 20H", "HOJE 16H", "DOM 14 DEZ 10H". */
export function quandoDoJogo(iso: string | null, agora: Date): string {
  const d = data(iso)
  if (!d) return 'SEM HORA'
  const dias = diasEntre(agora, d)
  if (dias === 0) return `HOJE ${hora(d)}`
  if (dias === -1) return `ONTEM ${hora(d)}`
  if (dias === 1) return `AMANHÃ ${hora(d)}`
  const semana = semPonto(formatoSemana.format(d).slice(0, 3))
  return `${semana} ${semPonto(formatoDiaMes.format(d)).replace(' de ', ' ')} ${hora(d)}`.toUpperCase()
}

/** O alto da Visão geral: "SEGUNDA · 8 DEZ". */
export function dataDoTopo(agora: Date): string {
  const semana = formatoSemana.format(agora).replace('-feira', '')
  return `${semana} · ${semPonto(formatoDiaMes.format(agora)).replace(' de ', ' ')}`.toUpperCase()
}

export function saudacao(agora: Date): string {
  const h = Number(partes(formatoHora, agora).hour)
  if (h < 12) return 'Bom dia'
  if (h < 18) return 'Boa tarde'
  return 'Boa noite'
}

/** "7 DEZ" no histórico da conta. */
export function diaCurto(iso: string | null): string {
  const d = data(iso)
  return d ? semPonto(formatoDiaMes.format(d)).replace(' de ', ' ').toUpperCase() : ''
}

/** "1 out" no período dos posts. */
export function diaEMes(iso: string | null): string {
  const d = data(iso)
  return d ? semPonto(formatoDiaMes.format(d)).replace(' de ', ' ') : ''
}

const formatoCartaz = new Intl.DateTimeFormat('pt-BR', { timeZone: FUSO, weekday: 'short', day: 'numeric', month: 'short', hour: 'numeric', minute: '2-digit', hourCycle: 'h23' })

/** "Sáb 13 dez · 8h" (e "8h30" fora da hora cheia): o dia e a hora no cartaz do campeonato no app. */
export function diaEHoraDoCartaz(iso: string | null): string {
  const d = data(iso)
  if (!d) return ''
  const p = partes(formatoCartaz, d)
  const semana = semPonto(p.weekday)
  const hora = p.minute === '00' ? `${Number(p.hour)}h` : `${Number(p.hour)}h${p.minute}`
  return `${semana.charAt(0).toUpperCase()}${semana.slice(1)} ${p.day} ${semPonto(p.month)} · ${hora}`
}

/** "SÁB", "9" e "JAN": o canhoto do dia, no painel e no app. */
export function partesDoDia(iso: string | null): { semana: string; dia: string; mes: string } {
  const d = data(iso)
  if (!d) return { semana: '', dia: '', mes: '' }
  const p = partes(formatoCartaz, d)
  return { semana: semPonto(p.weekday).toUpperCase(), dia: p.day, mes: semPonto(p.month).toUpperCase() }
}

/** "14:00". */
export function horaDoRelogio(iso: string | null): string {
  const d = data(iso)
  if (!d) return ''
  const p = partes(formatoHora, d)
  return `${p.hour.padStart(2, '0')}:${p.minute}`
}

/** O dia em Brasília no formato do campo de data: "2026-12-08". */
export function diaDoCampo(iso: string | null): string {
  const d = data(iso)
  if (!d) return ''
  const p = partes(formatoDia, d)
  return `${p.year}-${p.month}-${p.day}`
}

/** Dias de calendário de hoje até {@code iso} (hoje = 0, amanhã = 1); nulo sem data. */
export function diasAte(iso: string | null, agora: Date): number | null {
  const d = data(iso)
  return d ? diasEntre(agora, d) : null
}

/** "9:12" na mensagem do chamado. */
export function horaCurta(iso: string | null): string {
  const d = data(iso)
  if (!d) return ''
  const p = partes(formatoHora, d)
  return `${p.hour}:${p.minute}`
}

/** O dia que separa as mensagens da conversa: "HOJE", "ONTEM" ou "7 DEZ". */
export function diaDaConversa(iso: string | null, agora: Date): string {
  const d = data(iso)
  if (!d) return ''
  const dias = diasEntre(d, agora)
  if (dias === 0) return 'HOJE'
  if (dias === 1) return 'ONTEM'
  return diaCurto(iso)
}

/** "abr 2026" em "desde abr 2026". */
export function mesEAno(iso: string | null): string {
  const d = data(iso)
  return d ? semPonto(formatoMesAno.format(d)).replace(' de ', ' ') : ''
}

/** Segundos que faltam até poder pedir outro código. */
export function segundosAte(iso: string | null, agora: Date): number {
  const d = data(iso)
  return d ? Math.max(0, Math.ceil((d.getTime() - agora.getTime()) / 1000)) : 0
}

export function contagem(segundos: number): string {
  return `${Math.floor(segundos / 60)}:${String(segundos % 60).padStart(2, '0')}`
}

/** A data em que uma suspensão de {@code dias} acaba, contando de agora: "16 dez". */
export function fimDaSuspensao(dias: number, agora: Date): string {
  return semPonto(formatoDiaMes.format(new Date(agora.getTime() + dias * DIA))).replace(' de ', ' ')
}
