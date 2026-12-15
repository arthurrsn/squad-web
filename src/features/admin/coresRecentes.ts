import { useSyncExternalStore } from 'react'
import { lerDegrade, lerHex, type Degrade } from './posts.ts'

/**
 * As 3 últimas cores lisas e os 3 últimos degradês criados no painel, guardados no navegador (localStorage) para
 * reusar em qualquer seletor. Limpar os dados do site apaga; a nova entra na frente e a mais antiga sai.
 */
export type Recentes = { lisas: string[]; degrades: Degrade[] }

export const RECENTES_MAX = 3
const CHAVE = 'squad.painel.cores-recentes'
const VAZIO: Recentes = { lisas: [], degrades: [] }

/** A nova na frente, sem repetir, até {@link RECENTES_MAX}. */
export function comMaisUma<T>(lista: T[], nova: T, chave: (x: T) => string): T[] {
  return [nova, ...lista.filter((x) => chave(x) !== chave(nova))].slice(0, RECENTES_MAX)
}

const chaveDoDegrade = (d: Degrade) => `${d.angulo}:${d.cores.join(',')}`

/** O que está guardado vem de fora do código: o que não for cor ou degradê válido fica de fora. */
export function lerRecentes(texto: string | null): Recentes {
  try {
    const v: unknown = texto ? JSON.parse(texto) : null
    if (typeof v !== 'object' || v === null) return VAZIO
    const { lisas, degrades } = v as Record<string, unknown>
    return {
      lisas: (Array.isArray(lisas) ? lisas : []).map((c) => (typeof c === 'string' ? lerHex(c) : null)).filter((c): c is string => c !== null).slice(0, RECENTES_MAX),
      degrades: (Array.isArray(degrades) ? degrades : []).map(lerDegrade).filter((d): d is Degrade => d !== null).slice(0, RECENTES_MAX),
    }
  } catch {
    return VAZIO
  }
}

let atual: Recentes | null = null
const ouvintes = new Set<() => void>()

function ler(): Recentes {
  if (atual === null) {
    try {
      atual = lerRecentes(localStorage.getItem(CHAVE))
    } catch {
      atual = VAZIO
    }
  }
  return atual
}

function gravar(novo: Recentes) {
  atual = novo
  try {
    localStorage.setItem(CHAVE, JSON.stringify(novo))
  } catch {
    // Sem armazenamento (modo privado cheio, bloqueado): as recentes valem só até fechar a aba.
  }
  ouvintes.forEach((o) => o())
}

export function guardarLisa(cor: string) {
  const r = ler()
  gravar({ ...r, lisas: comMaisUma(r.lisas, cor, (c) => c) })
}

export function guardarDegrade(d: Degrade) {
  const r = ler()
  gravar({ ...r, degrades: comMaisUma(r.degrades, d, chaveDoDegrade) })
}

export function useRecentes(): Recentes {
  return useSyncExternalStore(
    (o) => {
      ouvintes.add(o)
      return () => ouvintes.delete(o)
    },
    ler,
  )
}
