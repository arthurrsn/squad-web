import { useState, type CSSProperties } from 'react'
import { previaDoFormato, type RodadaDaPrevia } from './previaDoFormato.ts'

/** Como fica o campeonato com times de mentira, para quem organiza enxergar os grupos e a chave antes do sorteio. */
export function ComoFicaOFormato({ formato, times, tamanho, passam }: { formato: string; times: number | null; tamanho: number | null; passam: number | null }) {
  const p = previaDoFormato(formato, times, tamanho, passam)
  if (!p) return null
  return (
    <section className="cp-prev" aria-label="Como fica o campeonato">
      <p className="rot">COMO FICA <em>COM TIMES DE EXEMPLO</em></p>
      {p.tipo === 'pontos' && (
        <div className="cp-prev-pontos">
          <Roda times={p.times} tamanho={p.times.length > 12 ? 300 : 240} />
          <div>
            <p className="cp-prev-num"><strong>{p.rodadas}</strong> rodadas <strong>{p.jogos}</strong> jogos</p>
            <p className="aj">Cada linha é um jogo: todos enfrentam todos uma vez. Quem somar mais pontos é campeão. Passe o mouse num time para acender os jogos desse time.</p>
          </div>
        </div>
      )}
      {p.tipo === 'grupos' && (
        <>
          <div className="cp-prev-grupos">
            {p.grupos.map((g, gi) => (
              <div key={g.letra} className="cp-prev-grupo" style={cor(gi)}>
                <div className="cp-prev-grupo-topo">
                  <strong>Grupo {g.letra}</strong>
                  <span>{(g.times.length * (g.times.length - 1)) / 2} jogos</span>
                </div>
                <ol>{g.times.map((t, i) => <li key={t} className={i < p.passam ? 'passa' : undefined}><b>{i + 1}º</b>{t}</li>)}</ol>
              </div>
            ))}
          </div>
          <p className="aj">Dentro do grupo todos jogam contra todos. Os {p.passam === 1 ? 'primeiros' : 'dois primeiros'} de cada grupo, em destaque, vão para a chave na cor do grupo.</p>
          <Chave rodadas={p.chave} />
        </>
      )}
      {p.tipo === 'mata' && (
        <>
          <Chave rodadas={p.chave} />
          {p.chave[0].jogos.some((j) => j.b === 'folga') && <p className="aj">Com times que não fecham a chave, os primeiros do sorteio folgam e já entram na rodada seguinte.</p>}
        </>
      )}
    </section>
  )
}

const cor = (i: number) => ({ '--c': `var(--grupo-${(i % 8) + 1})` }) as CSSProperties

/** A cor de quem está na vaga: a do grupo ("1º B") ou a do time ("Time 3"); vencedor e folga ficam neutros. */
function corDaVaga(vaga: string): CSSProperties | undefined {
  const grupo = /º ([A-H])$/.exec(vaga)
  if (grupo) return cor(grupo[1].charCodeAt(0) - 65)
  const time = /^Time (\d+)$/.exec(vaga)
  return time ? cor(Number(time[1]) - 1) : undefined
}

const COL = 168
const VAO = 48
const VAGA = 60
const ALTURA = 50

/** A chave desenhada: cada rodada numa coluna e as linhas levando o vencedor até o jogo seguinte e ao campeão. */
function Chave({ rodadas }: { rodadas: RodadaDaPrevia[] }) {
  const primeira = rodadas[0].jogos.length
  const altura = primeira * VAGA
  const largura = (rodadas.length + 1) * (COL + VAO)
  const centro = (r: number, j: number) => (j + 0.5) * 2 ** r * VAGA
  const linhas: { d: string; final: boolean }[] = []
  rodadas.forEach((rodada, r) =>
    rodada.jogos.forEach((_, j) => {
      const x = r * (COL + VAO) + COL
      const y = centro(r, j) + 14
      const ultima = r === rodadas.length - 1
      const y2 = ultima ? y : centro(r + 1, Math.floor(j / 2)) + 14
      linhas.push({ d: `M${x} ${y} H${x + VAO / 2} V${y2} H${x + VAO}`, final: ultima })
    }),
  )
  return (
    <div className="cp-chave" role="list" aria-label="Chave do mata-mata">
      <div className="cp-chave-tela" style={{ width: largura, height: altura + 28 }}>
        <svg width={largura} height={altura + 28} aria-hidden="true">
          {linhas.map((l, i) => <path key={i} d={l.d} className={l.final ? 'final' : undefined} />)}
        </svg>
        {rodadas.map((rodada, r) => (
          <div key={rodada.nome} role="listitem" aria-label={rodada.nome}>
            <strong className={r === rodadas.length - 1 ? 'cp-chave-nome final' : 'cp-chave-nome'} style={{ left: r * (COL + VAO) }}>{rodada.nome}</strong>
            {rodada.jogos.map((j, i) => (
              <div
                key={i}
                className={`cp-jogo${j.b === 'folga' ? ' folga' : ''}${r === rodadas.length - 1 ? ' final' : ''}`}
                style={{ left: r * (COL + VAO), top: centro(r, i) + 14 - ALTURA / 2, width: COL, height: ALTURA }}
              >
                {[j.a, j.b].map((v, k) => <span key={k} style={corDaVaga(v)}>{v === 'folga' ? 'folga' : v}</span>)}
                {j.n > 0 && <em>J{j.n}</em>}
              </div>
            ))}
          </div>
        ))}
        <div className="cp-campeao" style={{ left: rodadas.length * (COL + VAO), top: centro(rodadas.length - 1, 0) + 14 - 22 }}>
          <span aria-hidden="true">★</span> Campeão
        </div>
      </div>
    </div>
  )
}

/** Todos contra todos: os times em roda e uma linha para cada jogo. */
function Roda({ times, tamanho }: { times: string[]; tamanho: number }) {
  const [foco, setFoco] = useState<number | null>(null)
  const n = times.length
  const raio = tamanho / 2 - 34
  const ponto = (i: number) => {
    const a = (i / n) * 2 * Math.PI - Math.PI / 2
    return [tamanho / 2 + raio * Math.cos(a), tamanho / 2 + raio * Math.sin(a)]
  }
  const linhas = []
  for (let a = 0; a < n; a++) {
    for (let b = a + 1; b < n; b++) {
      const [x1, y1] = ponto(a)
      const [x2, y2] = ponto(b)
      const aceso = foco === a || foco === b
      linhas.push(<line key={`${a}-${b}`} x1={x1} y1={y1} x2={x2} y2={y2} className={aceso ? 'aceso' : foco === null ? undefined : 'apagado'} style={aceso ? cor(foco) : undefined} />)
    }
  }
  return (
    <svg className="cp-roda" width={tamanho} height={tamanho} role="img" aria-label={`${n} times, todos contra todos`} onMouseLeave={() => setFoco(null)}>
      {linhas}
      {times.map((t, i) => {
        const [x, y] = ponto(i)
        return (
          <g key={t} style={cor(i)} onMouseEnter={() => setFoco(i)}>
            <circle cx={x} cy={y} r={n > 12 ? 11 : 14} />
            <text x={x} y={y}>{i + 1}</text>
          </g>
        )
      })}
    </svg>
  )
}
