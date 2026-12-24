import { useEffect, useId, useRef, useState } from 'react'
import icone from '../../assets/icone-squad.png'
import { buscarLugares, buscarQuadras, enderecoDoPonto, resolverLugar } from './api.ts'
import { erroDaTela } from './erros.ts'
import { cidadeDoEndereco } from './diasDoCampeonato.ts'
import { Icone } from './Icone'
import { fraseDoExplorar, linkDoLugar, ladrilhos, paraPixel, ZOOM_DO_MAPA, ZOOM_MAX, ZOOM_MIN, lerEnderecoDoPonto, lerLugarResolvido, temNomeProprio, lerLugares, lerQuadras, moverPino, type LugarAchado, type QuadraAchada } from './local.ts'

export type Local = { localNome: string; endereco: string; latitude: number | null; longitude: number | null; quadraId: string | null }

type Props = {
  valor: Local
  esporte: string
  raioKm: number
  erro?: string
  aoMudar: (l: Partial<Local>) => void
  rotulo?: string
  /** Jogo a jogo: só a cidade; o lugar certo é marcado em cada jogo. */
  soCidade?: boolean
}

const ESPERA_MS = 300

/** Onde: busca de quadra da Squad ou endereço, mapa com o pino que se arrasta e quem vê no Explorar. */
export function LocalDoCampeonato({ valor, esporte, raioKm, erro, aoMudar, rotulo = 'LOCAL', soCidade = false }: Props) {
  const id = useId()
  const [digitado, setDigitado] = useState<string | null>(null)
  const [quadras, setQuadras] = useState<QuadraAchada[]>([])
  const [lugares, setLugares] = useState<LugarAchado[]>([])
  const [erroDaBusca, setErroDaBusca] = useState<string>()
  const [buscandoPonto, setBuscandoPonto] = useState(false)
  const [erroDoPonto, setErroDoPonto] = useState<string>()
  const sessao = useRef(crypto.randomUUID())
  const escolhido = [valor.localNome, valor.endereco].filter(Boolean).join(' · ')
  const pedidoDoEndereco = useRef<{ timer?: number; sinal?: AbortController }>({})

  function esquecerEndereco() {
    clearTimeout(pedidoDoEndereco.current.timer)
    pedidoDoEndereco.current.sinal?.abort()
  }
  useEffect(() => esquecerEndereco, [])

  /**
   * O pino foi solto noutro ponto: guarda o ponto na hora e, quando o local é só um endereço, com uma pausa (as setas
   * movem o pino aos poucos) troca o endereço pelo da rua e número onde o ponto caiu.
   */
  function pinoMudou(c: Ponto) {
    aoMudar(c)
    esquecerEndereco()
    // Lugar com nome (FTM Beach Sports) fica com o endereço escolhido: a busca reversa do OpenStreetMap troca de rua com
    // um empurrão no pino e deixaria o endereço do lugar errado. Só o endereço sem nome acompanha o pino.
    if (temNomeProprio(valor)) return
    pedidoDoEndereco.current.timer = window.setTimeout(async () => {
      const sinal = new AbortController()
      pedidoDoEndereco.current.sinal = sinal
      try {
        const endereco = lerEnderecoDoPonto(await enderecoDoPonto(c.latitude, c.longitude, sinal.signal))
        // Sem nome próprio, o nome do local é a rua e o número: acompanha o endereço novo.
        if (endereco && !sinal.signal.aborted) aoMudar({ endereco, localNome: endereco.split(' - ')[0] })
      } catch {
        // Sem endereço novo, fica o anterior: o ponto (o que vale para o mapa e o Explorar) já foi guardado.
      }
    }, 600)
  }
  const termo = digitado?.trim() ?? ''

  useEffect(() => {
    if (termo.length < 2) return
    const controle = new AbortController()
    const espera = setTimeout(() => {
      Promise.all([
        soCidade ? Promise.resolve([]) : buscarQuadras(termo, controle.signal).then(lerQuadras),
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
  }, [termo, soCidade])

  function escolherQuadra(q: QuadraAchada) {
    aoMudar({ localNome: q.nome, endereco: q.endereco, latitude: q.latitude, longitude: q.longitude, quadraId: q.quadraId })
    setDigitado(null)
  }

  async function escolherLugar(l: LugarAchado) {
    // A sugestão não traz o ponto (contrato da BuscaDeLugares): o ponto sai do resolver, e o pino cai no lugar sozinho.
    const sessaoDaBusca = sessao.current
    sessao.current = crypto.randomUUID()
    esquecerEndereco()
    setDigitado(null)
    setErroDoPonto(undefined)
    setBuscandoPonto(true)
    const base = { localNome: l.titulo, endereco: [l.titulo, l.descricao].filter(Boolean).join(', '), quadraId: null }
    try {
      const lugar = lerLugarResolvido(await resolverLugar(l.id, sessaoDaBusca))
      if (!lugar) throw new Error('sem ponto')
      aoMudar({ ...base, ...(soCidade && { localNome: cidadeDoEndereco(lugar.endereco) }), endereco: lugar.endereco, latitude: lugar.latitude, longitude: lugar.longitude })
    } catch {
      aoMudar({ ...base, latitude: null, longitude: null })
      setErroDoPonto('Não deu para achar esse endereço no mapa. Tente de novo ou escolha outro da lista.')
    } finally {
      setBuscandoPonto(false)
    }
  }

  const aberta = digitado !== null && termo.length >= 2
  return (
    <div className="cmp">
      <label className="rot" htmlFor={`${id}-b`}>{rotulo}</label>
      <div className="busca-wrap cp-local">
        <div className={erro ? 'busca inv' : 'busca'}>
          <Icone nome="busca" />
          <input
            id={`${id}-b`}
            type="search"
            value={digitado ?? escolhido}
            maxLength={100}
            placeholder={soCidade ? 'Buscar a cidade' : 'Quadra da Squad ou endereço'}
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
              <button key={l.id} type="button" role="option" aria-selected={false} className="ri" onMouseDown={(e) => e.preventDefault()} onClick={() => void escolherLugar(l)}>
                <span className="ri-tx"><b>{l.titulo}</b><span>{l.descricao}</span></span>
              </button>
            ))}
          </div>
        )}
      </div>
      <Mapa valor={valor} zoomInicial={soCidade ? ZOOM_MIN : ZOOM_DO_MAPA} travado={soCidade || valor.quadraId !== null} frase={fraseDoExplorar(esporte, raioKm)} buscando={buscandoPonto} aoMover={pinoMudou} />
      {erroDoPonto && <p className="erro" role="alert">{erroDoPonto}</p>}
      {erro && !erroDoPonto && <p className="erro">{erro}</p>}
      {valor.latitude !== null && valor.longitude !== null && (
        <p className="aj">
          {soCidade ? 'O lugar certo você marca em cada jogo.' : valor.quadraId ? 'Quadra da Squad: o ponto vem do cadastro da quadra e não muda aqui.' : 'Confira se o pino está no lugar certo.'}{' '}
          <a href={linkDoLugar(valor.localNome, valor.endereco, valor.latitude, valor.longitude)} target="_blank" rel="noopener noreferrer">Conferir no Google Maps</a>
        </p>
      )}
    </div>
  )
}

