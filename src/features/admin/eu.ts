import { objeto, texto, url } from './ler.ts'

export type Nivel = 'DONO' | 'ADMIN' | 'MEMBRO_EQUIPE'

/** Quem está no painel. Só decide o que a tela mostra destravado: quem garante cada ação é o backend. */
export type Eu = {
  userId: string | null
  nome: string | null
  /** undefined: a sessão foi guardada antes da foto existir aqui, e o Admin busca de novo. */
  fotoUrl?: string | null
  nivel: Nivel
  podeMexerNaEquipe: boolean
  podeCriarCampeonato: boolean
}

export type Entrada = {
  emailMascarado: string | null
  reenviarEm: string | null
  nivel: Nivel
  podeMexerNaEquipe: boolean
  podeCriarCampeonato: boolean
}

const CHAVE = 'squad.painel'

const NIVEIS: Record<Nivel, string> = {
  DONO: 'Dono da Squad',
  ADMIN: 'Administrador',
  MEMBRO_EQUIPE: 'Membro da equipe',
}

const ehNivel = (v: unknown): v is Nivel => typeof v === 'string' && v in NIVEIS

export function rotuloDoNivel(nivel: Nivel): string {
  return NIVEIS[nivel]
}

/** A resposta de POST /admin/entrada. Sem um nível conhecido, nulo: a tela trata como erro. */
export function lerEntrada(corpo: unknown): Entrada | null {
  const e = objeto(corpo)
  if (!e || !ehNivel(e.nivel)) return null
  const pode = objeto(e.pode)
  return {
    emailMascarado: texto(e.emailMascarado),
    reenviarEm: texto(e.reenviarEm),
    nivel: e.nivel,
    podeMexerNaEquipe: pode?.mexerNaEquipe === true,
    podeCriarCampeonato: pode?.criarCampeonato === true,
  }
}

/** Junta o nível da entrada com o nome e o id de GET /profiles/me (que pode faltar). */
export function montarEu(entrada: Entrada, perfil: unknown): Eu {
  const p = objeto(perfil)
  const nome = [texto(p?.nome), texto(p?.sobrenome)].filter(Boolean).join(' ')
  return {
    userId: texto(p?.userId),
    nome: nome || null,
    fotoUrl: url(p?.fotoUrl),
    nivel: entrada.nivel,
    podeMexerNaEquipe: entrada.podeMexerNaEquipe,
    podeCriarCampeonato: entrada.podeCriarCampeonato,
  }
}

export function lerEu(guardado: string | null): Eu | null {
  if (!guardado) return null
  try {
    const e = objeto(JSON.parse(guardado))
    if (!e || !ehNivel(e.nivel)) return null
    return {
      userId: texto(e.userId),
      nome: texto(e.nome),
      ...('fotoUrl' in e ? { fotoUrl: url(e.fotoUrl) } : {}),
      nivel: e.nivel,
      podeMexerNaEquipe: e.podeMexerNaEquipe === true,
      podeCriarCampeonato: e.podeCriarCampeonato === true,
    }
  } catch {
    return null
  }
}

export const euGuardado = () => lerEu(sessionStorage.getItem(CHAVE))

export const guardarEu = (eu: Eu) => sessionStorage.setItem(CHAVE, JSON.stringify(eu))

export const esquecerEu = () => sessionStorage.removeItem(CHAVE)

export function primeiroNome(nome: string | null): string | null {
  return nome?.trim().split(/\s+/)[0] || null
}
