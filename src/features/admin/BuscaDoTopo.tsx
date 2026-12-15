import { useState } from 'react'
import { Link } from '../../core/Link'
import { buscarTudo } from './api.ts'
import { Avatar } from './Avatar'
import { etiquetaDaSituacao, lerAchados, nomeDaPessoa, telaDeTodos } from './busca.ts'
import { Icone } from './Icone'
import { useBusca } from './useBusca.ts'

const SITUACAO_DO_CAMPEONATO: Record<string, string> = {
  RASCUNHO: 'Rascunho',
  INSCRICOES: 'Inscrições',
  EM_ANDAMENTO: 'Em andamento',
  ENCERRADO: 'Encerrado',
  CANCELADO: 'Cancelado',
}

/** A busca de tudo da Visão geral: campeonatos, pessoas e chamados, enquanto digita. */
export function BuscaDoTopo() {
  const [termo, setTermo] = useState('')
  const [aberta, setAberta] = useState(false)
  const { resultado, erro, carregando } = useBusca(termo, buscarTudo, lerAchados)
  const mostrar = aberta && termo.trim().length >= 2

  return (
    <div
      className="busca-wrap"
      onKeyDown={(e) => e.key === 'Escape' && setAberta(false)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setAberta(false)
      }}
    >
      <label className="busca">
        <Icone nome="busca" />
        <span className="so-leitor">Buscar</span>
        <input
          type="search"
          value={termo}
          placeholder="Achar pessoa, @, campeonato ou chamado"
          onChange={(e) => {
            setTermo(e.target.value)
            setAberta(true)
          }}
          onFocus={() => setAberta(true)}
          aria-expanded={mostrar}
          aria-controls="busca-de-tudo"
        />
      </label>
      {mostrar && (
        <div className="res" id="busca-de-tudo" role="region" aria-label="Resultados da busca" aria-live="polite">
          {carregando && <p className="res-msg">Buscando…</p>}
          {erro && <p className="res-msg erro">{erro}</p>}
          {resultado && resultado.total === 0 && <p className="res-msg">Nada com “{termo.trim()}”.</p>}
          {resultado && resultado.campeonatos.length > 0 && (
            <>
              <small>CAMPEONATOS · {resultado.campeonatos.length}</small>
              {resultado.campeonatos.map((c) => (
                <Link key={c.id} para={`/admin/campeonatos/${encodeURIComponent(c.id)}`} classe="ri">
                  <span className="ri-ic"><Icone nome="trofeu" /></span>
                  <span className="ri-tx">
                    <b>{c.nome}</b>
                    <span>{[SITUACAO_DO_CAMPEONATO[c.situacao ?? ''], c.local].filter(Boolean).join(' · ')}</span>
                  </span>
                </Link>
              ))}
            </>
          )}
          {resultado && resultado.pessoas.length > 0 && (
            <>
              <small>PESSOAS · {resultado.pessoas.length}</small>
              {resultado.pessoas.map((p) => (
                <Link key={p.userId} para={`/admin/contas/${encodeURIComponent(p.userId)}`} classe="ri">
                  <Avatar fotoUrl={p.fotoUrl} nome={p.nome} />
                  <span className="ri-tx">
                    <b>{nomeDaPessoa(p)}</b>
                    <span>{p.arroba ? `@${p.arroba}` : 'sem @'}</span>
                  </span>
                  <span className={`st ${etiquetaDaSituacao(p.situacao).classe}`}><i />{etiquetaDaSituacao(p.situacao).texto}</span>
                </Link>
              ))}
            </>
          )}
          {resultado && resultado.chamados.length > 0 && (
            <>
              <small>CHAMADOS · {resultado.chamados.length}</small>
              {resultado.chamados.map((c) => (
                <Link key={c.id} para={`/admin/atendimento/${encodeURIComponent(c.id)}`} classe="ri">
                  <span className="ri-ic"><Icone nome="chat" /></span>
                  <span className="ri-tx">
                    <b>#{c.numero}{c.texto ? ` · “${c.texto}”` : ''}</b>
                    <span>{c.arroba ? `@${c.arroba}` : 'Chamado'}</span>
                  </span>
                </Link>
              ))}
            </>
          )}
          {resultado && resultado.total > 0 && (
            <Link para={telaDeTodos(resultado, termo)} classe="ve">Ver os {resultado.total} resultados</Link>
          )}
        </div>
      )}
    </div>
  )
}
