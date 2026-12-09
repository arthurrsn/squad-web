import { useState } from 'react'
import { Link } from '../../core/Link'
import icone from '../../assets/icone-squad.png'
import marca from '../../assets/marca-squad.png'
import { primeiroNome, rotuloDoNivel, type Eu } from './eu.ts'
import { Icone } from './Icone'
import { DEPOIS, ITENS_DO_MENU } from './menu.ts'

type Props = {
  ativo: string | null
  chamados: string | null
  denuncias: string | null
  eu: Eu
  saindo: boolean
  aoSair: () => void
}

export function Lateral({ ativo, chamados, denuncias, eu, saindo, aoSair }: Props) {
  const [aberto, setAberto] = useState(false)
  const contas = { chamados, denuncias }
  const nome = primeiroNome(eu.nome)

  return (
    <aside className={aberto ? 'lat aberto' : 'lat'}>
      <div className="marca">
        <img className="so-marca" src={marca} alt="Squad" height={22} />
        <span className="selo">PAINEL</span>
        <img className="so-s" src={icone} alt="Squad" width={36} height={36} />
        <button
          type="button"
          className="menu"
          aria-expanded={aberto}
          aria-controls="menu-do-painel"
          aria-label={aberto ? 'Fechar o menu' : 'Abrir o menu'}
          onClick={() => setAberto(!aberto)}
        >
          <Icone nome={aberto ? 'x' : 'menu'} />
        </button>
      </div>
      <nav id="menu-do-painel" aria-label="Painel" onClick={() => setAberto(false)}>
        {ITENS_DO_MENU.map((i) => {
          const conta = i.contador ? contas[i.contador] : null
          return (
            <Link
              key={i.chave}
              para={i.para}
              classe={i.chave === ativo ? 'it on' : 'it'}
              atual={i.chave === ativo}
              rotulo={conta ? `${i.rotulo}, ${conta} esperando` : i.rotulo}
            >
              <Icone nome={i.icone} />
              <span className="tx">{i.rotulo}</span>
              {conta && <b className={i.contador === 'chamados' ? 'am' : undefined}>{conta}</b>}
            </Link>
          )
        })}
        <div className="sep">DEPOIS</div>
        {DEPOIS.map((d) => (
          <div key={d.rotulo} className="it dep" aria-disabled="true">
            <Icone nome={d.icone} />
            <span className="tx">{d.rotulo}</span>
            <em>SEM DATA</em>
          </div>
        ))}
      </nav>
      <div className="eu">
        <span className="ini" aria-hidden="true">{(nome ?? 'S').charAt(0).toUpperCase()}</span>
        <div>
          <b>{nome ?? 'Você'}</b>
          <small>{rotuloDoNivel(eu.nivel)}</small>
        </div>
        <button type="button" className="sair" onClick={aoSair} disabled={saindo}>{saindo ? 'Saindo…' : 'Sair'}</button>
      </div>
    </aside>
  )
}
