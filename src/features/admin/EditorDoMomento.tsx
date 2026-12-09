import { useId, useRef, useState } from 'react'
import { CampoDeArquivo } from './CampoDeArquivo'
import { Icone } from './Icone'
import { CHAVES, LIMITES_DO_MOMENTO, moverFoto, type Foto, type Momento, inserirChave } from './momentos.ts'
import { CORES_DA_BORDA, CORES_DO_BOTAO } from './posts.ts'
import { SeletorDeCor } from './SeletorDeCor'

type Props = {
  m: Momento
  erro: string | null
  aoMudar: (parte: Partial<Momento>) => void
}

/** O editor de um momento aberto: arte, texto com chaves, botão e cores; em Melhores momentos, as fotos. */
export function EditorDoMomento({ m, erro, aoMudar }: Props) {
  const id = useId()
  const texto = useRef<HTMLTextAreaElement>(null)

  function chave(c: string) {
    const t = texto.current
    const r = inserirChave(m.texto, c, t?.selectionStart ?? null, t?.selectionEnd ?? null)
    aoMudar({ texto: r.texto })
    requestAnimationFrame(() => {
      t?.focus()
      t?.setSelectionRange(r.cursor, r.cursor)
    })
  }

  return (
    <div className="fd-ed">
      <div className="cmp">
        <span className="rot">ARTE DO POST</span>
        <CampoDeArquivo
          uso="POST"
          nome={null}
          url={m.arteUrl}
          regra="JPG ou PNG, 4:5, até 2 MB. Sem arte, sai a capa do campeonato."
          vazio="Sem arte própria"
          aoEnviado={(a) => aoMudar({ arteChave: a.chave, arteUrl: a.url })}
          aoRemover={() => aoMudar({ arteChave: null, arteUrl: null })}
        />
      </div>
      <div className="cmp">
        <label className="rot" htmlFor={`${id}-tx`}>TEXTO</label>
        <textarea
          id={`${id}-tx`}
          ref={texto}
          rows={3}
          value={m.texto}
          maxLength={LIMITES_DO_MOMENTO.texto + 50}
          aria-invalid={erro ? true : undefined}
          onChange={(e) => aoMudar({ texto: e.target.value })}
        />
        <div className="fd-chaves">
          <span className="aj">Toque para pôr no texto:</span>
          {CHAVES.map((c) => (
            <button key={c} type="button" className="bt sm" onClick={() => chave(c)}>{`{${c}}`}</button>
          ))}
          <span className="aj fd-cont">{[...m.texto.trim()].length}/{LIMITES_DO_MOMENTO.texto}</span>
        </div>
        {erro && <p className="erro" role="alert">{erro}</p>}
      </div>
      <div className="duas-c">
        <div className="cmp">
          <label className="rot" htmlFor={`${id}-bt`}>TEXTO DO BOTÃO</label>
          <input id={`${id}-bt`} value={m.botaoTexto} maxLength={LIMITES_DO_MOMENTO.botao} placeholder="Ver campeonato" onChange={(e) => aoMudar({ botaoTexto: e.target.value })} />
        </div>
        <SeletorDeCor rotulo="COR DO BOTÃO" atalhos={CORES_DO_BOTAO} valor={m.corBotao} ajuda="Sem cor, o verde da Squad." aoMudar={(c) => aoMudar({ corBotao: c })} />
      </div>
      <SeletorDeCor rotulo="COR DA BORDA" atalhos={CORES_DA_BORDA} valor={m.corDaBorda} ajuda="Sem cor, o roxo da Squad." aoMudar={(c) => aoMudar({ corDaBorda: c })} />
      {m.tipo === 'MELHORES_MOMENTOS' && <Fotos fotos={m.fotos} aoMudar={(fotos) => aoMudar({ fotos })} />}
    </div>
  )
}

/** Até 10 fotos, na ordem do carrossel: arrastar ou os botões de mover (teclado). */
function Fotos({ fotos, aoMudar }: { fotos: Foto[]; aoMudar: (f: Foto[]) => void }) {
  const [arrastando, setArrastando] = useState<number | null>(null)
  const cabe = fotos.length < LIMITES_DO_MOMENTO.fotos
  return (
    <div className="cmp">
      <span className="rot">FOTOS DO CARROSSEL · {fotos.length}/{LIMITES_DO_MOMENTO.fotos}</span>
      <ol className="fd-fotos">
        {fotos.map((f, i) => (
          <li
            key={f.chave}
            draggable
            className={arrastando === i ? 'arr' : undefined}
            onDragStart={() => setArrastando(i)}
            onDragEnd={() => setArrastando(null)}
            onDragOver={(e) => e.preventDefault()}
            onDrop={() => {
              if (arrastando !== null) aoMudar(moverFoto(fotos, arrastando, i))
              setArrastando(null)
            }}
          >
            {f.url ? <img src={f.url} alt={`Foto ${i + 1}`} loading="lazy" /> : <span className="fd-sem">Foto {i + 1}</span>}
            <div className="fd-foto-b">
              <button type="button" className="bt sm" aria-label={`Mover a foto ${i + 1} para a esquerda`} disabled={i === 0} onClick={() => aoMudar(moverFoto(fotos, i, i - 1))}><Icone nome="volta" /></button>
              <button type="button" className="bt sm vm" aria-label={`Tirar a foto ${i + 1}`} onClick={() => aoMudar(fotos.filter((_, j) => j !== i))}><Icone nome="x" /></button>
              <button type="button" className="bt sm" aria-label={`Mover a foto ${i + 1} para a direita`} disabled={i === fotos.length - 1} onClick={() => aoMudar(moverFoto(fotos, i, i + 1))}><Icone nome="dir" /></button>
            </div>
          </li>
        ))}
      </ol>
      {cabe ? (
        <CampoDeArquivo
          uso="MOMENTO_FOTO"
          nome={null}
          url={null}
          regra="JPG ou PNG, até 2 MB cada. Arraste para mudar a ordem."
          vazio="Adicionar foto"
          aoEnviado={(a) => aoMudar([...fotos, { chave: a.chave, url: a.url }])}
        />
      ) : (
        <p className="aj">Chegou ao limite de {LIMITES_DO_MOMENTO.fotos} fotos. Tire uma para pôr outra.</p>
      )}
    </div>
  )
}
