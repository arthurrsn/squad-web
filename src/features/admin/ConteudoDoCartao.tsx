import { useState } from 'react'
import {
  fotoDaCopia,
  fotosDoPost,
  nomeDoAutor,
  pedidoDaContestacao,
  rotuloDoMotivo,
  textosDaCopia,
  type Autor,
  type Cartao,
} from './fila.ts'

/** A foto é da pessoa; sem foto http(s), a inicial do nome. Conta apagada fica só com o texto. */
export function AutorDoCartao({ autor }: { autor: Autor }) {
  const [falhou, setFalhou] = useState(false)
  const foto = autor.fotoUrl && /^https?:\/\//.test(autor.fotoUrl) && !falhou ? autor.fotoUrl : null
  const inicial = autor.nome?.trim().charAt(0).toUpperCase()
  return (
    <div className="autor">
      {foto ? (
        <img className="avatar" src={foto} alt="" width={40} height={40} onError={() => setFalhou(true)} />
      ) : (
        inicial && <span className="avatar" aria-hidden="true">{inicial}</span>
      )}
      <span>{nomeDoAutor(autor)}</span>
    </div>
  )
}

function Miniatura({ url, alt }: { url: string; alt: string }) {
  const [falhou, setFalhou] = useState(false)
  if (falhou) return <span className="miniatura">Foto indisponível</span>
  // O link abre a foto inteira: decidir entre sensível e normal exige ver em tamanho real.
  return (
    <a href={url} target="_blank" rel="noopener noreferrer">
      <img className="miniatura" src={url} alt={alt} width={96} height={96} loading="lazy" onError={() => setFalhou(true)} />
    </a>
  )
}

/** Sem foto, ou com a foto que não abre mais, fica uma caixa com o aviso, e não a imagem quebrada. */
function FotoDoPerfil({ url }: { url: string | null }) {
  const [falhou, setFalhou] = useState(false)
  if (!url || falhou) return <span className="foto-denunciada">{url ? 'Foto indisponível' : 'Sem foto'}</span>
  return (
    <a href={url} target="_blank" rel="noopener noreferrer">
      <img className="foto-denunciada" src={url} alt="Foto do perfil na hora da denúncia" onError={() => setFalhou(true)} />
    </a>
  )
}

function Textos({ copia }: { copia: Cartao['copia'] }) {
  const textos = textosDaCopia(copia)
  if (textos.length === 0) return null
  return (
    <dl className="copia">
      {textos.map((t) => (
        <div key={t.rotulo}>
          <dt>{t.rotulo}</dt>
          <dd>{t.valor}</dd>
        </div>
      ))}
    </dl>
  )
}

/** O que foi denunciado, do jeito que a pessoa vê: fotos e legenda no post, a citação no comentário. */
export function ConteudoDoCartao({ cartao }: { cartao: Cartao }) {
  if (cartao.alvo === 'POST') {
    const fotos = fotosDoPost(cartao.copia)
    return (
      <>
        {fotos.length > 0 && (
          <ul className="miniaturas">
            {fotos.map((f) => (
              <li key={f.url}>
                <Miniatura url={f.url} alt={f.alt} />
              </li>
            ))}
          </ul>
        )}
        <Textos copia={cartao.copia} />
      </>
    )
  }
  if (cartao.alvo === 'COMENTARIO') {
    const comentario = cartao.copia.texto?.trim()
    return comentario ? <blockquote className="citacao">{comentario}</blockquote> : null
  }
  const foto = fotoDaCopia(cartao.copia)
  return (
    <>
      {cartao.alvo === 'PERFIL' && <FotoDoPerfil url={foto} />}
      <Textos copia={cartao.copia} />
    </>
  )
}

export function BlocoContestacao({ cartao }: { cartao: Cartao }) {
  const pedido = pedidoDaContestacao(cartao)
  const original = cartao.denuncias.find((d) => d.contestacao)
  return (
    <section className="contestacao">
      {original && <p className="ajuda">Denúncia original: {rotuloDoMotivo(original.motivo)}</p>}
      <span className="tag az">PEDIDO DE REVISÃO</span>
      {pedido ? <blockquote className="citacao">{pedido}</blockquote> : <p>Quem postou não escreveu um pedido.</p>}
    </section>
  )
}
