import icone from '../../assets/icone-squad.png'
import type { Form } from './corpoDoPost.ts'
import { brilhoDaBorda, fundoDe, ROXO, textoSobre, textoSobreDegrade, VERDE, type Degrade } from './posts.ts'

type Cartao = {
  rotulo: string
  borda: string | null
  degradeDaBorda: Degrade | null
  arteUrl: string | null
  /** O que aparece no lugar da imagem quando não tem: texto ou a capa colorida do momento. */
  semArte: { texto: string; cor?: string }
  texto: string
  botao: { texto: string; cor: string | null; degrade: Degrade | null } | null
}

/**
 * O card do Post da Squad como fica no topo da Resenha do app (post-da-squad-card). O mesmo para o post feito à mão
 * e para o momento do campeonato, que sai como post.
 */
export function CartaoDoPost({ rotulo, borda, degradeDaBorda, arteUrl, semArte, texto, botao }: Cartao) {
  const corDaBorda = borda ?? ROXO
  const corDoBotao = botao?.cor ?? VERDE
  return (
    <article
      className="pv-card"
      style={{
        background: `linear-gradient(var(--painel-caixa), var(--painel-caixa)) padding-box, ${fundoDe(corDaBorda, degradeDaBorda)} border-box`,
        boxShadow: brilhoDaBorda(corDaBorda, degradeDaBorda),
      }}
    >
      <header>
        <img src={icone} alt="" width={30} height={30} />
        <div>
          <b>Squad</b>
          <small>{rotulo}</small>
        </div>
      </header>
      {arteUrl ? (
        <img className="pv-arte" src={arteUrl} alt="A imagem do post" />
      ) : (
        <div className="pv-arte vazia" style={semArte.cor ? { background: semArte.cor } : undefined}>{semArte.texto}</div>
      )}
      {(texto || botao) && (
        <div className="pv-pe">
          {texto && <p>{texto}</p>}
          {botao && (
            <span
              className="pv-bot"
              style={{
                background: fundoDe(corDoBotao, botao.degrade),
                color: botao.degrade ? textoSobreDegrade(botao.degrade.cores) : textoSobre(corDoBotao),
              }}
            >
              {botao.texto}
            </span>
          )}
        </div>
      )}
    </article>
  )
}

/** A prévia do post feito à mão, ao lado do formulário. */
export function PreviaDoPost({ f }: { f: Form }) {
  return (
    <aside className="pv" aria-label="Prévia do post no app">
      <small className="pv-k">ASSIM APARECE NO APP</small>
      <div className="pv-cel">
        <CartaoDoPost
          rotulo="RECADO PRA VOCÊ"
          borda={f.corDaBorda}
          degradeDaBorda={f.degradeDaBorda}
          arteUrl={f.arteUrl}
          semArte={{ texto: 'A imagem do post entra aqui (4:5)' }}
          texto={f.texto.trim()}
          botao={f.comBotao ? { texto: f.botaoTexto.trim() || 'Texto do botão', cor: f.botaoCor, degrade: f.botaoDegrade } : null}
        />
      </div>
      <p className="aj">O card muda junto com o formulário: imagem, descrição, borda e botão.</p>
    </aside>
  )
}
