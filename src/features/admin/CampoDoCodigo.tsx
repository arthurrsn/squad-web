import type { ReactNode } from 'react'

type Props = {
  id: string
  rotulo: ReactNode
  valor: string
  aoMudar: (valor: string) => void
  erro?: string
  grande?: boolean
  desabilitado?: boolean
}

/**
 * Os 6 quadrados do código. Por baixo é um campo só (cola o código inteiro e o celular sugere o do e-mail); os
 * quadrados só mostram os números.
 */
export function CampoDoCodigo({ id, rotulo, valor, aoMudar, erro, grande, desabilitado }: Props) {
  return (
    <div className="campo-codigo">
      <label htmlFor={id} className="rotulo">{rotulo}</label>
      <div className={grande ? 'cod grande' : 'cod'}>
        <input
          id={id}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          value={valor}
          onChange={(e) => aoMudar(e.target.value.replace(/\D/g, '').slice(0, 6))}
          disabled={desabilitado}
          aria-invalid={erro ? true : undefined}
          aria-describedby={erro ? `${id}-erro` : undefined}
        />
        {Array.from({ length: 6 }, (_, i) => (
          <span key={i} aria-hidden="true" className={i === valor.length ? 'cur' : undefined}>
            {valor[i] ?? ''}
          </span>
        ))}
      </div>
      {erro && <p id={`${id}-erro`} className="erro" role="alert">{erro}</p>}
    </div>
  )
}
