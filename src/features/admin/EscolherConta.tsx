import { useId, useState } from 'react'
import { buscarContas } from './api.ts'
import { Avatar } from './Avatar'
import { lerPessoas, nomeDaPessoa, type Pessoa } from './busca.ts'
import { useBusca } from './useBusca.ts'

type Props = { rotulo: string; dica: string; escolhida: Pessoa | null; aoEscolher: (p: Pessoa | null) => void }

/** Achar uma conta pelo nome, @ ou e-mail (a busca de Contas) e escolher uma, dentro das janelas do chamado. */
export function EscolherConta({ rotulo, dica, escolhida, aoEscolher }: Props) {
  const [termo, setTermo] = useState('')
  const { resultado, erro, carregando } = useBusca(termo, buscarContas, lerPessoas)
  const id = useId()

  if (escolhida) {
    return (
      <div className="esc">
        <span className="rotulo">{rotulo}</span>
        <div className="ri on">
          <Avatar fotoUrl={escolhida.fotoUrl} nome={escolhida.nome} />
          <span className="ri-tx">
            <b>{nomeDaPessoa(escolhida)}</b>
            <span>{escolhida.arroba ? `@${escolhida.arroba}` : 'sem @'}</span>
          </span>
          <button type="button" className="bt sm" onClick={() => aoEscolher(null)}>Trocar</button>
        </div>
      </div>
    )
  }

  return (
    <div className="esc">
      <label className="rotulo" htmlFor={id}>{rotulo}</label>
      <input id={id} type="search" value={termo} placeholder={dica} onChange={(e) => setTermo(e.target.value)} />
      <div aria-live="polite">
        {carregando && <p className="res-msg">Buscando…</p>}
        {erro && <p className="erro">{erro}</p>}
        {resultado?.length === 0 && <p className="res-msg">Nenhuma conta com “{termo.trim()}”.</p>}
        {resultado?.map((p) => (
          <button key={p.userId} type="button" className="ri" onClick={() => aoEscolher(p)}>
            <Avatar fotoUrl={p.fotoUrl} nome={p.nome} />
            <span className="ri-tx">
              <b>{nomeDaPessoa(p)}</b>
              <span>{p.arroba ? `@${p.arroba}` : 'sem @'}</span>
            </span>
          </button>
        ))}
      </div>
    </div>
  )
}
