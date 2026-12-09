import { useState } from 'react'
import { Link } from '../../core/Link'
import { BuscaDoTopo } from './BuscaDoTopo'
import { primeiroNome, type Eu } from './eu.ts'
import { Icone, type NomeDoIcone } from './Icone'
import {
  etiquetaDoItem,
  linhaDoJogo,
  linkDoOrganizar,
  semResultado,
  tendencia,
  type CampeonatoDoDia,
  type Contador,
  type Jogo,
  type ProximoJogo,
  type Resumo,
  type TimeDoJogo,
  type TipoDoItem,
} from './resumo.ts'
import { dataDoTopo, haQuanto, haQuantoFrase, quandoDoJogo, saudacao } from './tempo.ts'

type Props = { eu: Eu; resumo?: Resumo; erro?: string; aoTentar: () => void }

const ICONES: Record<TipoDoItem, NomeDoIcone> = {
  DENUNCIA: 'bandeira',
  CHAMADO: 'chat',
  RESULTADO: 'trofeu',
  CONTESTACAO: 'escudo',
  RASCUNHO: 'trofeu',
  PRAZO: 'relogio',
  NO_FEED: 'feed',
}

export function VisaoGeral({ eu, resumo, erro, aoTentar }: Props) {
  // A hora de quando a tela abriu: os "há 19 h" não precisam andar enquanto ela está aberta.
  const [agora] = useState(() => new Date())
  const tranquilo = resumo?.precisaDeVoce.total === 0
  const nome = primeiroNome(eu.nome)
  const titulo = tranquilo ? 'Dia tranquilo' : saudacao(agora)
  return (
    <>
      <div className="top">
        <div>
          <small>{dataDoTopo(agora)}</small>
          <h1>{nome ? `${titulo}, ${nome}` : titulo}</h1>
        </div>
        <div className="acs"><BuscaDoTopo /></div>
      </div>
      {erro ? (
        <div className="cx estado" role="alert">
          <p>{erro}</p>
          <button type="button" className="bt" onClick={aoTentar}>Tentar de novo</button>
        </div>
      ) : !resumo ? (
        <p className="cx estado" role="status">Carregando…</p>
      ) : (
        <Painel resumo={resumo} agora={agora} />
      )}
    </>
  )
}

function Painel({ resumo, agora }: { resumo: Resumo; agora: Date }) {
  const { contadores: c, precisaDeVoce } = resumo
  const denuncias = c.denunciasAbertas
  const chamados = c.chamadosEsperando
  const desdeDenuncia = haQuantoFrase(denuncias.quando, agora)
  const desdeChamado = haQuantoFrase(chamados.quando, agora)
  return (
    <>
      <div className="kpis">
        <Cartao
          rotulo="DENÚNCIAS ABERTAS"
          contador={denuncias}
          alerta
          texto={
            denuncias.quantos === 0
              ? 'Nenhuma esperando'
              : `${desdeDenuncia ? `A mais antiga ${desdeDenuncia}. ` : ''}O app promete resposta em 24 h.`
          }
          para="/admin/denuncias"
          tela="Denúncias"
        />
        <Cartao
          rotulo="CHAMADOS ESPERANDO A SQUAD"
          contador={chamados}
          alerta
          texto={chamados.quantos === 0 ? 'Tudo respondido' : desdeChamado ? `O mais antigo ${desdeChamado}` : ''}
          para="/admin/atendimento?situacao=ESPERANDO_SQUAD"
          tela="Atendimento"
        />
        <Cartao
          rotulo="CAMPEONATOS NO AR"
          contador={c.campeonatosNoAr}
          texto={c.campeonatosNoAr.detalhe ?? (c.campeonatosNoAr.quantos === 0 ? 'Nenhum no ar' : '')}
          extra={c.rascunhos.quantos > 0 ? `${c.rascunhos.quantos} ${c.rascunhos.quantos === 1 ? 'RASCUNHO' : 'RASCUNHOS'}` : undefined}
          para="/admin/campeonatos?situacao=EM_ANDAMENTO"
          tela="Campeonatos"
        />
        <Cartao
          rotulo="POSTS DA SQUAD NO FEED"
          contador={c.postsNoAr}
          texto={c.postsNoAr.detalhe ?? (c.postsNoAr.quantos === 0 ? 'Nenhum no ar' : '')}
          para="/admin/posts-da-squad?situacao=NO_AR"
          tela="Posts da Squad"
        />
      </div>
      <div className="duas vg">
        {precisaDeVoce.total === 0 ? (
          <div className="cx vazio-vg">
            <div className="ok-g"><Icone nome="ok" /></div>
            <h2>Nada precisando de você agora</h2>
            <p>Denúncias, chamados e jogos estão em dia. O que chegar aparece aqui, com o mais antigo em cima.</p>
          </div>
        ) : (
          <section className="cx" aria-labelledby="precisa">
            <h2 id="precisa">Precisa de você agora <span className="h2-n">{precisaDeVoce.total} ao todo</span></h2>
            <ul className="lns">
              {precisaDeVoce.itens.map((i, n) => {
                const etiqueta = etiquetaDoItem(i.tipo)
                const conteudo = (
                  <>
                    <span className="ti"><Icone nome={ICONES[i.tipo]} /></span>
                    <span className="tx">
                      <b>{i.titulo}</b>
                      {i.texto && <span>{i.texto}</span>}
                    </span>
                    <span className="ln-fim">
                      <span className={`tag ${etiqueta.cor}`}>{etiqueta.rotulo}</span>
                      <span className="qd">{haQuanto(i.desde, agora)}</span>
                    </span>
                  </>
                )
                return (
                  <li key={`${i.tipo}-${n}`}>
                    {i.link ? <Link para={i.link} classe="ln">{conteudo}</Link> : <div className="ln">{conteudo}</div>}
                  </li>
                )
              })}
            </ul>
          </section>
        )}
        {resumo.campeonatoDoDia ? (
          <DoDia campeonato={resumo.campeonatoDoDia} agora={agora} />
        ) : (
          <Proximo jogo={resumo.proximoJogo} agora={agora} />
        )}
      </div>
    </>
  )
}

