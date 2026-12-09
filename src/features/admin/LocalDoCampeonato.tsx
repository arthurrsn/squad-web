import { useEffect, useId, useRef, useState } from 'react'
import { lerCoordenada, linkDoMapa } from '../../core/coordenada.ts'
import { buscarLugares, buscarQuadras } from './api.ts'
import { erroDaTela } from './erros.ts'
import { Icone } from './Icone'
import { fraseDoExplorar, lerLugares, lerQuadras, moverPino, type LugarAchado, type QuadraAchada } from './local.ts'

export type Local = { localNome: string; endereco: string; latitude: number | null; longitude: number | null; quadraId: string | null }

type Props = {
  valor: Local
  esporte: string
  raioKm: number
  erro?: string
  aoMudar: (l: Local) => void
}

const ESPERA_MS = 300

/** Onde: busca de quadra da Squad ou endereço, mapa com o pino que se arrasta e quem vê no Explorar. */
export function LocalDoCampeonato({ valor, esporte, raioKm, erro, aoMudar }: Props) {
  const id = useId()
  const [digitado, setDigitado] = useState<string | null>(null)
  const [quadras, setQuadras] = useState<QuadraAchada[]>([])
  const [lugares, setLugares] = useState<LugarAchado[]>([])
  const [erroDaBusca, setErroDaBusca] = useState<string>()
  const [coordenada, setCoordenada] = useState('')
  const [erroDaCoordenada, setErroDaCoordenada] = useState<string>()
  const sessao = useRef(crypto.randomUUID())
  const escolhido = [valor.localNome, valor.endereco].filter(Boolean).join(' · ')
  const termo = digitado?.trim() ?? ''

  useEffect(() => {
    if (termo.length < 2) return
    const controle = new AbortController()
    const espera = setTimeout(() => {
      Promise.all([
        buscarQuadras(termo, controle.signal).then(lerQuadras),
        termo.length >= 3 ? buscarLugares(termo, sessao.current, controle.signal).then(lerLugares).catch(() => []) : Promise.resolve([]),
      ])
        .then(([q, l]) => {
          setQuadras(q)
          setLugares(l)
          setErroDaBusca(undefined)
        })
        .catch((e: unknown) => {
          if (!controle.signal.aborted) setErroDaBusca(erroDaTela(e))
        })
    }, ESPERA_MS)
    return () => {
      clearTimeout(espera)
      controle.abort()
    }
  }, [termo])

  function escolherQuadra(q: QuadraAchada) {
    aoMudar({ localNome: q.nome, endereco: q.endereco, latitude: q.latitude, longitude: q.longitude, quadraId: q.quadraId })
    setDigitado(null)
  }

  function escolherLugar(l: LugarAchado) {
    // A sugestão não traz coordenada: o pino fica onde estava e a equipe ajusta (ou cola a do mapa).
    aoMudar({ ...valor, localNome: l.titulo, endereco: [l.titulo, l.descricao].filter(Boolean).join(', '), quadraId: null })
    sessao.current = crypto.randomUUID()
    setDigitado(null)
  }

  function usarCoordenada() {
    const lida = lerCoordenada(coordenada)
    if ('erro' in lida) {
      setErroDaCoordenada(lida.erro)
      return
    }
    setErroDaCoordenada(undefined)
    setCoordenada('')
    aoMudar({ ...valor, ...lida })
  }

  const aberta = digitado !== null && termo.length >= 2
  return (
    <div className="cmp">
      <label className="rot" htmlFor={`${id}-b`}>LOCAL</label>
      <div className="busca-wrap cp-local">
        <div className={erro ? 'busca inv' : 'busca'}>
          <Icone nome="busca" />
          <input
            id={`${id}-b`}
            type="search"
            value={digitado ?? escolhido}
            maxLength={100}
            placeholder="Quadra da Squad ou endereço"
            aria-invalid={erro ? true : undefined}
            aria-expanded={aberta}
            aria-controls={`${id}-r`}
            onChange={(e) => setDigitado(e.target.value)}
            onBlur={() => setTimeout(() => setDigitado(null), 200)}
          />
          {valor.quadraId && digitado === null && <span className="tag vd">QUADRA DA SQUAD</span>}
        </div>
        {aberta && (
          <div className="res" id={`${id}-r`} role="listbox" aria-label="Locais achados">
            {erroDaBusca && <p className="res-msg">{erroDaBusca}</p>}
            {!erroDaBusca && quadras.length + lugares.length === 0 && <p className="res-msg">Nada achado com “{termo}”.</p>}
            {quadras.length > 0 && <small>QUADRAS DA SQUAD</small>}
            {quadras.map((q) => (
              <button key={q.quadraId} type="button" role="option" aria-selected={false} className="ri" onMouseDown={(e) => e.preventDefault()} onClick={() => escolherQuadra(q)}>
                <span className="ri-tx"><b>{q.nome}</b><span>{q.endereco}</span></span>
              </button>
            ))}
            {lugares.length > 0 && <small>ENDEREÇOS</small>}
            {lugares.map((l) => (
              <button key={l.id} type="button" role="option" aria-selected={false} className="ri" onMouseDown={(e) => e.preventDefault()} onClick={() => escolherLugar(l)}>
                <span className="ri-tx"><b>{l.titulo}</b><span>{l.descricao}</span></span>
              </button>
            ))}
          </div>
        )}
      </div>
      <Mapa valor={valor} frase={fraseDoExplorar(esporte, raioKm)} aoMover={(c) => aoMudar({ ...valor, ...c })} />
      {erro && <p className="erro">{erro}</p>}
      {valor.latitude === null ? (
        <div className="cp-coord">
          <label className="rot" htmlFor={`${id}-c`}>COORDENADA DO LOCAL</label>
          <div className="cp-coord-l">
            <input id={`${id}-c`} value={coordenada} placeholder="-25.4284, -49.2733" aria-invalid={erroDaCoordenada ? true : undefined} onChange={(e) => setCoordenada(e.target.value)} />
            <button type="button" className="bt sm" onClick={usarCoordenada}>Usar</button>
          </div>
          <p className="aj">Endereço sem quadra da Squad não traz o ponto no mapa: cole a coordenada (Google Maps, botão direito no lugar).</p>
          {erroDaCoordenada && <p className="erro">{erroDaCoordenada}</p>}
        </div>
      ) : (
        <p className="aj">
          Busca por quadra da Squad ou endereço.{' '}
          <a href={linkDoMapa(valor.latitude, valor.longitude ?? 0)} target="_blank" rel="noopener noreferrer">Conferir no mapa</a>
        </p>
      )}
    </div>
  )
}

