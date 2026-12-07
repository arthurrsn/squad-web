import { useState } from 'react'
import { codigoDoErro } from '../../core/api/erros.ts'
import { decidir } from './api.ts'
import { AutorDoCartao, BlocoContestacao, ConteudoDoCartao } from './ConteudoDoCartao.tsx'
import {
  AJUDA_FORA_DO_FEED,
  decisoesDoCartao,
  denunciasNovas,
  ehContestacao,
  etiquetasDoCartao,
  foraDoFeed,
  mensagemDoErro,
  quando,
  rotuloDaDecisao,
  rotuloDoConfirmar,
  rotuloDoMotivo,
  textoDaConfirmacao,
  tituloDoCartao,
  type Cartao,
  type Decisao,
} from './fila.ts'

const CLASSES: Partial<Record<Decisao, string>> = { remover: 'perigo', desfazer: 'principal' }

type Props = { cartao: Cartao; aoResolver: (aviso?: string) => void }

export function CartaoDaFila({ cartao, aoResolver }: Props) {
  const [decisao, setDecisao] = useState<Decisao>()
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string>()
  const contestacao = ehContestacao(cartao)
  const novas = denunciasNovas(cartao)
  const total = novas.length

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
      setErro(mensagemDoErro(e))
      setEnviando(false)
    }
  }

  return (
    <li className="cartao">
      <div className="etiquetas">
        {etiquetasDoCartao(cartao).map((e) => (
          <span key={e} className="etiqueta">{e}</span>
        ))}
      </div>
      {foraDoFeed(cartao) && <p className="ajuda">{AJUDA_FORA_DO_FEED}</p>}
      <AutorDoCartao autor={cartao.autor} />
      <h2>{tituloDoCartao(cartao)}</h2>
      <ConteudoDoCartao cartao={cartao} />
      {contestacao && <BlocoContestacao cartao={cartao} />}
      {novas.length > 0 && (
        <>
          <p className="ajuda numero">{total === 1 ? '1 denúncia' : `${total} denúncias`}</p>
          <ol className="denuncias">
            {novas.map((d, i) => (
              <li key={`${d.criadaEm}-${i}`}>
                <strong>{rotuloDoMotivo(d.motivo)}</strong> <span className="ajuda numero">{quando(d.criadaEm)}</span>
                {d.comentario && <p>{d.comentario}</p>}
              </li>
            ))}
          </ol>
        </>
      )}
      {decisao ? (
        <>
          <p>{textoDaConfirmacao(decisao, cartao.alvo)}</p>
          <div className="acoes">
            <button
              type="button"
              className={CLASSES[decisao]}
              onClick={() => void confirmar(decisao)}
              disabled={enviando}
            >
              {rotuloDoConfirmar(decisao, enviando)}
            </button>
            <button type="button" onClick={() => setDecisao(undefined)} disabled={enviando}>Voltar</button>
          </div>
        </>
      ) : (
        <div className="acoes">
          {decisoesDoCartao(cartao).map((d) => (
            <button key={d} type="button" className={CLASSES[d]} onClick={() => setDecisao(d)}>
              {rotuloDaDecisao(d)}
            </button>
          ))}
        </div>
      )}
      {erro && <p className="erro" role="alert">{erro}</p>}
    </li>
  )
}