type CartaoProps = {
  rotulo: string
  contador: Contador
  texto: string
  para: string
  tela: string
  alerta?: boolean
  extra?: string
}

/** Para denúncias e chamados, subir é ruim (vermelho); nos outros, a tendência é neutra. */
function Cartao({ rotulo, contador, texto, para, tela, alerta, extra }: CartaoProps) {
  const t = tendencia(contador)
  const classe = !t ? '' : !alerta ? 'neutra' : t.sobe ? 'sobe' : 'desce'
  return (
    <Link para={para} classe={alerta && contador.quantos > 0 ? 'cx kpi al' : 'cx kpi'}>
      <small>{rotulo}</small>
      <b className="numero">{contador.quantos}</b>
      {extra ? <em>{extra}</em> : t && <em className={classe}>{t.texto}</em>}
      {texto && <span>{texto}</span>}
      <i className="ir">Abrir {tela}<Icone nome="dir" /></i>
    </Link>
  )
}

function Time({ time }: { time: TimeDoJogo }) {
  if (!time) return <span className="tmc">A definir</span>
  return (
    <span className="tmc">
      <i style={time.cor ? { background: time.cor } : undefined} />
      {time.nome}
    </span>
  )
}

function Confronto({ jogo }: { jogo: Jogo }) {
  return (
    <b className="vs">
      <Time time={jogo.timeA} /> × <Time time={jogo.timeB} />
    </b>
  )
}

function DoDia({ campeonato, agora }: { campeonato: CampeonatoDoDia; agora: Date }) {
  return (
    <section className="cx" aria-labelledby="do-dia">
      <h2 id="do-dia">
        {campeonato.nome} hoje <Link para={linkDoOrganizar(campeonato.id)} classe="h2-a">Abrir Organizar</Link>
      </h2>
      <ul className="lns">
        {campeonato.jogos.map((j) => (
          <li key={j.jogoId} className="ln jogo">
            <span className="qd">{quandoDoJogo(j.quando, agora)}</span>
            <span className="tx">
              <Confronto jogo={j} />
              <span>{linhaDoJogo(j)}</span>
              {semResultado(j, agora) && <span className="tag vm">SEM RESULTADO</span>}
            </span>
            {!j.temResultado && (
              <Link para={linkDoOrganizar(campeonato.id, j.jogoId)} classe="bt sm pri">Lançar</Link>
            )}
          </li>
        ))}
        {campeonato.travas.map((t, n) => (
          <li key={`${t.tipo}-${n}`} className="ln trava">
            <span className="ti"><Icone nome={t.tipo === 'JOGO_SEM_HORA' ? 'cal' : 'trofeu'} /></span>
            <span className="tx"><b>{t.texto}</b></span>
            <Link para={linkDoOrganizar(campeonato.id, t.jogoId)} classe="bt sm">
              {t.tipo === 'JOGO_SEM_HORA' ? 'Marcar' : 'Sortear'}
            </Link>
          </li>
        ))}
        {campeonato.premioPronto !== null && (
          <li className="ln">
            <span className="ti"><Icone nome="coroa" /></span>
            <span className="tx">
              <b>Prêmio de perfil</b>
              <span>{campeonato.premioPronto ? 'Os kits do prêmio estão prontos' : 'Falta escolher kit para o prêmio'}</span>
            </span>
            <span className={campeonato.premioPronto ? 'tag vd' : 'tag vm'}>{campeonato.premioPronto ? 'PRONTO' : 'FALTA'}</span>
          </li>
        )}
      </ul>
    </section>
  )
}

function Proximo({ jogo, agora }: { jogo: ProximoJogo | null; agora: Date }) {
  return (
    <section className="cx" aria-labelledby="proximo">
      <h2 id="proximo">Próximo jogo</h2>
      {jogo ? (
        <div className="prox">
          <small>{[quandoDoJogo(jogo.quando, agora), jogo.quadra].filter(Boolean).join(' · ')}</small>
          <b>{jogo.fase ? `${jogo.fase} do ${jogo.campeonatoNome}` : jogo.campeonatoNome}</b>
          <Confronto jogo={jogo} />
          <Link para={linkDoOrganizar(jogo.campeonatoId, jogo.jogoId)} classe="bt sm">Ver no Organizar</Link>
        </div>
      ) : (
        <p className="prox-vazio">Nenhum jogo de campeonato da Squad marcado.</p>
      )}
    </section>
  )
}
