import { useState } from 'react'
import { Link } from '../../core/Link'
import { ativarQuadra, type Local, type Quadra } from './api.ts'
import { mensagemDoErro } from './erros.ts'
import { nomeDoEsporte, tempo, valorPorHora } from './formato.ts'
import { Icone } from './Icone'
import { enderecoDaAgenda } from './rotas.ts'

type Props = { locais: Local[]; aoMudar: () => void }

export function MeusLocais({ locais, aoMudar }: Props) {
  if (locais.length === 0) {
    return (
      <div className="vazio-cx">
        <p className="olho">Bem-vindo à Squad</p>
        <h1>Cadastre seu local</h1>
        <p>Depois é só pôr as quadras e os horários. Quem joga perto já consegue reservar pelo app.</p>
        <Link para="/painel/locais/novo" classe="bt pri"><Icone nome="mais" /> Cadastrar local</Link>
      </div>
    )
  }

  return (
    <>
      <div className="cabeca">
        <h1>Quadras</h1>
        <Link para="/painel/locais/novo" classe="bt"><Icone nome="mais" /> Novo local</Link>
      </div>
      {locais.map((local) => (
        <section key={local.id} className="arena" aria-label={local.nome}>
          <header>
            <div>
              <h2>{local.nome}</h2>
              <p className="apoio">{local.endereco}</p>
            </div>
            <div className="acoes">
              <Link para={enderecoDaAgenda(local.id)} classe="bt"><Icone nome="agenda" /> Agenda</Link>
              <Link para={`/painel/locais/${local.id}`} classe="bt" rotulo={`Editar ${local.nome}`}><Icone nome="editar" /> Editar</Link>
            </div>
          </header>
          <ul className="quadras">
            {local.quadras.map((quadra) => <Cartao key={quadra.id} quadra={quadra} aoMudar={aoMudar} />)}
            <li className="nova">
              <Link para={`/painel/locais/${local.id}/quadras/nova`} classe="nova-b"><Icone nome="mais" /> Nova quadra</Link>
            </li>
          </ul>
        </section>
      ))}
    </>
  )
}

function Cartao({ quadra, aoMudar }: { quadra: Quadra; aoMudar: () => void }) {
  const [confirmando, setConfirmando] = useState(false)
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string>()
  const semGrade = quadra.grade.length === 0

  async function mudar(ativa: boolean) {
    setErro(undefined)
    setEnviando(true)
    try {
      await ativarQuadra(quadra.localId, quadra.id, ativa)
      aoMudar()
    } catch (e) {
      setErro(mensagemDoErro(e))
      setEnviando(false)
    }
  }

  return (
    <li className={quadra.ativa ? 'quadra' : 'quadra parada'}>
      <div className="quadra-t">
        <h3>{quadra.nome}</h3>
        <span className={quadra.ativa && !semGrade ? 'st ok' : 'st'}>
          {!quadra.ativa ? 'Desativada' : semGrade ? 'Sem horários' : 'No app'}
        </span>
      </div>
      <p>{quadra.esportes.map(nomeDoEsporte).join(', ')}</p>
      <p className="apoio">
        Mínimo de {tempo(quadra.duracaoMinutos)} · {quadra.valorHoraCentavos ? valorPorHora(quadra.valorHoraCentavos) : 'sem valor informado'}
      </p>
      {erro && <p className="erro" role="alert">{erro}</p>}
      {confirmando ? (
        <>
          <p className="apoio">Ela some do app e não recebe reserva nova. As já marcadas continuam.</p>
          <div className="acoes">
            <button type="button" className="bt vm" onClick={() => void mudar(false)} disabled={enviando}>{enviando ? 'Desativando…' : 'Desativar'}</button>
            <button type="button" className="bt" onClick={() => setConfirmando(false)} disabled={enviando}>Voltar</button>
          </div>
        </>
      ) : (
        <div className="acoes">
          <Link para={`/painel/locais/${quadra.localId}/quadras/${quadra.id}`} classe="bt" rotulo={`Editar ${quadra.nome}`}>Editar</Link>
          {quadra.ativa ? (
            <button type="button" className="bt" onClick={() => setConfirmando(true)}>Desativar</button>
          ) : (
            <button type="button" className="bt pri" onClick={() => void mudar(true)} disabled={enviando}>{enviando ? 'Ativando…' : 'Ativar'}</button>
          )}
        </div>
      )}
    </li>
  )
}
