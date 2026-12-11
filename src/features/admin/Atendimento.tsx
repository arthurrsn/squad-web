import { useEffect, useState } from 'react'
import { navegar } from '../../core/caminho.ts'
import { Link } from '../../core/Link'
import { buscarChamados } from './api.ts'
import {
  buscaDaFila,
  enderecoDoAtendimento,
  etiquetaDoAssunto,
  lerFila,
  paginacao,
  POR_PAGINA,
  textoDaOrdem,
  ordemPadrao,
  SITUACOES,
  textoDoResponsavel,
  type Fila,
  type Filtro,
} from './regrasDoChamado.ts'
import { Avatar, BolinhaDaEquipe } from './Avatar'
import { Conversa } from './Conversa'
import { erroDaTela } from './erros.ts'
import type { Eu } from './eu.ts'
import { Icone } from './Icone'
import { haQuanto } from './tempo.ts'

type Props = { eu: Eu; id: string | null; filtro: Filtro; aoMudar: () => void }

const ESPERA_MS = 300

/** Atendimento (w09): a fila por situação, a conversa e a ficha. No celular, a lista e a conversa são telas separadas. */
export function Atendimento({ eu, id, filtro, aoMudar }: Props) {
  const [versao, setVersao] = useState(0)

  return (
    <div className={id ? 'at aberto' : 'at'}>
      <Lista eu={eu} id={id} filtro={filtro} versao={versao} />
      {id ? (
        <Conversa
          key={id}
          id={id}
          eu={eu}
          filtro={filtro}
          aoMudar={() => {
            setVersao((v) => v + 1)
            aoMudar()
          }}
        />
      ) : (
        <div className="conv vazio-at">
          <div className="ok-g"><Icone nome="chat" /></div>
          <h2>Escolha um chamado</h2>
          <p>A conversa, a ficha da pessoa e as ações aparecem aqui.</p>
        </div>
      )}
    </div>
  )
}

