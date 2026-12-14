import { useState } from 'react'
import { codigoDoErro } from '../../core/api/erros.ts'
import { banirPelaFila, decidir, suspenderPelaFila } from './api.ts'
import { AutorDoCartao, BlocoContestacao, ConteudoDoCartao } from './ConteudoDoCartao.tsx'
import { erroDaTela } from './erros.ts'
import {
  AJUDA_FORA_DO_FEED,
  decisoesDoCartao,
  denunciasNovas,
  etiquetasDoCartao,
  foraDoFeed,
  mensagemDoErro,
  rotuloDaDecisao,
  rotuloDoConfirmar,
  rotuloDoMotivo,
  textoDaConfirmacao,
  tituloDoCartao,
  type Cartao,
  type Decisao,
} from './fila.ts'
import { JanelaDePunicao } from './JanelaDePunicao'
import { haQuanto } from './tempo.ts'

const CLASSES: Partial<Record<Decisao, string>> = { remover: 'vm', desfazer: 'pri' }

// pune: administrador e Dono suspendem e banem; o membro só decide o conteúdo (o back recusa o resto com 403).
type Props = { cartao: Cartao; pune: boolean; aoResolver: (aviso?: string) => void }

/** Os motivos agrupados, do que mais aparece para o que menos aparece. */
function motivosContados(cartao: Cartao): { motivo: string; vezes: number }[] {
  const contagem = new Map<string, number>()
  for (const d of denunciasNovas(cartao)) contagem.set(d.motivo, (contagem.get(d.motivo) ?? 0) + 1)
  return [...contagem].map(([motivo, vezes]) => ({ motivo, vezes })).sort((a, b) => b.vezes - a.vezes)
}

export function CartaoDaFila({ cartao, pune, aoResolver }: Props) {
  const [decisao, setDecisao] = useState<Decisao>()
  const [punicao, setPunicao] = useState<'suspender' | 'banir'>()
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string>()
  const [agora] = useState(() => new Date())
  const novas = denunciasNovas(cartao)
  const motivos = motivosContados(cartao)
  const comentarios = novas.filter((d) => d.comentario?.trim())
  const maisAntiga = cartao.denuncias.map((d) => d.criadaEm).sort()[0] ?? null
  // Sem autor (conta apagada) não há a quem suspender ou banir.
  const temAutor = cartao.autor.nome !== null

  async function confirmar(escolhida: Decisao) {
    setErro(undefined)
    setEnviando(true)
    try {
      await decidir[escolhida](cartao.alvo, cartao.alvoId)
      aoResolver()
    } catch (e) {
      if (codigoDoErro(e) === 'SEM_DENUNCIA_ABERTA') {
        aoResolver(mensagemDoErro(e))
        return
      }
      setErro(erroDaTela(e))
      setEnviando(false)
    }
  }

  async function punir(dias: number, motivo: string, nota: string | null) {
    if (punicao === 'banir') await banirPelaFila(cartao.alvo, cartao.alvoId, motivo, nota)
    else await suspenderPelaFila(cartao.alvo, cartao.alvoId, dias, motivo, nota)
    setPunicao(undefined)
    aoResolver()
  }

  return (
    <li className="cx den">
      <div className="cont">
        <div className="hd">
          {etiquetasDoCartao(cartao).map((e, i) => (
            <span key={e} className={i === 0 && cartao.alvo === 'POST' ? 'tag vm' : 'tag'}>{e}</span>
          ))}
          <AutorDoCartao autor={cartao.autor} />
          <span className="qd">HÁ {haQuanto(maisAntiga, agora)}</span>
        </div>
        {foraDoFeed(cartao) && <p className="aj">{AJUDA_FORA_DO_FEED}</p>}
        <h2 className="den-t">{tituloDoCartao(cartao)}</h2>
        <ConteudoDoCartao cartao={cartao} />
      </div>
      <div className="mot">
        {cartao.denuncias.some((d) => d.contestacao) && <BlocoContestacao cartao={cartao} />}
        {motivos.length > 0 && (
          <>
            <h3 className="h5">MOTIVOS</h3>
            {motivos.map((m) => (
              <div key={m.motivo} className="q">
                {rotuloDoMotivo(m.motivo)}
                <b>{m.vezes}</b>
              </div>
            ))}
            {comentarios.map((d, i) => (
              <blockquote key={`${d.criadaEm}-${i}`}>“{d.comentario?.trim()}”</blockquote>
            ))}
          </>
        )}
        {decisao ? (
          <div className="conf">
            <p>{textoDaConfirmacao(decisao, cartao.alvo)}</p>
            <div className="dec">
              <button type="button" className="bt sm" onClick={() => setDecisao(undefined)} disabled={enviando}>Voltar</button>
              <button
                type="button"
                className={`bt sm ${decisao === 'remover' ? 'vm pri' : 'pri'}`}
                onClick={() => void confirmar(decisao)}
                disabled={enviando}
              >
                {rotuloDoConfirmar(decisao, enviando)}
              </button>
            </div>
          </div>
        ) : (
          <div className="dec">
            {decisoesDoCartao(cartao).map((d) => (
              <button key={d} type="button" className={`bt sm ${CLASSES[d] ?? ''}`} onClick={() => setDecisao(d)}>
                {rotuloDaDecisao(d)}
              </button>
            ))}
            {temAutor && pune && (
              <>
                <button type="button" className="bt sm vm" onClick={() => setPunicao('suspender')}>Suspender</button>
                <button type="button" className="bt sm vm pri" onClick={() => setPunicao('banir')}>Banir</button>
              </>
            )}
          </div>
        )}
        {erro && <p className="erro" role="alert">{erro}</p>}
      </div>
      {punicao && (
        <JanelaDePunicao
          tipo={punicao}
          arroba={cartao.autor.arroba}
          motivoInicial={motivos[0]?.motivo}
          aoConfirmar={punir}
          aoFechar={() => setPunicao(undefined)}
        />
      )}
    </li>
  )
}
