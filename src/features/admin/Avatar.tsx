import { useState } from 'react'

/** A foto da pessoa; sem foto (ou se ela não carrega), a inicial do nome. */
export function Avatar({ fotoUrl, nome, grande }: { fotoUrl: string | null; nome: string | null; grande?: boolean }) {
  const [falhou, setFalhou] = useState(false)
  const classe = grande ? 'av grande' : 'av'
  if (fotoUrl && !falhou) {
    return <img className={classe} src={fotoUrl} alt="" loading="lazy" onError={() => setFalhou(true)} />
  }
  return (
    <span className={`${classe} ini`} aria-hidden="true">
      {nome?.trim().charAt(0).toUpperCase() || '?'}
    </span>
  )
}

/** A bolinha de quem da equipe está com o chamado: a foto, ou a inicial se não tiver ou não carregar. */
export function BolinhaDaEquipe({ fotoUrl, inicial }: { fotoUrl: string | null; inicial: string }) {
  const [falhou, setFalhou] = useState(false)
  if (fotoUrl && !falhou) return <img className="bol" src={fotoUrl} alt="" loading="lazy" onError={() => setFalhou(true)} />
  return <i aria-hidden="true">{inicial}</i>
}
