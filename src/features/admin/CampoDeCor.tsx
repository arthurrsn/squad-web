import { useId, useState } from 'react'
import { lerHex } from './regrasDosKits.ts'

type Props = { rotulo: string; ajuda: string; valor: string; padrao: boolean; aoMudar: (cor: string) => void }

/** Cor livre: o quadrado mostra a cor, o "+" abre o seletor do sistema e o campo aceita o hex digitado. */
export function CampoDeCor({ rotulo, ajuda, valor, padrao, aoMudar }: Props) {
  const id = useId()
  // Enquanto a pessoa digita, o campo mostra o que ela digitou; fora disso, acompanha a cor (seletor, padrão).
  const [editando, setEditando] = useState<string | null>(null)
  const digitado = editando ?? valor
  const invalido = lerHex(digitado) === null

  return (
    <div className="kcor" role="group" aria-labelledby={`${id}-r`}>
      <span className="rotulo" id={`${id}-r`}>{rotulo}{padrao && <em>PADRÃO DA SQUAD</em>}</span>
      <div className="sw">
        <span className="on" style={{ background: valor }} aria-hidden="true" />
        <label className="mais" title="Escolher outra cor">
          +
          <span className="so-leitor">Escolher {rotulo.toLowerCase()}</span>
          <input type="color" value={valor.toLowerCase()} onChange={(e) => aoMudar(e.target.value)} />
        </label>
        <label className="hex">
          <span className="so-leitor">{rotulo} em hex</span>
          <input
            value={digitado}
            maxLength={7}
            spellCheck={false}
            aria-invalid={invalido}
            aria-describedby={`${id}-a`}
            onChange={(e) => {
              setEditando(e.target.value)
              const cor = lerHex(e.target.value)
              if (cor) aoMudar(cor)
            }}
            onBlur={() => setEditando(null)}
          />
        </label>
      </div>
      <p className="aj" id={`${id}-a`}>{invalido ? 'Use o formato #RRGGBB.' : ajuda}</p>
    </div>
  )
}
