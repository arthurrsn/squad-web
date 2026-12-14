import { useEffect, useState } from 'react'
import { Link } from '../../core/Link'
import { buscarFila } from './api.ts'
import { CartaoDaFila } from './CartaoDaFila'
import { erroDaTela } from './erros.ts'
import { ALVOS_POR_VEZ, lerFila, separarFila, type Cartao } from './fila.ts'

type Aba = 'abertas' | 'contestacoes'

/** A fila de denúncias (w10), com as decisões que o backend já tem. {@code conta}: só as contra essa conta. */
export function Denuncias({ conta, pune, aoMudar }: { conta: string | null; pune: boolean; aoMudar: () => void }) {
  const [cartoes, setCartoes] = useState<Cartao[]>()
  const [erro, setErro] = useState<string>()
  const [aviso, setAviso] = useState<string>()
  const [tentativa, setTentativa] = useState(0)
  const [aba, setAba] = useState<Aba>('abertas')

  useEffect(() => {
    if (cartoes) return
    const controle = new AbortController()
    buscarFila(controle.signal, conta ?? undefined)
      .then((corpo) => setCartoes(lerFila(corpo)))
      .catch((e: unknown) => {
        if (!controle.signal.aborted) setErro(erroDaTela(e))
      })
    return () => controle.abort()
  }, [cartoes, conta, tentativa])

  // A fila volta ao servidor só quando esvazia: pode haver mais alvos além dos que vieram.
  function aoResolver(cartao: Cartao, novoAviso?: string) {
    setAviso(novoAviso)
    aoMudar()
    setCartoes((atuais) => {
      const resto = atuais?.filter((c) => c.alvo !== cartao.alvo || c.alvoId !== cartao.alvoId)
      return resto?.length ? resto : undefined
    })
  }

  const fila = cartoes && separarFila(cartoes)
  const total = cartoes?.reduce((soma, c) => soma + c.denuncias.filter((d) => !d.contestacao).length, 0) ?? 0
  const mais = (cartoes?.length ?? 0) >= ALVOS_POR_VEZ ? '+' : ''
  const lista = fila ? (aba === 'abertas' ? fila.denuncias : fila.contestacoes) : []

  return (
    <>
      <div className="top">
        <div>
          <small>O APP PROMETE RESPOSTA EM 24 H</small>
          <h1>{fila ? `${total}${mais} ${total === 1 ? 'denúncia' : 'denúncias'}` : 'Denúncias'}</h1>
        </div>
        {fila && (
          <div className="fil" role="group" aria-label="Mostrar">
            <button type="button" aria-pressed={aba === 'abertas'} onClick={() => setAba('abertas')}>
              Abertas <em>{fila.denuncias.length}</em>
            </button>
            <button type="button" aria-pressed={aba === 'contestacoes'} onClick={() => setAba('contestacoes')}>
              Contestações <em>{fila.contestacoes.length}</em>
            </button>
          </div>
        )}
      </div>
      {conta && (
        <p className="filtro-ativo">
          Só as denúncias contra a conta escolhida em Contas. <Link para="/admin/denuncias">Ver todas</Link>
        </p>
      )}
      {aviso && <p className="aviso-ok" role="status">{aviso}</p>}
      {erro ? (
        <div className="cx estado" role="alert">
          <p>{erro}</p>
          <button
            type="button"
            className="bt"
            onClick={() => {
              setErro(undefined)
              setTentativa((t) => t + 1)
            }}
          >
            Tentar de novo
          </button>
        </div>
      ) : !fila ? (
        <p className="cx estado" role="status">Carregando…</p>
      ) : lista.length === 0 ? (
        <div className="cx vazio-vg">
          <h2>{aba === 'abertas' ? 'Nenhuma denúncia aberta' : 'Nenhuma contestação'}</h2>
          <p>O que chegar aparece aqui, com o mais antigo em cima.</p>
        </div>
      ) : (
        <ul className="dens">
          {lista.map((c) => (
            <CartaoDaFila key={`${c.alvo}-${c.alvoId}`} cartao={c} pune={pune} aoResolver={(a) => aoResolver(c, a)} />
          ))}
        </ul>
      )}
    </>
  )
}
