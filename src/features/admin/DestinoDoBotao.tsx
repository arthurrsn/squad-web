import { useEffect, useState } from 'react'
import { buscarPartidas, buscarTudo } from './api.ts'
import { lerAchados } from './busca.ts'
import { erroDaTela } from './erros.ts'
import { Icone } from './Icone'
import {
  ESPORTES,
  filtrarPartidas,
  lerPartidas,
  TELAS,
  type Escolha,
  type TipoDeDestino,
} from './posts.ts'
import type { Form } from './corpoDoPost.ts'
import { useBusca } from './useBusca.ts'

type Props = { f: Form; muda: (p: Partial<Form>) => void; erro?: string }

const TIPOS: { tipo: TipoDeDestino; rotulo: string }[] = [
  { tipo: 'PARTIDA', rotulo: 'Uma partida' },
  { tipo: 'CAMPEONATO', rotulo: 'Um campeonato' },
  { tipo: 'TELA', rotulo: 'Uma tela do app' },
]

const AJUDA =
  'Busca pelo nome. Para partida, a busca é de partidas; para tela, escolhe na lista: Explorar, Criar partida, Ranking, Ajuda ou Perfil.'

/** Rascunho não sai no app: não serve de destino. */
function lerCampeonatos(corpo: unknown): Escolha[] {
  return lerAchados(corpo)
    .campeonatos.filter((c) => c.situacao !== 'RASCUNHO')
    .map((c) => {
      const esporte = ESPORTES.find((e) => e.esporte === c.esporte)?.rotulo ?? null
      return { id: c.id, nome: c.nome, detalhe: [esporte, c.local].filter(Boolean).join(' · ') }
    })
}

/** Para onde o botão do post leva: uma partida ou um campeonato achados pela busca, ou uma tela do app. */
export function DestinoDoBotao({ f, muda, erro }: Props) {
  return (
    <>
      <fieldset className="cmp">
        <legend className="rot">LEVA PARA</legend>
        <div className="chs">
          {TIPOS.map((t) => (
            <label key={t.tipo} className={f.destinoTipo === t.tipo ? 'on' : undefined}>
              <input
                type="radio"
                name="destino-tipo"
                checked={f.destinoTipo === t.tipo}
                onChange={() => muda({ destinoTipo: t.tipo, destinoId: null, destinoNome: null, tela: null })}
              />
              {t.rotulo}
            </label>
          ))}
        </div>
      </fieldset>
      {f.destinoTipo === 'TELA' ? (
        <fieldset className="cmp">
          <legend className="rot">TELA</legend>
          <div className="chs">
            {TELAS.map((t) => (
              <label key={t.tela} className={f.tela === t.tela ? 'on' : undefined}>
                <input type="radio" name="destino-tela" checked={f.tela === t.tela} onChange={() => muda({ tela: t.tela })} />
                {t.rotulo}
              </label>
            ))}
          </div>
          <p className="aj">{AJUDA}</p>
          {erro && <p className="erro">{erro}</p>}
        </fieldset>
      ) : (
        <div className="cmp">
          <span className="rot">{f.destinoTipo === 'PARTIDA' ? 'PARTIDA' : 'CAMPEONATO'}</span>
          {f.destinoId ? (
            <div className="esc">
              <span className="esc-i" aria-hidden="true">{(f.destinoNome ?? '?').charAt(0).toUpperCase()}</span>
              <b>{f.destinoNome ?? (f.destinoTipo === 'PARTIDA' ? 'Partida já escolhida' : 'Campeonato já escolhido')}</b>
              <button type="button" className="link" onClick={() => muda({ destinoId: null, destinoNome: null })}>Trocar</button>
            </div>
          ) : f.destinoTipo === 'PARTIDA' ? (
            <BuscaDePartida aoEscolher={(e) => muda({ destinoId: e.id, destinoNome: e.nome })} />
          ) : (
            <BuscaDeCampeonato aoEscolher={(e) => muda({ destinoId: e.id, destinoNome: e.nome })} />
          )}
          <p className="aj">{AJUDA}</p>
          {erro && <p className="erro">{erro}</p>}
        </div>
      )}
    </>
  )
}

function BuscaDeCampeonato({ aoEscolher }: { aoEscolher: (e: Escolha) => void }) {
  const [termo, setTermo] = useState('')
  const { resultado, erro, carregando } = useBusca(termo, buscarTudo, lerCampeonatos)
  return (
    <Escolher
      rotulo="Buscar campeonato"
      termo={termo}
      setTermo={setTermo}
      dica="Digite 2 letras do nome do campeonato."
      resultado={resultado}
      erro={erro}
      carregando={carregando}
      aoEscolher={aoEscolher}
    />
  )
}

// Não há busca de partidas por nome no backend: as partidas abertas vêm uma vez e a busca é no navegador.
function BuscaDePartida({ aoEscolher }: { aoEscolher: (e: Escolha) => void }) {
  const [termo, setTermo] = useState('')
  const [partidas, setPartidas] = useState<Escolha[]>()
  const [erro, setErro] = useState<string>()
  const [versao, setVersao] = useState(0)

  useEffect(() => {
    const controle = new AbortController()
    buscarPartidas(controle.signal)
      .then((corpo) => setPartidas(lerPartidas(corpo)))
      .catch((e: unknown) => {
        if (!controle.signal.aborted) setErro(erroDaTela(e))
      })
    return () => controle.abort()
  }, [versao])

  if (erro) {
    return (
      <div className="esc-erro" role="alert">
        <p className="erro">{erro}</p>
        <button type="button" className="bt sm" onClick={() => { setErro(undefined); setVersao((v) => v + 1) }}>Tentar de novo</button>
      </div>
    )
  }
  return (
    <Escolher
      rotulo="Buscar partida"
      termo={termo}
      setTermo={setTermo}
      dica={partidas?.length === 0 ? 'Nenhuma partida aberta agora.' : 'Nome, local ou esporte da partida.'}
      resultado={partidas && termo.trim() ? filtrarPartidas(partidas, termo) : undefined}
      carregando={!partidas}
      aoEscolher={aoEscolher}
    />
  )
}

type EscolherProps = {
  rotulo: string
  termo: string
  setTermo: (t: string) => void
  dica: string
  resultado?: Escolha[]
  erro?: string
  carregando: boolean
  aoEscolher: (e: Escolha) => void
}

function Escolher({ rotulo, termo, setTermo, dica, resultado, erro, carregando, aoEscolher }: EscolherProps) {
  return (
    <div className="busca-wrap esc-busca">
      <label className="busca">
        <span className="so-leitor">{rotulo}</span>
        <input type="search" value={termo} placeholder={dica} onChange={(e) => setTermo(e.target.value)} />
        <Icone nome="busca" />
      </label>
      {termo.trim().length > 0 && (
        <div className="res" role="region" aria-label="Achados" aria-live="polite">
          {carregando && <p className="res-msg">Buscando…</p>}
          {erro && <p className="res-msg erro">{erro}</p>}
          {resultado?.length === 0 && <p className="res-msg">Nada com “{termo.trim()}”.</p>}
          {resultado?.map((e) => (
            <button key={e.id} type="button" className="ri" onClick={() => aoEscolher(e)}>
              <span className="esc-i" aria-hidden="true">{e.nome.charAt(0).toUpperCase()}</span>
              <span className="ri-tx">
                <b>{e.nome}</b>
                {e.detalhe && <span>{e.detalhe}</span>}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
