import icone from '../../assets/icone-squad.png'
import type { Form } from './corpoDoPost.ts'
import { ROXO, textoSobre, VERDE } from './posts.ts'

/** O card do post como vai ficar no topo da Resenha do app, com as cores escolhidas (post-da-squad-card). */
export function PreviaDoPost({ f }: { f: Form }) {
  const borda = f.corDaBorda ?? ROXO
  const corDoBotao = f.botaoCor ?? VERDE
  const texto = f.texto.trim()
  return (
    <aside className="pv" aria-label="Prévia do post no app">
      <small className="pv-k">ASSIM APARECE NO APP</small>
      <div className="pv-cel">
        <article className="pv-card" style={{ borderColor: borda, boxShadow: `0 0 32px ${borda}40` }}>
          <header>
            <img src={icone} alt="" width={30} height={30} />
            <div>
              <b>Squad</b>
              <small>RECADO PRA VOCÊ</small>
            </div>
          </header>
          {f.arteUrl ? (
            <img className="pv-arte" src={f.arteUrl} alt="A imagem do post" />
          ) : (
            <div className="pv-arte vazia">A imagem do post entra aqui (4:5)</div>
          )}
          {(texto || f.comBotao) && (
            <div className="pv-pe">
              {texto && <p>{texto}</p>}
              {f.comBotao && (
                <span className="pv-bot" style={{ background: corDoBotao, color: textoSobre(corDoBotao) }}>
                  {f.botaoTexto.trim() || 'Texto do botão'}
                </span>
              )}
            </div>
          )}
        </article>
      </div>
      <p className="aj">O card muda junto com o formulário: imagem, descrição, borda e botão.</p>
    </aside>
  )
}