const PASSO_DO_TECLADO = 40

type Ponto = { latitude: number; longitude: number }
type Arrasto = { oQue: 'mapa' | 'pino'; x0: number; y0: number; dx: number; dy: number }

/**
 * O mapa de verdade (ladrilhos do OpenStreetMap, sem biblioteca nem chave). Arrastar o mapa só olha em volta: o pino vai
 * junto, preso ao lugar. Arrastar o pino muda o local. Zoom nos botões, na rodinha e nas teclas + e −.
 */
function Mapa({ valor, zoomInicial, travado, frase, buscando, aoMover }: { valor: Local; zoomInicial: number; travado: boolean; frase: string; buscando: boolean; aoMover: (c: Ponto) => void }) {
  const [arrasto, setArrasto] = useState<Arrasto | null>(null)
  const [zoom, setZoom] = useState(zoomInicial)
  const [olhando, setOlhando] = useState<Ponto | null>(null)
  const [enderecoVisto, setEnderecoVisto] = useState(valor.endereco)
  const caixa = useRef<HTMLDivElement>(null)
  const pino = valor.latitude !== null && valor.longitude !== null ? { latitude: valor.latitude, longitude: valor.longitude } : null

  // Escolheu outro local: o mapa volta a olhar para o pino.
  if (valor.endereco !== enderecoVisto) {
    setEnderecoVisto(valor.endereco)
    setOlhando(null)
  }
  const centro = olhando ?? pino

  const mudarZoom = (passo: number) => setZoom((z) => Math.max(ZOOM_MIN, Math.min(ZOOM_MAX, z + passo)))
  const olhar = (dx: number, dy: number) => centro && setOlhando(moverPino(centro.latitude, centro.longitude, -dx, -dy, zoom))
  const moverOPino = (dx: number, dy: number) => pino && !travado && (dx !== 0 || dy !== 0) && aoMover(moverPino(pino.latitude, pino.longitude, dx, dy, zoom))

  // A rodinha do mouse dá zoom no mapa em vez de rolar a página (o React liga o wheel como passivo).
  const tem = pino !== null
  useEffect(() => {
    const el = caixa.current
    if (!el || !tem) return
    const rodar = (e: WheelEvent) => {
      e.preventDefault()
      mudarZoom(e.deltaY < 0 ? 1 : -1)
    }
    el.addEventListener('wheel', rodar, { passive: false })
    return () => el.removeEventListener('wheel', rodar)
  }, [tem])

  function comecar(oQue: Arrasto['oQue'], e: React.PointerEvent<HTMLElement>) {
    e.stopPropagation()
    e.currentTarget.setPointerCapture(e.pointerId)
    setArrasto({ oQue, x0: e.clientX, y0: e.clientY, dx: 0, dy: 0 })
  }
  const seguir = (e: React.PointerEvent) => arrasto && setArrasto({ ...arrasto, dx: e.clientX - arrasto.x0, dy: e.clientY - arrasto.y0 })
  function soltar() {
    if (arrasto?.oQue === 'mapa') olhar(arrasto.dx, arrasto.dy)
    if (arrasto?.oQue === 'pino') moverOPino(arrasto.dx, arrasto.dy)
    setArrasto(null)
  }

  const mapaDx = arrasto?.oQue === 'mapa' ? arrasto.dx : 0
  const mapaDy = arrasto?.oQue === 'mapa' ? arrasto.dy : 0
  // Onde o pino aparece: a distância do pino até o centro do que se está olhando, mais o arrasto em andamento.
  const p = pino && centro ? paraPixel(pino.latitude, pino.longitude, zoom) : null
  const c = centro ? paraPixel(centro.latitude, centro.longitude, zoom) : null
  const pinoX = p && c ? p.x - c.x + mapaDx + (arrasto?.oQue === 'pino' ? arrasto.dx : 0) : 0
  const pinoY = p && c ? p.y - c.y + mapaDy + (arrasto?.oQue === 'pino' ? arrasto.dy : 0) : 0
  const longe = Math.abs(pinoX) > 60 || Math.abs(pinoY) > 60

  return (
    <div
      ref={caixa}
      className={tem ? 'cp-mapa real' : 'cp-mapa'}
      role={tem ? 'application' : undefined}
      aria-label={tem ? 'Mapa. Setas olham em volta; mais e menos dão zoom.' : undefined}
      tabIndex={tem ? 0 : undefined}
      onPointerDown={(e) => tem && !(e.target as HTMLElement).closest('button') && comecar('mapa', e)}
      onPointerMove={seguir}
      onPointerUp={soltar}
      onPointerCancel={() => setArrasto(null)}
      onKeyDown={(e) => {
        if (!tem || e.target !== e.currentTarget) return
        const passos: Record<string, [number, number]> = {
          ArrowLeft: [PASSO_DO_TECLADO, 0], ArrowRight: [-PASSO_DO_TECLADO, 0], ArrowUp: [0, PASSO_DO_TECLADO], ArrowDown: [0, -PASSO_DO_TECLADO],
        }
        const passo = passos[e.key]
        if (passo) olhar(passo[0], passo[1])
        else if (e.key === '+' || e.key === '=') mudarZoom(1)
        else if (e.key === '-') mudarZoom(-1)
        else return
        e.preventDefault()
      }}
    >
      {centro && (
        <div className="cp-lads" style={{ transform: `translate(${mapaDx}px, ${mapaDy}px)` }}>
          {ladrilhos(centro.latitude, centro.longitude, zoom).map((l) => (
            <img key={l.chave} className="cp-lad" src={l.url} alt="" width={256} height={256} draggable={false} style={{ left: `calc(50% + ${l.x}px)`, top: `calc(50% + ${l.y}px)` }} />
          ))}
        </div>
      )}
      <span className="cp-mapa-dica">
        {buscando ? 'Achando o lugar no mapa…' : !tem ? 'Escolha o local para pôr o pino' : travado ? 'Arraste o mapa para olhar em volta' : 'Arraste o mapa para olhar em volta e o pino para mudar o local'}
      </span>
      {tem && (
        <div className="cp-pino-w" style={{ transform: `translate(calc(-50% + ${pinoX}px), calc(-100% + ${pinoY}px))` }}>
          {valor.localNome && <span className="cp-pino-nome">{valor.localNome}</span>}
          {/* Quadra da Squad: o ponto é o do cadastro da quadra (o servidor grava esse), então o pino não se mexe. */}
          {travado ? (
            <span className="cp-pino travado" role="img" aria-label={`Pino de ${valor.localNome || 'local do campeonato'}`}>
              <img src={icone} alt="" width={26} height={26} draggable={false} />
            </span>
          ) : (
          <button
            type="button"
            className="cp-pino"
            aria-label={`Pino de ${valor.localNome || 'local do campeonato'}. Arraste ou use as setas para mudar o local.`}
            onPointerDown={(e) => comecar('pino', e)}
            onPointerMove={seguir}
            onPointerUp={(e) => {
              e.stopPropagation()
              soltar()
            }}
            onPointerCancel={() => setArrasto(null)}
            onKeyDown={(e) => {
              const passos: Record<string, [number, number]> = { ArrowLeft: [-10, 0], ArrowRight: [10, 0], ArrowUp: [0, -10], ArrowDown: [0, 10] }
              const passo = passos[e.key]
              if (!passo) return
              e.preventDefault()
              moverOPino(passo[0], passo[1])
            }}
          >
            <img src={icone} alt="" width={26} height={26} draggable={false} />
          </button>
          )}
        </div>
      )}
      {tem && (
        <div className="cp-zoom">
          <button type="button" aria-label="Aproximar" disabled={zoom >= ZOOM_MAX} onClick={() => mudarZoom(1)}><Icone nome="mais" /></button>
          <button type="button" aria-label="Afastar" disabled={zoom <= ZOOM_MIN} onClick={() => mudarZoom(-1)}><span aria-hidden="true">−</span></button>
        </div>
      )}
      {tem && longe && !arrasto && (
        <button type="button" className="bt sm cp-voltar" onClick={() => setOlhando(null)}>Voltar ao pino</button>
      )}
      <span className="cp-mapa-frase">{frase}</span>
      {tem && <small className="cp-mapa-cred">© colaboradores do OpenStreetMap</small>}
    </div>
  )
}
