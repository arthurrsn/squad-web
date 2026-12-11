import { useEffect, useState } from 'react'
import { navegar } from '../../core/caminho.ts'
import { Link } from '../../core/Link'
import { buscarContas, buscarFicha } from './api.ts'
import { Avatar } from './Avatar'
import { etiquetaDaSituacao, lerPessoas, nomeDaPessoa } from './busca.ts'
import { lerFicha, type Ficha as DadosDaFicha } from './regrasDaConta.ts'
import { erroDaTela } from './erros.ts'
import type { Eu } from './eu.ts'
import { Ficha } from './Ficha'
import { Icone } from './Icone'
import { useBusca } from './useBusca.ts'

type Props = { eu: Eu; userId: string | null; buscaInicial: string | null }

/** Contas (w11): achar pelo nome, @ ou e-mail e abrir a ficha. */
export function Contas({ eu, userId, buscaInicial }: Props) {
  const [termo, setTermo] = useState(buscaInicial ?? '')
  const [aberta, setAberta] = useState(buscaInicial !== null)
  const { resultado, erro, carregando } = useBusca(termo, buscarContas, lerPessoas)
  const mostrar = aberta && termo.trim().length >= 2

  return (
    <>
      <div className="top">
        <div>
          <small>ACHAR, SUSPENDER, BANIR</small>
          <h1>Contas</h1>
        </div>
        <div
          className="acs busca-wrap"
          onKeyDown={(e) => e.key === 'Escape' && setAberta(false)}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget)) setAberta(false)
          }}
        >
          <label className="busca">
            <Icone nome="busca" />
            <span className="so-leitor">Buscar conta</span>
            <input
              type="search"
              value={termo}
              placeholder="Nome, @ ou e-mail"
              onChange={(e) => {
                setTermo(e.target.value)
                setAberta(true)
              }}
              onFocus={() => setAberta(true)}
              aria-expanded={mostrar}
              aria-controls="contas-achadas"
            />
          </label>
          {mostrar && (
            <div className="res" id="contas-achadas" role="region" aria-label="Contas achadas" aria-live="polite">
              {carregando && <p className="res-msg">Buscando…</p>}
              {erro && <p className="res-msg erro">{erro}</p>}
              {resultado && (
                <small>
                  NOME, @ OU E-MAIL · {resultado.length} {resultado.length === 1 ? 'CONTA' : 'CONTAS'}
                </small>
              )}
              {resultado?.length === 0 && <p className="res-msg">Nenhuma conta com “{termo.trim()}”.</p>}
              {resultado?.map((p) => (
                <Link
                  key={p.userId}
                  para={`/admin/contas/${encodeURIComponent(p.userId)}`}
                  classe={p.userId === userId ? 'ri on' : 'ri'}
                >
                  <Avatar fotoUrl={p.fotoUrl} nome={p.nome} />
                  <span className="ri-tx">
                    <b>{nomeDaPessoa(p)}</b>
                    <span>{p.arroba ? `@${p.arroba}` : 'sem @'}</span>
                  </span>
                  <span className={`st ${etiquetaDaSituacao(p.situacao).classe}`}><i />{etiquetaDaSituacao(p.situacao).texto}</span>
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
      {userId ? (
        <FichaCarregada key={userId} eu={eu} userId={userId} />
      ) : (
        <div className="cx vazio-vg">
          <div className="ok-g"><Icone nome="pessoa" /></div>
          <h2>Ache uma conta</h2>
          <p>Busque pelo nome, por parte do @ ou pelo e-mail inteiro. A ficha mostra o histórico e as ações.</p>
        </div>
      )}
    </>
  )
}

function FichaCarregada({ eu, userId }: { eu: Eu; userId: string }) {
  const [ficha, setFicha] = useState<DadosDaFicha | null>()
  const [erro, setErro] = useState<string>()
  const [versao, setVersao] = useState(0)

  useEffect(() => {
    const controle = new AbortController()
    buscarFicha(userId, controle.signal)
      .then((corpo) => setFicha(lerFicha(corpo)))
      .catch((e: unknown) => {
        if (!controle.signal.aborted) setErro(erroDaTela(e))
      })
    return () => controle.abort()
  }, [userId, versao])

  function recarregar() {
    setErro(undefined)
    setVersao((v) => v + 1)
  }

  if (erro) {
    return (
      <div className="cx estado" role="alert">
        <p>{erro}</p>
        <button type="button" className="bt" onClick={recarregar}>Tentar de novo</button>
        <button type="button" className="bt" onClick={() => navegar('/admin/contas')}>Buscar outra conta</button>
      </div>
    )
  }
  if (ficha === undefined) return <p className="cx estado" role="status">Carregando…</p>
  if (ficha === null) return <p className="cx estado" role="alert">Não deu pra ler essa conta. Tenta de novo.</p>
  return <Ficha ficha={ficha} eu={eu} aoMudar={recarregar} />
}
