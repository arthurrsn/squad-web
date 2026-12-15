import { useEffect, useId, useState } from 'react'
import { buscarElenco, confirmarSorteio, previaDoSorteio, recusarTime, tirarTime } from './api.ts'
import { erroDaTela } from './erros.ts'
import { Janela } from './Janela'
import {
  corDoTime,
  lerElenco,
  lerPrevia,
  MENSAGEM_DA_RECUSA_MAX,
  MOTIVOS_DA_RECUSA,
  type Jogador,
  type MotivoDaRecusa,
  type PreviaDoSorteio,
} from './organizar.ts'
import { Chips } from './PartesDoForm'
import { useAcao } from './useAcao.ts'

type DoTime = { campId: string; timeId: string; nome: string; aoFechar: () => void }

export function JanelaElenco({ campId, timeId, nome, aoFechar }: DoTime) {
  const [elenco, setElenco] = useState<Jogador[] | null>(null)
  const [erro, setErro] = useState<string>()
  useEffect(() => {
    const controle = new AbortController()
    buscarElenco(campId, timeId, controle.signal)
      .then((corpo) => setElenco(lerElenco(corpo)))
      .catch((e: unknown) => {
        if (!controle.signal.aborted) setErro(erroDaTela(e))
      })
    return () => controle.abort()
  }, [campId, timeId])
  return (
    <Janela titulo={`Elenco do ${nome}`} aoFechar={aoFechar}>
      {erro && <p className="erro" role="alert">{erro}</p>}
      {!elenco && !erro && <p className="mt" role="status">Carregando o elenco…</p>}
      {elenco && elenco.length === 0 && <p className="mt">Ninguém confirmou no elenco ainda.</p>}
      {elenco && elenco.length > 0 && (
        <ul className="og-elenco">
          {elenco.map((j, i) => (
            <li key={j.arroba ?? i}>
              <b>{j.nome}</b>
              <span className="aj">{[j.arroba ? `@${j.arroba}` : null, j.posicoes.join(', ').toLowerCase() || null].filter(Boolean).join(' · ')}</span>
            </li>
          ))}
        </ul>
      )}
      <div className="mb">
        <button type="button" className="bt" onClick={aoFechar}>Fechar</button>
      </div>
    </Janela>
  )
}

export function JanelaRecusar({ campId, timeId, nome, aoFechar, aoFeito }: DoTime & { aoFeito: () => void }) {
  const id = useId()
  const [motivo, setMotivo] = useState<MotivoDaRecusa>('CHEIO')
  const [mensagem, setMensagem] = useState('')
  const [deNovo, setDeNovo] = useState(true)
  const { ocupado, erro, rodar } = useAcao(aoFeito)
  const recusar = () => void rodar(() => recusarTime(campId, timeId, motivo, mensagem.trim(), deNovo))
  return (
    <Janela titulo={`Recusar o ${nome}?`} aoFechar={aoFechar} ocupado={ocupado}>
      <p className="mt">O responsável recebe uma novidade com o motivo.</p>
      <Chips rotulo="MOTIVO" opcoes={MOTIVOS_DA_RECUSA} valor={motivo} aoMudar={setMotivo} />
      <div className="cmp">
        <label className="rot" htmlFor={`${id}-msg`}>MENSAGEM PARA O TIME</label>
        <textarea id={`${id}-msg`} rows={3} value={mensagem} maxLength={MENSAGEM_DA_RECUSA_MAX} onChange={(e) => setMensagem(e.target.value)} />
        <span className="aj">{mensagem.length}/{MENSAGEM_DA_RECUSA_MAX}</span>
      </div>
      <label className="og-chk">
        <input type="checkbox" checked={deNovo} onChange={(e) => setDeNovo(e.target.checked)} />
        O time pode se inscrever de novo
      </label>
      {erro && <p className="erro" role="alert">{erro}</p>}
      <div className="mb">
        <button type="button" className="bt" disabled={ocupado} onClick={aoFechar}>Voltar</button>
        <button type="button" className="bt pri vm" disabled={ocupado} onClick={recusar}>{ocupado ? 'Recusando…' : 'Recusar time'}</button>
      </div>
    </Janela>
  )
}

export function JanelaTirar({ campId, timeId, nome, aoFechar, aoFeito }: DoTime & { aoFeito: () => void }) {
  const { ocupado, erro, rodar } = useAcao(aoFeito)
  return (
    <Janela titulo={`Tirar o ${nome}?`} aoFechar={aoFechar} ocupado={ocupado}>
      <p className="mt">O time sai do campeonato. Não dá para desfazer.</p>
      {erro && <p className="erro" role="alert">{erro}</p>}
      <div className="mb">
        <button type="button" className="bt" disabled={ocupado} onClick={aoFechar}>Voltar</button>
        <button type="button" className="bt pri vm" disabled={ocupado} onClick={() => void rodar(() => tirarTime(campId, timeId))}>
          {ocupado ? 'Tirando…' : 'Tirar time'}
        </button>
      </div>
    </Janela>
  )
}

/** A prévia do sorteio: a pessoa vê os grupos, pode sortear de novo, e confirma a mesma semente que viu. */
export function JanelaSorteio({ campId, aoFechar, aoFeito }: { campId: string; aoFechar: () => void; aoFeito: () => void }) {
  const [previa, setPrevia] = useState<PreviaDoSorteio | null>(null)
  const [vez, setVez] = useState(0)
  const [carregando, setCarregando] = useState(true)
  const { ocupado, erro, setErro, rodar } = useAcao(aoFeito)
  useEffect(() => {
    let vivo = true
    previaDoSorteio(campId)
      .then((corpo) => {
        if (!vivo) return
        setPrevia(lerPrevia(corpo))
        setErro(undefined)
      })
      .catch((e: unknown) => {
        if (vivo) setErro(erroDaTela(e))
      })
      .finally(() => {
        if (vivo) setCarregando(false)
      })
    return () => {
      vivo = false
    }
  }, [campId, vez, setErro])
  return (
    <Janela titulo="Sorteio dos grupos" aoFechar={aoFechar} ocupado={ocupado}>
      <p className="mt">Confira os grupos. Depois de confirmar, os jogos são gerados e o formato trava.</p>
      {carregando && <p className="mt" role="status">Sorteando…</p>}
      {previa && !carregando && (
        <div className="og-grupos">
          {previa.grupos.map((g) => (
            <div key={g.nome} className="og-grupo">
              <b>{g.nome ? `Grupo ${g.nome}` : 'Tabela'}</b>
              <ul>
                {g.times.map((t) => (
                  <li key={t.id}><i className="cp-dot" style={{ background: corDoTime(t.cor) }} aria-hidden="true" />{t.nome}</li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      )}
      {erro && <p className="erro" role="alert">{erro}</p>}
      <div className="mb">
        <button type="button" className="bt" disabled={ocupado || carregando} onClick={() => { setCarregando(true); setVez((v) => v + 1) }}>Sortear de novo</button>
        <button type="button" className="bt pri" disabled={ocupado || carregando || !previa} onClick={() => previa && void rodar(() => confirmarSorteio(campId, previa.semente))}>
          {ocupado ? 'Confirmando…' : 'Confirmar sorteio'}
        </button>
      </div>
    </Janela>
  )
}
