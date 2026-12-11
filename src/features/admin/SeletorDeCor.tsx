import { useId, useState } from 'react'
import { guardarLisa, useRecentes } from './coresRecentes.ts'
import { DEGRADE_MAX, fundoDe, lerHex, type Atalho, type Degrade } from './posts.ts'

type Props = {
  rotulo: string
  atalhos: Atalho[]
  valor: string | null
  aoMudar: (cor: string | null) => void
  /** Sem {@code aoMudarDegrade}, o seletor é só de cor lisa. */
  degrade?: Degrade | null
  aoMudarDegrade?: (d: Degrade | null) => void
  ajuda: string
  erro?: string
}

const ANGULO_INICIAL = 135

/**
 * As cores da marca como atalho, um + que abre o seletor do navegador com o campo hex (qualquer #RRGGBB vale) e o
 * Degradê: de 2 a 5 cores, cada uma trocada no mesmo seletor, e a direção em graus. Tocar de novo no atalho escolhido
 * volta para a cor padrão do app; escolher uma cor lisa desliga o degradê.
 */
export function SeletorDeCor({ rotulo, atalhos, valor, aoMudar, degrade = null, aoMudarDegrade, ajuda, erro }: Props) {
  const id = useId()
  // Qual seletor está aberto: o da cor lisa (-1) ou o de uma cor do degradê (índice).
  const [aberto, setAberto] = useState<number | null>(null)
  const lisa = degrade === null ? valor : null
  const outra = lisa !== null && !atalhos.some((a) => a.cor === lisa)
  const recentes = useRecentes()
  const degradesRecentes = aoMudarDegrade ? recentes.degrades : []
  const textoDoDegrade = degrade && `${degrade.angulo}:${degrade.cores.join(',')}`

  function lisaEscolhida(c: string | null) {
    if (degrade) aoMudarDegrade?.(null)
    aoMudar(c)
    setAberto(null)
  }

  function ligarDegrade() {
    if (!aoMudarDegrade) return
    if (degrade) {
      aoMudarDegrade(null)
      return
    }
    const primeira = valor ?? atalhos[0].cor
    const segunda = atalhos.find((a) => a.cor !== primeira)?.cor ?? '#111111'
    aoMudarDegrade({ angulo: ANGULO_INICIAL, cores: [primeira, segunda] })
    setAberto(null)
  }

  function trocarCor(i: number, c: string) {
    if (!degrade || !aoMudarDegrade) return
    aoMudarDegrade({ ...degrade, cores: degrade.cores.map((x, j) => (j === i ? c : x)) })
    setAberto(null)
  }

  function maisUmaCor() {
    if (!degrade || !aoMudarDegrade || degrade.cores.length >= DEGRADE_MAX) return
    const nova = atalhos.find((a) => !degrade.cores.includes(a.cor))?.cor ?? degrade.cores[degrade.cores.length - 1]
    aoMudarDegrade({ ...degrade, cores: [...degrade.cores, nova] })
  }

  function tirarCor(i: number) {
    if (!degrade || !aoMudarDegrade || degrade.cores.length <= 2) return
    aoMudarDegrade({ ...degrade, cores: degrade.cores.filter((_, j) => j !== i) })
    setAberto(null)
  }

  return (
    <fieldset className="cmp cores" aria-describedby={`${id}-aj`}>
      <legend className="rot">{rotulo}</legend>
      <div className="sw">
        {atalhos.map((a) => {
          const on = a.cor === lisa
          return (
            <button
              key={a.cor}
              type="button"
              className={on ? 'on' : undefined}
              style={{ background: a.cor }}
              aria-pressed={on}
              aria-label={a.nome}
              onClick={() => lisaEscolhida(on ? null : a.cor)}
            />
          )
        })}
        <button
          type="button"
          className={outra ? 'mais on' : 'mais'}
          style={outra ? { background: lisa ?? undefined } : undefined}
          aria-expanded={aberto === -1}
          aria-controls={`${id}-pop`}
          aria-label={outra ? `Outra cor: ${lisa}` : 'Outra cor'}
          onClick={() => setAberto(aberto === -1 ? null : -1)}
        >
          {!outra && '+'}
        </button>
        {aoMudarDegrade && (
        <button
          type="button"
          className={degrade ? 'dg-bt on' : 'dg-bt'}
          style={{ background: degrade ? fundoDe('', degrade) : undefined }}
          aria-pressed={degrade !== null}
          onClick={ligarDegrade}
        >
          Degradê
        </button>
        )}
        <span className="hex">{degrade ? `${degrade.cores.length} cores · ${degrade.angulo}°` : (lisa ?? '')}</span>
        {aberto === -1 && (
          <PopDeCor id={`${id}-pop`} rotulo={rotulo} inicial={lisa} aoUsar={lisaEscolhida} aoFechar={() => setAberto(null)} />
        )}
      </div>
      {(recentes.lisas.length > 0 || degradesRecentes.length > 0) && (
        <div className="sw rec" role="group" aria-label="Cores recentes">
          <span className="rot">RECENTES</span>
          {recentes.lisas.map((c) => (
            <button
              key={c}
              type="button"
              className={c === lisa ? 'on' : undefined}
              style={{ background: c }}
              aria-pressed={c === lisa}
              aria-label={`Cor recente ${c}`}
              onClick={() => lisaEscolhida(c)}
            />
          ))}
          {degradesRecentes.map((d) => {
            const k = `${d.angulo}:${d.cores.join(',')}`
            return (
              <button
                key={k}
                type="button"
                className={k === textoDoDegrade ? 'on' : undefined}
                style={{ background: fundoDe('', d) }}
                aria-pressed={k === textoDoDegrade}
                aria-label={`Degradê recente: ${d.cores.join(', ')}, ${d.angulo}°`}
                onClick={() => {
                  aoMudarDegrade?.(d)
                  setAberto(null)
                }}
              />
            )
          })}
        </div>
      )}
      {degrade && aoMudarDegrade && (
        <div className="dg">
          <div className="dg-ver" style={{ background: fundoDe('', degrade) }} aria-hidden="true" />
          <div className="dg-ctl">
            <div className="dg-cores" role="group" aria-label="Cores do degradê, na ordem">
              {degrade.cores.map((c, i) => (
                <span key={i} className="dg-cor">
                  <button
                    type="button"
                    style={{ background: c }}
                    aria-expanded={aberto === i}
                    aria-controls={`${id}-pop-${i}`}
                    aria-label={`Cor ${i + 1} do degradê: ${c}`}
                    onClick={() => setAberto(aberto === i ? null : i)}
                  />
                  {degrade.cores.length > 2 && (
                    <button type="button" className="dg-x" aria-label={`Tirar a cor ${i + 1}`} onClick={() => tirarCor(i)}>×</button>
                  )}
                  {aberto === i && (
                    <PopDeCor
                      id={`${id}-pop-${i}`}
                      rotulo={`cor ${i + 1} do degradê`}
                      inicial={c}
                      aoUsar={(nova) => nova && trocarCor(i, nova)}
                      aoFechar={() => setAberto(null)}
                    />
                  )}
                </span>
              ))}
              {degrade.cores.length < DEGRADE_MAX && (
                <button type="button" className="mais" aria-label="Mais uma cor no degradê" onClick={maisUmaCor}>+</button>
              )}
            </div>
            <label className="dg-ang">
              <span className="rot">DIREÇÃO</span>
              <input
                type="range"
                min={0}
                max={359}
                step={1}
                value={degrade.angulo}
                onChange={(e) => aoMudarDegrade({ ...degrade, angulo: Number(e.target.value) })}
              />
              <output>{degrade.angulo}°</output>
            </label>
          </div>
        </div>
      )}
      <p className="aj" id={`${id}-aj`}>{ajuda}</p>
      {erro && <p className="erro">{erro}</p>}
    </fieldset>
  )
}