function Lista({ eu, id, filtro, versao }: { eu: Eu; id: string | null; filtro: Filtro; versao: number }) {
  const { situacao, busca, pagina, responsavel, ordem } = filtro
  const [termo, setTermo] = useState(busca ?? '')
  const [buscaVista, setBuscaVista] = useState(busca)
  const [estado, setEstado] = useState<{ chave: string; fila?: Fila; erro?: string }>({ chave: '' })
  const [tentativa, setTentativa] = useState(0)
  const chave = `${situacao}|${busca ?? ''}|${pagina}|${responsavel ?? ''}|${ordem ?? ''}|${versao}|${tentativa}`
  const [agora, setAgora] = useState(() => new Date())

  // A busca mudou por fora (atalho da ficha de Contas, busca do topo): o campo passa a mostrar a nova.
  if (busca !== buscaVista) {
    setBuscaVista(busca)
    if (buscaDaFila(termo) !== busca) setTermo(busca ?? '')
  }

  // A chave junta aba, busca, página e as recargas: cada uma vai uma vez ao servidor.
  useEffect(() => {
    const controle = new AbortController()
    buscarChamados({ situacao, busca, pagina, responsavel, ordem }, POR_PAGINA, controle.signal)
      .then((corpo) => {
        setEstado({ chave, fila: lerFila(corpo) })
        setAgora(new Date())
      })
      .catch((e: unknown) => {
        if (!controle.signal.aborted) setEstado({ chave, erro: erroDaTela(e) })
      })
    return () => controle.abort()
  }, [chave, situacao, busca, pagina, responsavel, ordem])

  // Resolver o último da última página deixa a página vazia: vai para a última que ainda tem chamado.
  const ultimaPagina = estado.chave === chave && estado.fila ? paginacao(estado.fila).paginas : null
  useEffect(() => {
    if (ultimaPagina !== null && pagina > ultimaPagina) {
      navegar(enderecoDoAtendimento({ situacao, busca, responsavel, ordem, pagina: ultimaPagina }, id ?? undefined), true)
    }
  }, [ultimaPagina, pagina, situacao, busca, responsavel, ordem, id])

  // A busca vai para o endereço depois que a pessoa para de digitar, voltando para a página 1.
  useEffect(() => {
    const nova = buscaDaFila(termo)
    if (nova === busca) return
    const espera = setTimeout(
      () => navegar(enderecoDoAtendimento({ situacao, busca: nova, responsavel, ordem, pagina: 1 }, id ?? undefined), true),
      ESPERA_MS,
    )
    return () => clearTimeout(espera)
  }, [termo, situacao, busca, responsavel, ordem, id])

  const fila = estado.chave === chave ? estado.fila : undefined
  const erro = estado.chave === chave ? estado.erro : undefined
  // A fila velha fica na tela enquanto a nova chega (troca de página, recarga depois de responder).
  const mostrar = fila ?? (estado.fila && !erro ? estado.fila : undefined)
  const ordemAtual = ordem ?? ordemPadrao(situacao)
  // Mudar de filtro volta para a página 1, mantendo o resto.
  const com = (mudanca: Partial<Filtro>) => enderecoDoAtendimento({ ...filtro, pagina: 1, ...mudanca })
  const atendentes = (mostrar?.atendentes ?? []).filter((a) => a.userId !== eu.userId)
  const outro = responsavel && responsavel !== 'EU' && responsavel !== 'NINGUEM' ? responsavel : ''
  const pag = mostrar && paginacao(mostrar)

  return (
    <section className="lis" aria-label="Chamados">
      <div className="lis-top">
        <h1>Atendimento</h1>
        <label className="busca">
          <Icone nome="busca" />
          <span className="so-leitor">Buscar chamado</span>
          <input type="search" value={termo} placeholder="Nome, @ ou nº do chamado" onChange={(e) => setTermo(e.target.value)} />
        </label>
        <div className="fil" role="group" aria-label="Situação">
          {SITUACOES.map((s) => (
            <Link
              key={s.situacao}
              para={com({ situacao: s.situacao === filtro.situacao ? null : s.situacao, ordem: null })}
              classe={s.situacao === filtro.situacao ? 'aba on' : 'aba'}
              atual={s.situacao === filtro.situacao}
            >
              {s.rotulo} {mostrar && <em>{mostrar.porSituacao[s.situacao]}</em>}
            </Link>
          ))}
        </div>
        <div className="fil quem" role="group" aria-label="Com quem está o chamado">
          <Link para={com({ responsavel: responsavel === 'EU' ? null : 'EU' })} classe={responsavel === 'EU' ? 'aba on' : 'aba'} atual={responsavel === 'EU'}>
            Comigo
          </Link>
          <Link
            para={com({ responsavel: responsavel === 'NINGUEM' ? null : 'NINGUEM' })}
            classe={responsavel === 'NINGUEM' ? 'aba on' : 'aba'}
            atual={responsavel === 'NINGUEM'}
          >
            Sem responsável
          </Link>
          <label className={outro ? 'aba sel on' : 'aba sel'}>
            <span className="so-leitor">Atendente</span>
            <select value={outro} onChange={(e) => navegar(com({ responsavel: e.target.value || null }))}>
              <option value="">Atendente</option>
              {atendentes.map((a) => (
                <option key={a.userId} value={a.userId}>{a.nome ?? 'Conta apagada'}</option>
              ))}
              {outro && !atendentes.some((a) => a.userId === outro) && <option value={outro}>Quem você escolheu</option>}
            </select>
          </label>
        </div>
      </div>
      <Link
        para={com({ ordem: ordemAtual === 'ANTIGOS' ? 'RECENTES' : 'ANTIGOS' })}
        classe="ordem"
      >
        {textoDaOrdem(situacao, ordem)} <span aria-hidden="true">⇅</span>
      </Link>
      {erro ? (
        <div className="estado" role="alert">
          <p>{erro}</p>
          <button type="button" className="bt" onClick={() => setTentativa((t) => t + 1)}>Tentar de novo</button>
        </div>
      ) : !mostrar ? (
        <p className="estado" role="status">Carregando…</p>
      ) : mostrar.itens.length === 0 ? (
        <div className="vazio-lis">
          <b>{filtro.busca ? `Nenhum chamado com “${filtro.busca}” aqui` : 'Nenhum chamado aqui'}</b>
          <span>{filtro.busca ? 'Tente outra aba ou outra busca.' : 'O que chegar aparece nesta lista.'}</span>
        </div>
      ) : (
        <ul className="chs-l" aria-busy={!fila}>
          {mostrar.itens.map((c) => {
            const dono = textoDoResponsavel(c.responsavel, eu.userId)
            return (
              <li key={c.id}>
                <Link para={enderecoDoAtendimento(filtro, c.id)} classe={c.id === id ? 'ch on' : 'ch'} atual={c.id === id}>
                  <Avatar fotoUrl={c.pessoa.fotoUrl} nome={c.pessoa.nome} />
                  <span className="tx">
                    <span className="l1">
                      <b>{c.pessoa.nome ?? 'Conta apagada'}</b>
                      <small>{haQuanto(c.esperandoDesde, agora)}</small>
                    </span>
                    <span className="p">{c.ultimaMensagem ?? `Chamado ${c.numero}`}</span>
                    <span className="tg">
                      <span className={c.id === id ? 'tag am' : 'tag'}>{etiquetaDoAssunto(c.assunto)}</span>
                      {c.reaberto && <span className="tag az">REABERTO</span>}
                      {c.encerrado && <span className="tag">ENCERRADO</span>}
                      {dono && (
                        <span className={dono.eu ? 'dono eu' : 'dono'}>
                          <BolinhaDaEquipe fotoUrl={dono.fotoUrl} inicial={dono.inicial} />{dono.texto}
                        </span>
                      )}
                    </span>
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
      {pag && mostrar.total > 0 && (
        <nav className="pag" aria-label="Páginas">
          <span>{pag.faixa}</span>
          <div className="pgs">
            <PaginaLink filtro={filtro} pagina={mostrar.pagina - 1} ativo={mostrar.pagina > 1} rotulo="Página anterior" seta="‹" />
            <b>{pag.texto}</b>
            <PaginaLink filtro={filtro} pagina={mostrar.pagina + 1} ativo={mostrar.pagina < pag.paginas} rotulo="Próxima página" seta="›" />
          </div>
        </nav>
      )}
    </section>
  )
}

type PaginaProps = { filtro: Filtro; pagina: number; ativo: boolean; rotulo: string; seta: string }

function PaginaLink({ filtro, pagina, ativo, rotulo, seta }: PaginaProps) {
  if (!ativo) return <span className="pg off" aria-hidden="true">{seta}</span>
  return <Link para={enderecoDoAtendimento({ ...filtro, pagina })} classe="pg" rotulo={rotulo}>{seta}</Link>
}
