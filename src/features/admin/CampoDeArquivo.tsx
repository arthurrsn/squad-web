import { useState } from 'react'
import type { UsoDaArte } from './arteDoCartaz.ts'
import { enviarArte, erroDoEnvio, type ArteEnviada } from './envioDaArte.ts'
import { Icone } from './Icone'

type Props = {
  uso: UsoDaArte
  nome: string | null
  url: string | null
  regra: string
  vazio: string
  aoEnviado: (a: ArteEnviada) => void
  aoRemover?: () => void
}

const ACEITA: Record<UsoDaArte, string> = {
  CAMPEONATO: 'image/png',
  CAMPEONATO_FUNDO: 'image/jpeg,image/png',
  CAMPEONATO_TEXTURA: 'image/png',
  CAMPEONATO_VITRINE: 'image/png',
  MOMENTO_FOTO: 'image/jpeg,image/png',
  POST: 'image/jpeg,image/png',
}

/** Um arquivo do cartaz ou do post: prévia, regra, Trocar e Remover. Arquivo fora da regra é recusado antes de subir. */
export function CampoDeArquivo({ uso, nome, url, regra, vazio, aoEnviado, aoRemover }: Props) {
  const [subindo, setSubindo] = useState(false)
  const [erro, setErro] = useState<string>()

  async function escolher(arquivo: File | undefined) {
    if (!arquivo) return
    setSubindo(true)
    setErro(undefined)
    try {
      aoEnviado(await enviarArte(uso, arquivo))
    } catch (e: unknown) {
      setErro(erroDoEnvio(e))
    } finally {
      setSubindo(false)
    }
  }

  return (
    <div className={erro ? 'arte-cx inv' : 'arte-cx'}>
      {url ? <img src={url} alt="" /> : <span className="arte-v"><Icone nome="up" /></span>}
      <div>
        <b>{nome ?? (url ? 'Arquivo enviado' : vazio)}</b>
        <span className="aj">{regra}</span>
        <div className="arte-b">
          <label className="bt sm">
            <Icone nome="up" /> {subindo ? 'Subindo…' : url ? 'Trocar' : 'Subir'}
            <input
              type="file"
              className="so-leitor"
              accept={ACEITA[uso]}
              disabled={subindo}
              onChange={(e) => {
                void escolher(e.target.files?.[0])
                e.target.value = ''
              }}
            />
          </label>
          {url && aoRemover && <button type="button" className="bt sm vm" onClick={aoRemover} disabled={subindo}>Remover</button>}
        </div>
        {erro && <p className="erro" role="alert">{erro}</p>}
      </div>
    </div>
  )
}
