import type { ReactNode } from 'react'
import icone from '../../assets/icone-squad.png'
import { comForca, type Arte } from './arteDoCartaz.ts'
import { fundoDoCartaz, lugarDaTextura, textura } from './camadasDoCartaz.ts'
import { Icone } from './Icone'

// As cores dos times no app (cor_do_time.dart); o preto ganha borda para aparecer no fundo escuro.
const CORES_DOS_TIMES = ['#F97316', '#3B82F6', '#EF4444', '#FBBF24', '#111111', '#22C55E', '#A855F7', '#EC4899']

/**
 * A tela do campeonato no app em volta do cartaz, como fica de verdade (desenho campeonato-app, inscrições abertas):
 * o cartaz no topo, e embaixo as abas, os times inscritos e o botão. O fundo e a textura são da página inteira; a
 * foto de fundo fica no topo e se funde na cor de fundo. O cartaz vem com naPagina. Os times são de exemplo.
 */
export function TelaDoApp({ cartaz, maxTimes, arte, fotoUrl, texturaUrl }: { cartaz: ReactNode; maxTimes: number; arte: Arte; fotoUrl: string | null; texturaUrl: string | null }) {
  const foto = arte.fundo.tipo === 'FOTO'
  const camada = textura(arte, texturaUrl)
  const vagas = Math.min(Math.max(maxTimes, 2), 16)
  const inscritos = Math.max(1, Math.ceil(vagas * 0.6))
  return (
    <div className="app-tela" style={foto ? { background: comForca(arte.corFundo, arte.forcaDaCor) } : fundoDoCartaz(arte, null)}>
      {foto && <div className="app-foto" style={fundoDoCartaz(arte, fotoUrl)} aria-hidden="true" />}
      {camada && <div className="ctz-tx" style={{ ...camada, ...lugarDaTextura(arte.ajustes.textura) }} aria-hidden="true" />}
      <div className="app-topo">
        {cartaz}
        <span className="app-bt esq" aria-hidden="true"><Icone nome="volta" /></span>
        <span className="app-bt dir" aria-hidden="true"><Icone nome="up" /></span>
        <div className="app-org">
          <img className="app-org-av" src={icone} alt="" width={26} height={26} />
          <span>Organizado pela <b>Squad</b><br />1.240 pessoas seguem</span>
          <span className="app-seguir">Seguir</span>
        </div>
      </div>
      <div className="app-abas"><span>Times</span></div>
      <div className="app-conf">
        <span>TIMES CONFIRMADOS</span>
        <b>{inscritos} DE {vagas}</b>
      </div>
      <div className="app-barras" aria-hidden="true">
        {Array.from({ length: vagas }, (_, i) => <i key={i} className={i < inscritos ? 'on' : undefined} />)}
      </div>
      <ul className="app-times">
        {Array.from({ length: inscritos }, (_, i) => (
          <li key={i} style={{ background: CORES_DOS_TIMES[i % CORES_DOS_TIMES.length] }} className={i % CORES_DOS_TIMES.length === 4 ? 'preto' : undefined}>
            <b>Time {i + 1}</b>
            <small>DUPLA · EXEMPLO</small>
          </li>
        ))}
      </ul>
      <span className="app-inscrever">Inscrever meu time</span>
      <span className="app-reg">Ver regulamento</span>
      <nav className="app-nav" aria-hidden="true">
        <span>Início</span><span className="on">Explorar</span><span>Criar</span><span>Agenda</span><span>Perfil</span>
      </nav>
    </div>
  )
}
