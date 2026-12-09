import { useId, useState } from 'react'
import { lerHex, type Atalho } from './posts.ts'

type Props = {
  rotulo: string
  atalhos: Atalho[]
  valor: string | null
  aoMudar: (cor: string | null) => void
  ajuda: string
  erro?: string
}

/**
 * As cores da marca como atalho e um + que abre o seletor do navegador com o campo hex: qualquer #RRGGBB vale.
 * Tocar de novo no atalho escolhido volta para a cor padrão do app.
 */
export function SeletorDeCor({ rotulo, atalhos, valor, aoMudar, ajuda, erro }: Props) {
  const id = useId()
  const [aberto, setAberto] = useState(false)
  const [digitado, setDigitado] = useState('')
  const [erroDoHex, setErroDoHex] = useState<string>()
  const outra = valor !== null && !atalhos.some((a) => a.cor === valor)
  const lida = lerHex(digitado)

  function abrir() {
    setDigitado(valor ?? '#111111')
    setErroDoHex(undefined)
    setAberto(true)
  }

  function usar() {
    if (!lida) {
      setErroDoHex('Use o formato #RRGGBB.')
      return
    }
    aoMudar(lida)
    setAberto(false)
  }

  return (
    <fieldset className="cmp cores" aria-describedby={`${id}-aj`}>
      <legend className="rot">{rotulo}</legend>
      <div className="sw">
        {atalhos.map((a) => {
          const on = a.cor === valor
          return (
            <button
              key={a.cor}
              type="button"
              className={on ? 'on' : undefined}
              style={{ background: a.cor }}
              aria-pressed={on}
              aria-label={a.nome}
              onClick={() => aoMudar(on ? null : a.cor)}
            />
          )
        })}
        <button
          type="button"
          className={outra ? 'mais on' : 'mais'}
          style={outra ? { background: valor ?? undefined } : undefined}
          aria-expanded={aberto}
          aria-controls={`${id}-pop`}
          aria-label={outra ? `Outra cor: ${valor}` : 'Outra cor'}
          onClick={() => (aberto ? setAberto(false) : abrir())}
        >
          {!outra && '+'}
        </button>
        <span className="hex">{valor ?? ''}</span>
        {aberto && (
          <div
            className="pop"
            id={`${id}-pop`}
            role="group"
            aria-label={`Escolher ${rotulo.toLowerCase()}`}
            onKeyDown={(e) => {
              if (e.key === 'Escape') {
                e.stopPropagation()
                setAberto(false)
              }
            }}
          >
            <input
              type="color"
              className="pop-cor"
              aria-label="Escolher no seletor"
              value={(lida ?? '#111111').toLowerCase()}
              onChange={(e) => {
                setDigitado(e.target.value.toUpperCase())
                setErroDoHex(undefined)
              }}
            />
            <label className="pop-hex">
              <i style={{ background: lida ?? 'transparent' }} aria-hidden="true" />
              <span className="so-leitor">Cor em hex</span>
              <input
                value={digitado}
                maxLength={7}
                spellCheck={false}
                aria-invalid={erroDoHex ? true : undefined}
                onChange={(e) => {
                  setDigitado(e.target.value)
                  setErroDoHex(undefined)
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault()
                    usar()
                  }
                }}
              />
            </label>
            {erroDoHex && <p className="erro" role="alert">{erroDoHex}</p>}
            <div className="pop-b">
              <button type="button" className="bt sm" onClick={() => setAberto(false)}>Cancelar</button>
              <button type="button" className="bt sm claro" onClick={usar}>Usar esta cor</button>
            </div>
          </div>
        )}
      </div>
      <p className="aj" id={`${id}-aj`}>{ajuda}</p>
      {erro && <p className="erro">{erro}</p>}
    </fieldset>
  )
}