type PopProps = { id: string; rotulo: string; inicial: string | null; aoUsar: (cor: string) => void; aoFechar: () => void }

/** O seletor do navegador com o campo hex: "Usar esta cor" só com um #RRGGBB válido. */
function PopDeCor({ id, rotulo, inicial, aoUsar, aoFechar }: PopProps) {
  const [digitado, setDigitado] = useState(inicial ?? '#111111')
  const [erro, setErro] = useState<string>()
  const lida = lerHex(digitado)

  function usar() {
    if (!lida) {
      setErro('Use o formato #RRGGBB.')
      return
    }
    guardarLisa(lida)
    aoUsar(lida)
  }

  return (
    <div
      className="pop"
      id={id}
      role="group"
      aria-label={`Escolher ${rotulo.toLowerCase()}`}
      onKeyDown={(e) => {
        if (e.key === 'Escape') {
          e.stopPropagation()
          aoFechar()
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
          setErro(undefined)
        }}
      />
      <label className="pop-hex">
        <i style={{ background: lida ?? 'transparent' }} aria-hidden="true" />
        <span className="so-leitor">Cor em hex</span>
        <input
          value={digitado}
          maxLength={7}
          spellCheck={false}
          aria-invalid={erro ? true : undefined}
          onChange={(e) => {
            setDigitado(e.target.value)
            setErro(undefined)
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault()
              usar()
            }
          }}
        />
      </label>
      {erro && <p className="erro" role="alert">{erro}</p>}
      <div className="pop-b">
        <button type="button" className="bt sm" onClick={aoFechar}>Cancelar</button>
        <button type="button" className="bt sm claro" onClick={usar}>Usar esta cor</button>
      </div>
    </div>
  )
}
