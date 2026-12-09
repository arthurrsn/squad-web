import { useEffect, useState } from 'react'
import { apagarFonte, buscarFontes } from './api.ts'
import { erroDaTela, mensagemDoErro, perdeuOPainel } from './erros.ts'
import { Icone } from './Icone'
import { Janela } from './Janela'
import { JanelaDaFonte } from './JanelaDaFonte'
import { lerFontes, type Fonte } from './regrasDosKits.ts'
import { diaCurto } from './tempo.ts'

/** "Fontes" da biblioteca: as fontes do nome que a equipe subiu, com licença e onde estão em uso. */
export function JanelaDeFontes({ aoFechar }: { aoFechar: () => void }) {
  const [fontes, setFontes] = useState<Fonte[]>()
  const [erro, setErro] = useState<string>()
  const [versao, setVersao] = useState(0)
  const [subindo, setSubindo] = useState(false)
  const [apagando, setApagando] = useState<string | null>(null)
  const [erroDe, setErroDe] = useState<{ id: string; texto: string } | null>(null)

  useEffect(() => {
    const controle = new AbortController()
    buscarFontes(controle.signal)
      .then((corpo) => {
        setFontes(lerFontes(corpo))
        setErro(undefined)
      })
      .catch((e: unknown) => {
        if (!controle.signal.aborted) setErro(erroDaTela(e))
      })
    return () => controle.abort()
  }, [versao])

  async function apagar(id: string) {
    setApagando(id)
    setErroDe(null)
    try {
      await apagarFonte(id)
      setFontes((atual) => atual?.filter((f) => f.id !== id))
    } catch (e: unknown) {
      if (!perdeuOPainel(e)) setErroDe({ id, texto: mensagemDoErro(e) })
    } finally {
      setApagando(null)
    }
  }

  if (subindo) {
    return (
      <JanelaDaFonte
        aoFechar={() => setSubindo(false)}
        aoSubir={() => {
          setSubindo(false)
          setVersao((v) => v + 1)
        }}
      />
    )
  }

  return (
    <Janela titulo="Fontes" aoFechar={aoFechar} ocupado={apagando !== null}>
      <p className="mt">Valem só para o nome e o título do perfil. Fonte que está num kit não pode ser apagada.</p>
      {erro ? (
        <div className="estado" role="alert">
          <p className="erro">{erro}</p>
          <button type="button" className="bt sm" onClick={() => setVersao((v) => v + 1)}>Tentar de novo</button>
        </div>
      ) : !fontes ? (
        <p className="mt" role="status">Carregando…</p>
      ) : fontes.length === 0 ? (
        <p className="mt">Nenhuma fonte ainda: os kits usam a Big Shoulders, a fonte da Squad.</p>
      ) : (
        <ul className="kfontes">
          {fontes.map((f) => (
            <li key={f.id}>
              <span className="tx">
                <b>{f.nome}</b>
                <span>
                  {[f.origem, `licença ${f.licenca}`, f.subidaPor && `subida por ${f.subidaPor}`, f.subidaEm && diaCurto(f.subidaEm).toLowerCase()]
                    .filter(Boolean)
                    .join(' · ')}
                </span>
                {f.usadaEm.length > 0 && <span>Em uso: {f.usadaEm.join(', ')}</span>}
                {erroDe?.id === f.id && <span className="erro" role="alert">{erroDe.texto}</span>}
              </span>
              {f.usadaEm.length === 0 && (
                <button type="button" className="bt sm vm" disabled={apagando !== null} onClick={() => void apagar(f.id)}>
                  {apagando === f.id ? 'Apagando…' : 'Apagar'}
                </button>
              )}
            </li>
          ))}
        </ul>
      )}
      <div className="mb">
        <button type="button" className="bt" onClick={aoFechar}>Fechar</button>
        <button type="button" className="bt pri" onClick={() => setSubindo(true)}><Icone nome="mais" />Subir fonte</button>
      </div>
    </Janela>
  )
}