const PASSO_DO_TECLADO = 10

/** O mapa desenhado (sem serviço de mapa): o pino se arrasta e cada pixel vale alguns metros. */
function Mapa({ valor, frase, aoMover }: { valor: Local; frase: string; aoMover: (c: { latitude: number; longitude: number }) => void }) {
  const [arrasto, setArrasto] = useState<{ x0: number; y0: number; dx: number; dy: number } | null>(null)
  const [fundo, setFundo] = useState({ x: 0, y: 0 })
  const tem = valor.latitude !== null && valor.longitude !== null

  function soltar(dx: number, dy: number) {
    if (valor.latitude === null || valor.longitude === null || (dx === 0 && dy === 0)) return
    aoMover(moverPino(valor.latitude, valor.longitude, dx, dy))
    // O pino volta ao centro e o mapa anda junto, como num mapa de verdade.
    setFundo((f) => ({ x: f.x - dx, y: f.y - dy }))
  }

  const dx = arrasto?.dx ?? 0
  const dy = arrasto?.dy ?? 0
  return (
    <div className="cp-mapa" style={{ backgroundPosition: `${fundo.x}px ${fundo.y}px` }}>
      <span className="cp-mapa-dica">{tem ? 'Arraste o pino para ajustar' : 'Escolha o local para pôr o pino'}</span>
      {tem && (
        <button
          type="button"
          className="cp-pino"
          aria-label={`Pino do local, em ${valor.latitude}, ${valor.longitude}. Use as setas para ajustar.`}
          style={{ transform: `translate(calc(-50% + ${dx}px), calc(-100% + ${dy}px))` }}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId)
            setArrasto({ x0: e.clientX, y0: e.clientY, dx: 0, dy: 0 })
          }}
          onPointerMove={(e) => arrasto && setArrasto({ ...arrasto, dx: e.clientX - arrasto.x0, dy: e.clientY - arrasto.y0 })}
          onPointerUp={() => {
            if (arrasto) soltar(arrasto.dx, arrasto.dy)
            setArrasto(null)
          }}
          onPointerCancel={() => setArrasto(null)}
          onKeyDown={(e) => {
            const passos: Record<string, [number, number]> = {
              ArrowLeft: [-PASSO_DO_TECLADO, 0], ArrowRight: [PASSO_DO_TECLADO, 0], ArrowUp: [0, -PASSO_DO_TECLADO], ArrowDown: [0, PASSO_DO_TECLADO],
            }
            const p = passos[e.key]
            if (!p) return
            e.preventDefault()
            soltar(p[0], p[1])
          }}
        >
          <Icone nome="casa" />
        </button>
      )}
      <span className="cp-mapa-frase">{frase}</span>
    </div>
  )
}
