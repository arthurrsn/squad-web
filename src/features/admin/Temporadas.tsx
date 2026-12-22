import { useEffect, useState } from 'react'
import { Link } from '../../core/Link'
import { buscarTemporadas } from './apiDaLiga.ts'
import { erroDaTela } from './erros.ts'
import { ESPORTES } from './liga.ts'
import { NovaTemporada } from './NovaTemporada'
import { TemporadaDetalhe } from './TemporadaDetalhe'
import { lerListaDeTemporadas, periodoEmTexto, situacaoEmTexto, type Temporada } from './dadosDaTemporada.ts'
import { Icone } from './Icone'
import './temporadas.css'

type Props = { sub: 'lista' | 'nova' | 'detalhe'; id: string | null; pode: boolean }

/** Temporadas da Liga (w17): lista, criar e a temporada aberta. Só ADMIN e DONO mexem; a equipe vê. */
export function Temporadas({ sub, id, pode }: Props) {
  if (sub === 'nova') return <NovaTemporada pode={pode} />
  if (sub === 'detalhe' && id) return <TemporadaDetalhe id={id} pode={pode} />
  return <ListaDeTemporadas pode={pode} />
}

function BotaoCriar({ pode, grande }: { pode: boolean; grande?: boolean }) {
  const texto = grande ? 'Criar a primeira temporada' : 'Criar temporada'
  if (!pode) return <button type="button" className="bt pri" disabled title="Só ADMIN e DONO criam temporadas"><Icone nome="mais" /> {texto}</button>
  return <Link para="/admin/liga/temporadas/nova" classe="bt pri"><Icone nome="mais" /> {texto}</Link>
}

const PASSOS = [
  ['Criar', 'nome, datas, finalistas e prêmio'],
  ['Aberta', '3 meses; a tabela mostra os Ídolos e depois por pontos'],
  ['Fechar', 'convida os Ídolos e completa as vagas por pontos, gera as marcas, puxa para o meio e recalibra as faixas'],
  ['Final', 'a equipe cria em Campeonatos, como oficial'],
]

function ListaDeTemporadas({ pode }: { pode: boolean }) {
  const [itens, setItens] = useState<Temporada[]>()
  const [proximo, setProximo] = useState<string | null>(null)
  const [erro, setErro] = useState<string>()
  const [tentativa, setTentativa] = useState(0)
  const [maisOcupado, setMaisOcupado] = useState(false)
  const [agora] = useState(() => new Date())

  useEffect(() => {
    const c = new AbortController()
    buscarTemporadas(null, c.signal)
      .then((corpo) => {
        const lida = lerListaDeTemporadas(corpo)
        setItens(lida.itens)
        setProximo(lida.proximo)
        setErro(undefined)
      })
      .catch((e: unknown) => {
        if (!c.signal.aborted) setErro(erroDaTela(e))
      })
    return () => c.abort()
  }, [tentativa])

  async function verMais() {
    if (!proximo || maisOcupado) return
    setMaisOcupado(true)
    try {
      const lida = lerListaDeTemporadas(await buscarTemporadas(proximo))
      setItens((atual) => {
        const ja = new Set((atual ?? []).map((t) => t.id))
        return [...(atual ?? []), ...lida.itens.filter((t) => !ja.has(t.id))]
      })
      setProximo(lida.proximo)
    } catch (e) {
      setErro(erroDaTela(e))
    } finally {
      setMaisOcupado(false)
    }
  }

  const vazio = itens !== undefined && itens.length === 0 && !erro
  return (
    <div className="tp">
      <header className="tp-topo">
        <div>
          <small className="tp-rot">DISPUTA A CADA 3 MESES, COM FINAL OFICIAL</small>
          <h1>Temporadas</h1>
        </div>
        <BotaoCriar pode={pode} />
      </header>
      {!pode && <p className="tp-aj">Só ADMIN e DONO mexem nas temporadas. Você vê tudo.</p>}

      {erro && (
        <div className="estado cx" role="alert">
          <p className="erro">{erro}</p>
          <button type="button" className="bt sm" onClick={() => setTentativa((t) => t + 1)}>Tentar de novo</button>
        </div>
      )}
      {!erro && !itens && <p className="estado cx" role="status">Carregando…</p>}

      {vazio && (
        <section className="tp-vazio cx">
          <i aria-hidden="true"><Icone nome="coroa" /></i>
          <h2>Nenhuma temporada ainda</h2>
          <p>A Liga já está valendo. Quando a equipe abrir a primeira, a tabela da temporada mostra quem está na final: os Ídolos e, sobrando vaga, os próximos em pontos.</p>
          <BotaoCriar pode={pode} grande />
        </section>
      )}

      {itens && itens.length > 0 && (
        <section className="tp-lista cx" aria-label="Temporadas">
          <table>
            <thead>
              <tr>
                <th scope="col">Temporada</th><th scope="col">Datas</th><th scope="col">Finalistas</th><th scope="col">Situação</th><th scope="col"><span className="so-leitor">Ações</span></th>
              </tr>
            </thead>
            <tbody>
              {itens.map((t) => (
                <tr key={t.id}>
                  <th scope="row">
                    <i className="tp-ico" aria-hidden="true"><Icone nome="coroa" /></i>
                    <span>
                      <Link para={`/admin/liga/temporadas/${encodeURIComponent(t.id)}`} classe="tp-nome">{t.nome}</Link>
                      <small className="tp-dots">{ESPORTES.map((e) => <em key={e.valor} className={`tp-esp ${e.valor}`}><i aria-hidden="true" />{e.rotulo}</em>)}</small>
                    </span>
                  </th>
                  <td>{periodoEmTexto(t)}</td>
                  <td>{t.finalistas} por esporte</td>
                  <td><span className={`tp-sit ${t.situacao}`}>{situacaoEmTexto(t, agora)}</span></td>
                  <td className="tp-acao">
                    {t.situacao === 'FECHADA'
                      ? <Link para="/admin/campeonatos" classe="bt pri sm">Criar a final em Campeonatos</Link>
                      : <Link para={`/admin/liga/temporadas/${encodeURIComponent(t.id)}`} classe="bt sm">{t.situacao === 'ABERTA' ? 'Ver tabela' : 'Abrir'}</Link>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <footer>
            <span>{itens.length}{proximo ? '+' : ''} {itens.length === 1 ? 'temporada' : 'temporadas'}</span>
            {proximo && <button type="button" className="bt sm" onClick={() => void verMais()} disabled={maisOcupado}>{maisOcupado ? 'Carregando…' : 'Ver mais'}</button>}
          </footer>
        </section>
      )}

      <section className="tp-como-funciona cx" aria-label="Como funciona">
        <small className="tp-rot">COMO FUNCIONA</small>
        <ol>
          {PASSOS.map(([titulo, texto], i) => (
            <li key={titulo} className={i === 0 && vazio ? 'on' : undefined}><b>{titulo}</b><span>{texto}</span></li>
          ))}
        </ol>
      </section>
    </div>
  )
}
