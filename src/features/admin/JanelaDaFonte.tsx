import { useEffect, useState, type FormEvent } from 'react'
import { criarFonte, pedirEnvioDeFonte, subirArquivo } from './api.ts'
import { perdeuOPainel } from './erros.ts'
import { Icone } from './Icone'
import { Janela } from './Janela'
import {
  arquivoDeFonte, conferenciasDaFonte, descricaoDoTamanho, erroDaFonte, lerEnvio, lerFonteCriada, LICENCAS,
  nomeDaFonte, NOMES_DIFICEIS, type ErroDaFonte, type Licenca,
} from './regrasDosKits.ts'

export type FonteSubida = { id: string; nome: string; url: string | null }

type Props = { aoFechar: () => void; aoSubir: (f: FonteSubida) => void }

const FALHA_NO_ENVIO = 'A fonte não subiu. Confere a conexão e tenta de novo.'

/** "Subir fonte" (w14-kit-fonte): o servidor recria a fonte, confere as letras do português e corta o tamanho. */
export function JanelaDaFonte({ aoFechar, aoSubir }: Props) {
  const [arquivo, setArquivo] = useState<File | null>(null)
  const [familia, setFamilia] = useState<string | null>(null)
  const [chave, setChave] = useState<string | null>(null)
  const [origem, setOrigem] = useState('')
  const [licenca, setLicenca] = useState<Licenca | null>(null)
  const [permite, setPermite] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<ErroDaFonte | null>(null)
  const [subida, setSubida] = useState<(FonteSubida & { tamanhoFinal: number }) | null>(null)

  // A prévia usa o arquivo escolhido, lido no navegador: mostra os nomes difíceis antes de subir.
  useEffect(() => {
    if (!arquivo) return
    let vale = true
    const nome = `KitPrevia${Date.now()}`
    arquivo
      .arrayBuffer()
      .then((bytes) => new FontFace(nome, bytes).load())
      .then((face) => {
        if (!vale) return
        document.fonts.add(face)
        setFamilia(nome)
      })
      .catch(() => {
        if (vale) setFamilia(null)
      })
    return () => {
      vale = false
    }
  }, [arquivo])

  function escolher(f: File | undefined) {
    if (!f) return
    setErro(null)
    setChave(null)
    setFamilia(null)
    const problema = arquivoDeFonte(f.name, f.size)
    if (problema) {
      setArquivo(null)
      setErro({ onde: 'arquivo', texto: problema })
      return
    }
    setArquivo(f)
  }

  async function subir(e: FormEvent) {
    e.preventDefault()
    if (!arquivo || enviando) return
    if (!permite) {
      setErro({ onde: 'licenca', texto: 'Confirme que a licença permite usar a fonte dentro de um app.' })
      return
    }
    setEnviando(true)
    setErro(null)
    try {
      // A chave fica guardada: tentar de novo não sobe o arquivo outra vez (o servidor devolve a mesma fonte).
      let enviada = chave
      if (!enviada) {
        const envio = lerEnvio(await pedirEnvioDeFonte(arquivo.size))
        if (!envio) throw new Error('envio')
        await subirArquivo(envio, arquivo).catch(() => {
          throw new Error('armazenamento')
        })
        enviada = envio.chave
        setChave(enviada)
      }
      const nome = nomeDaFonte(arquivo.name)
      const criada = lerFonteCriada(await criarFonte(enviada, nome, origem.trim(), licenca ?? 'OUTRA', permite))
      if (!criada) throw new Error('resposta')
      setSubida({ id: criada.id, nome, url: criada.url, tamanhoFinal: criada.tamanhoFinal })
    } catch (falha: unknown) {
      if (falha instanceof Error && falha.message === 'armazenamento') setErro({ onde: 'geral', texto: FALHA_NO_ENVIO })
      else if (!perdeuOPainel(falha)) setErro(erroDaFonte(falha))
    } finally {
      setEnviando(false)
    }
  }

  const msg = (onde: ErroDaFonte['onde']) => (erro?.onde === onde ? <p className="erro" role="alert">{erro.texto}</p> : null)

  return (
    <Janela titulo="Subir fonte" aoFechar={aoFechar} ocupado={enviando}>
      <form className="jan-form kfon" onSubmit={(e) => void subir(e)}>
        <label className="up kfon-arq">
          <span className="ar xadrez" aria-hidden="true"><Icone nome="fonte" /></span>
          <span className="up-tx">
            <b>{arquivo?.name ?? 'Escolher arquivo'}</b>
            <span>
              {!arquivo
                ? 'TTF, OTF ou WOFF2 até 2 MB. Vale só para o nome e o título.'
                : subida
                  ? `${descricaoDoTamanho(arquivo.size)} enviada · ${descricaoDoTamanho(subida.tamanhoFinal)} depois de cortar para o português`
                  : `${descricaoDoTamanho(arquivo.size)} · o servidor confere ao subir`}
            </span>
          </span>
          <input
            type="file"
            accept=".ttf,.otf,.woff2,font/ttf,font/otf,font/woff2"
            disabled={enviando || subida !== null}
            onChange={(e) => escolher(e.target.files?.[0])}
          />
        </label>
        {msg('arquivo')}
        {msg('letras')}
        {subida && (
          <ul className="cks">
            {conferenciasDaFonte(subida.tamanhoFinal).map((c) => <li key={c}><Icone nome="ok" />{c}</li>)}
          </ul>
        )}
        {arquivo && (
          <>
            <span className="rotulo">PRÉVIA COM NOMES DIFÍCEIS</span>
            <div className="fprev" style={familia ? { fontFamily: `"${familia}", var(--font-grito)` } : undefined}>
              {NOMES_DIFICEIS.map((n) => <span key={n}>{n}</span>)}
            </div>
            {!familia && <p className="aj">O navegador não abriu essa fonte; o servidor confere ao subir.</p>}
          </>
        )}
        <label className="rotulo" htmlFor="fonte-origem">DE ONDE VEIO</label>
        <input
          id="fonte-origem"
          required
          maxLength={300}
          value={origem}
          disabled={subida !== null}
          placeholder="Google Fonts · fonts.google.com/specimen/…"
          onChange={(e) => setOrigem(e.target.value)}
        />
        <fieldset disabled={subida !== null}>
          <legend>LICENÇA</legend>
          <div className="chs">
            {LICENCAS.map(([l, rotulo]) => (
              <label key={l} className={licenca === l ? 'on' : undefined}>
                <input type="radio" name="licenca" required checked={licenca === l} onChange={() => setLicenca(l)} />
                {rotulo}
              </label>
            ))}
          </div>
        </fieldset>
        <label className="lic">
          <input
            type="checkbox"
            checked={permite}
            disabled={subida !== null}
            aria-invalid={erro?.onde === 'licenca'}
            onChange={(e) => {
              setPermite(e.target.checked)
              if (erro?.onde === 'licenca') setErro(null)
            }}
          />
          <span>A licença permite usar a fonte dentro de um app</span>
        </label>
        {msg('licenca')}
        {msg('geral')}
        <div className="mb">
          {subida ? (
            <button type="button" className="bt pri" onClick={() => aoSubir(subida)}>Usar no kit</button>
          ) : (
            <>
              <button type="button" className="bt" onClick={aoFechar} disabled={enviando}>Cancelar</button>
              <button type="submit" className="bt pri" disabled={!arquivo || enviando}>
                {enviando ? 'Subindo…' : 'Subir fonte'}
              </button>
            </>
          )}
        </div>
      </form>
    </Janela>
  )
}
