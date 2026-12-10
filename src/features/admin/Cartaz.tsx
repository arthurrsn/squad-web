import { useRef, type PointerEvent } from 'react'
import { ajusteValido, type Ajuste, type Arte, type Camada } from './arteDoCartaz.ts'
import { fundoDoCartaz, lugar, lugarDaTextura, textura } from './camadasDoCartaz.ts'
import { nomeDoEsporte } from './campeonatos.ts'
import type { Dados } from './fichaDoCampeonato.ts'
import { diaEMes } from './tempo.ts'
import { textoSobre } from './posts.ts'

type DadosDoCartaz = Pick<Dados, 'nome' | 'edicao' | 'subtitulo' | 'esporte' | 'maxTimes' | 'localNome' | 'comecaEm'>
/**
 * Com {@code naPagina}, o cartaz não pinta fundo nem textura: a tela do app pinta os dois na página inteira (o fundo
 * do campeonato é da página, não só do topo). Com {@code mexer}, arrastar o cartaz move a camada escolhida (e as setas, com o cartaz focado). */
type Mexer = { camada: Camada; aoAjustar: (camada: Camada, ajuste: Ajuste) => void }
type Props = { arte: Arte; dados: DadosDoCartaz; arteUrl: string | null; fotoUrl: string | null; texturaUrl: string | null; mexer?: Mexer; naPagina?: boolean }

const NOME_DA_CAMADA: Record<Camada, string> = { arte: 'a arte', textura: 'a textura', grafite: 'o grafite' }

/** A prévia do cartaz do app enquanto a equipe mexe na aba Arte e cores (o desenho de campeonato-app). */
export function Cartaz({ arte, dados, arteUrl, fotoUrl, texturaUrl, mexer, naPagina }: Props) {
  const inicio = useRef<{ x: number; y: number; ajuste: Ajuste; largura: number; altura: number } | null>(null)
  const camada = naPagina ? null : textura(arte, texturaUrl)
  const nome = dados.nome || 'Campeonato'
  const fita = arte.fita.trim()
  return (
    <div className="ctz" style={naPagina ? undefined : fundoDoCartaz(arte, fotoUrl)}>
      {camada && <div className="ctz-tx" style={{ ...camada, ...lugarDaTextura(arte.ajustes.textura) }} aria-hidden="true" />}
      {arte.textura.tipo === 'GRAFITE' && (
        <div className="ctz-graf" style={lugar(arte.ajustes.grafite)} aria-hidden="true">{Array.from({ length: 5 }, () => nome).join(' ')}</div>
      )}
      {arteUrl && arte.artePosicao !== 'NENHUMA' && (
        <img className={arte.artePosicao === 'GIGANTE' ? 'ctz-arte gig' : 'ctz-arte'} style={lugar(arte.ajustes.arte)} src={arteUrl} alt="" />
      )}
      <div className="ctz-c">
        {fita && <span className="ctz-fita" style={{ background: arte.corFita, color: textoSobre(arte.corFita) }}>{fita}</span>}
        <span className="ctz-selo">{arte.selo}</span>
        <small style={{ color: arte.corDestaque }}>CAMPEONATO{dados.edicao ? ` · ${dados.edicao.toUpperCase()}` : ''}</small>
        <b className="ctz-nome">{nome}</b>
        {dados.subtitulo && <span className="ctz-sub">{dados.subtitulo}</span>}
        <span className="ctz-chips">
          <i style={{ background: arte.corDestaque, color: textoSobre(arte.corDestaque) }}>INSCRIÇÕES ABERTAS</i>
          <i>{nomeDoEsporte(dados.esporte).toUpperCase()}</i>
          {dados.maxTimes > 0 && <i>{dados.maxTimes} TIMES</i>}
        </span>
        <span className="ctz-onde">{dados.comecaEm ? `${diaEMes(dados.comecaEm)} · ` : ''}{dados.localNome ?? 'Local do campeonato'}</span>
      </div>
      {mexer && (
        <div
          className="ctz-mexer"
          role="application"
          tabIndex={0}
          aria-label={`Arraste para mover ${NOME_DA_CAMADA[mexer.camada]}. Setas movem de 1 em 1%.`}
          onPointerDown={(e: PointerEvent<HTMLDivElement>) => {
            const caixa = e.currentTarget.getBoundingClientRect()
            inicio.current = { x: e.clientX, y: e.clientY, ajuste: arte.ajustes[mexer.camada], largura: caixa.width, altura: caixa.height }
            try {
              e.currentTarget.setPointerCapture(e.pointerId)
            } catch {
              // Sem captura o arrasto segue funcionando enquanto o ponteiro estiver em cima do cartaz.
            }
          }}
          onPointerMove={(e) => {
            const i = inicio.current
            if (!i) return
            const dx = ((e.clientX - i.x) / i.largura) * 100
            // A textura anda em % da largura nos dois eixos (ver lugarDaTextura).
            const dy = ((e.clientY - i.y) / (mexer.camada === 'textura' ? i.largura : i.altura)) * 100
            mexer.aoAjustar(mexer.camada, ajusteValido({ ...i.ajuste, dx: i.ajuste.dx + dx, dy: i.ajuste.dy + dy }, i.ajuste))
          }}
          onPointerUp={() => (inicio.current = null)}
          onPointerCancel={() => (inicio.current = null)}
          onKeyDown={(e) => {
            const passo: Record<string, [number, number]> = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }
            const p = passo[e.key]
            if (!p) return
            e.preventDefault()
            const a = arte.ajustes[mexer.camada]
            mexer.aoAjustar(mexer.camada, ajusteValido({ ...a, dx: a.dx + p[0], dy: a.dy + p[1] }, a))
          }}
        />
      )}
    </div>
  )
}
