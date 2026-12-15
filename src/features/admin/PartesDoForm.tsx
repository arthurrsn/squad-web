import { useId, type ReactNode } from 'react'

/** O título numerado das seções do campeonato ("1 ONDE"), com a nota do lado. */
export function Secao({ n, titulo, lado }: { n: number; titulo: string; lado?: string }) {
  return (
    <div className="pf-sec-l">
      <h2 className="pf-sec"><b>{n}</b>{titulo}</h2>
      {lado && <span className="aj">{lado}</span>}
    </div>
  )
}

type ChipsProps<T extends string> = {
  rotulo: ReactNode
  opcoes: { valor: T; rotulo: string; cor?: string }[]
  valor: T
  travado?: boolean
  erro?: string
  aoMudar: (v: T) => void
}

/** Uma escolha entre poucas opções, em chips: clique no lugar de digitar. */
export function Chips<T extends string>({ rotulo, opcoes, valor, travado, erro, aoMudar }: ChipsProps<T>) {
  const nome = useId()
  return (
    <fieldset className="cmp">
      <legend className="rot">{rotulo}</legend>
      <div className={travado ? 'chs trv' : 'chs'}>
        {opcoes.map((o) => (
          <label key={o.valor} className={valor === o.valor ? 'on' : undefined}>
            <input type="radio" name={nome} checked={valor === o.valor} disabled={travado} onChange={() => aoMudar(o.valor)} />
            {o.cor && <i className="cp-dot" style={{ background: o.cor }} aria-hidden="true" />}
            {o.rotulo}
          </label>
        ))}
      </div>
      {erro && <p className="erro">{erro}</p>}
    </fieldset>
  )
}

/** Uma régua com o valor em %, para tamanho e visibilidade da camada. */
export function Regua({ id, rotulo, min, max, passo, valor, aoMudar }: { id: string; rotulo: string; min: number; max: number; passo: number; valor: number; aoMudar: (v: number) => void }) {
  return (
    <div className="cmp">
      <label className="rot" htmlFor={id}>{rotulo}</label>
      <div className="ctz-esc">
        <input id={id} type="range" min={min} max={max} step={passo} value={valor} onChange={(e) => aoMudar(Number(e.target.value))} />
        <output htmlFor={id}>{valor}%</output>
      </div>
    </div>
  )
}
