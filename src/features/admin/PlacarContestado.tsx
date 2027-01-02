import { useEffect, useRef, useState } from 'react'
import { buscarCampeonato } from './api.ts'
import { esporteDoCampeonato } from './contestacoes.ts'
import { EsporteDaLiga } from './EsporteDaLiga.tsx'
import { buscarContestacoes } from './apiDaLiga.ts'
import { CabecaDaFila, type Aba } from './CabecaDaFila'
import { CasoDaContestacao } from './CasoDaContestacao'
import { faltaPara, lerFilaDeContestacoes, placarEmTexto, tituloDoJogo, type ItemDaFila } from './contestacoes.ts'
import { erroDaTela } from './erros.ts'
import { Impedidos } from './Impedidos'
import './suspeitas.css'
import './contestacoes.css'

const ROTULO_DA_SITUACAO = {
  ESPERANDO_OUTRO_LADO: 'Esperando o outro lado',
  PARA_DECIDIR: 'As duas versões',
  DECIDIDA: 'Decidida',
} as const

/** Placar contestado (w15): só do campeonato oficial. A equipe vê; ADMIN e DONO decidem e tiram castigo. */
export function PlacarContestado({ pode }: { pode: boolean }) {
  const [aba, setAba] = useState<Aba>('PARA_DECIDIR')
  return (
    <div className={aba === 'IMPEDIDOS' ? 'sp ct-imp' : 'sp'}>
      {aba === 'IMPEDIDOS' ? (
        <Impedidos pode={pode} aba={aba} aoTrocar={setAba} />
      ) : (
        <ListaDeContestacoes key={aba} situacao={aba} pode={pode} aba={aba} aoTrocar={setAba} />
      )}
    </div>
  )
}

type ListaProps = { situacao: 'PARA_DECIDIR' | 'DECIDIDAS'; pode: boolean; aba: Aba; aoTrocar: (a: Aba) => void }

function ListaDeContestacoes({ situacao, pode, aba, aoTrocar }: ListaProps) {
  const [itens, setItens] = useState<ItemDaFila[]>()
  const [proximo, setProximo] = useState<string | null>(null)
  const [erro, setErro] = useState<string>()
  const [tentativa, setTentativa] = useState(0)
  const [escolhida, setEscolhida] = useState<string | null>(null)
  const [maisOcupado, setMaisOcupado] = useState(false)
  const cache = useRef(new Map<string, string>())
  const [esportes, setEsportes] = useState(new Map<string, string>())

  useEffect(() => {
    const controle = new AbortController()
    const ids = new Set(itens?.map((item) => item.campeonatoId))
    for (const id of ids) {
      if (!id || cache.current.has(id)) continue
      esporteDoCampeonato(buscarCampeonato(id, controle.signal)).then((esporte) => {
        if (esporte && !controle.signal.aborted) {
          cache.current.set(id, esporte)
          setEsportes(new Map(cache.current))
        }
      })
    }
    return () => controle.abort()
  }, [itens])

  const [agora] = useState(() => new Date())

  useEffect(() => {
    const c = new AbortController()
    buscarContestacoes(situacao, null, c.signal)
      .then((corpo) => {
        const lida = lerFilaDeContestacoes(corpo)
        setItens(lida.itens)
        setProximo(lida.proximo)
        setErro(undefined)
      })
      .catch((e: unknown) => {
        if (!c.signal.aborted) setErro(erroDaTela(e))
      })
    return () => c.abort()
  }, [situacao, tentativa])

  async function verMais() {
    if (!proximo || maisOcupado) return
    setMaisOcupado(true)
    try {
      const lida = lerFilaDeContestacoes(await buscarContestacoes(situacao, proximo))
      setItens((atual) => {
        const ja = new Set((atual ?? []).map((i) => i.id))
        return [...(atual ?? []), ...lida.itens.filter((i) => !ja.has(i.id))]
      })
      setProximo(lida.proximo)
    } catch (e) {
      setErro(erroDaTela(e))
    } finally {
      setMaisOcupado(false)
    }
  }

  function decidiu(id: string) {
    const restantes = (itens ?? []).filter((i) => i.id !== id)
    setItens(restantes)
    setEscolhida(restantes[0]?.id ?? null)
  }

  const atual = itens?.find((i) => i.id === escolhida) ?? itens?.[0]
  const vazio = itens && itens.length === 0 && !erro
  return (
    <>
      <section className="sp-fila" aria-label="Fila">
      <CabecaDaFila aba={aba} aoTrocar={aoTrocar} />
      <small className="sp-rot">{situacao === 'PARA_DECIDIR' ? 'PRAZO MAIS PERTO PRIMEIRO' : 'DECIDIDAS RECENTES'}</small>
      {erro && (
        <div className="estado" role="alert">
          <p className="erro">{erro}</p>
          <button type="button" className="bt sm" onClick={() => setTentativa((t) => t + 1)}>Tentar de novo</button>
        </div>
      )}
      {!erro && !itens && <p className="estado" role="status">Carregando…</p>}
      {itens && itens.length > 0 && (
        <ul>
          {itens.map((i) => {
            const esporte = i.campeonatoId && esportes.get(i.campeonatoId)
            const falta = faltaPara(i.respostaAte, agora)
            return (
              <li key={i.id}>
                <button type="button" aria-pressed={i.id === atual?.id} onClick={() => setEscolhida(i.id)}>
                  <span className="sp-txt">
                    <b>{tituloDoJogo(i)}</b>
                    <small>
                      {esporte && <><EsporteDaLiga esporte={esporte} /> · </>}
                      {i.campeonato} · lançado {placarEmTexto(i.lancado)}
                      {i.situacao === 'DECIDIDA' && i.vale ? ` · valeu o ${i.vale === 'LANCADO' ? 'lançado' : 'contestado'}` : ''}
                    </small>
                    <em className={`sp-tag ct-${i.situacao}`}>{ROTULO_DA_SITUACAO[i.situacao]}</em>
                  </span>
                  {i.situacao !== 'DECIDIDA' && falta && <time dateTime={i.respostaAte ?? undefined}>{falta}</time>}
                </button>
              </li>
            )
          })}
        </ul>
      )}
      {proximo && (
        <button type="button" className="bt sm sp-mais" onClick={() => void verMais()} disabled={maisOcupado}>
          {maisOcupado ? 'Carregando…' : 'Ver mais'}
        </button>
      )}
      {itens && itens.length > 0 && <small className="sp-rodape">{itens.length}{proximo ? '+' : ''} {itens.length === 1 ? 'caso' : 'casos'}</small>}
      </section>
      {vazio && <Vazio situacao={situacao} />}
      {atual && <CasoDaContestacao key={atual.id} id={atual.id} pode={pode} aoDecidir={() => decidiu(atual.id)} />}
    </>
  )
}

function Vazio({ situacao }: { situacao: 'PARA_DECIDIR' | 'DECIDIDAS' }) {
  return (
    <div className="sp-vazio ct-vazio">
      <i aria-hidden="true">✓</i>
      <h2>{situacao === 'PARA_DECIDIR' ? 'Nada para decidir' : 'Nenhuma decisão ainda'}</h2>
      <p>
        {situacao === 'PARA_DECIDIR'
          ? 'Quando um responsável contestar o placar de um jogo oficial, o caso aparece aqui.'
          : 'As contestações decididas ficam aqui, com o porquê que os dois times leram.'}
      </p>
    </div>
  )
}
