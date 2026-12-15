import { Link } from '../../core/Link'
import {
  enderecoDoAtendimento,
  etiquetaDaContaDoChamado,
  numeroDoChamado,
  rotuloDoAssunto,
  tituloDoLigado,
  type Anterior,
  type Conversa,
  type Filtro,
} from './regrasDoChamado.ts'
import { Avatar } from './Avatar'
import { Icone } from './Icone'
import { diaCurto, mesEAno } from './tempo.ts'

type Props = { conversa: Conversa; filtro: Filtro; aberta: boolean; aoFechar: () => void }

function situacaoDoAnterior(a: Anterior): string {
  if (a.situacao === 'RESOLVIDO' || a.situacao === 'ENCERRADO') {
    const quando = a.resolvidoEm ? ` em ${diaCurto(a.resolvidoEm).toLowerCase()}` : ''
    const por = a.resolvidoPor ? ` por ${a.resolvidoPor.split(' ')[0]}` : ''
    return `${a.situacao === 'ENCERRADO' ? 'encerrado, ' : ''}resolvido${quando}${por}`
  }
  return a.situacao === 'ESPERANDO_PESSOA' ? 'esperando a pessoa' : 'esperando a Squad'
}

/** A ficha de quem abriu o chamado, a partida ou o campeonato ligado ao chamado, os chamados anteriores e os atalhos. */
export function FichaDoChamado({ conversa, filtro, aberta, aoFechar }: Props) {
  const { pessoa, ficha, ligadoA } = conversa
  const etiqueta = etiquetaDaContaDoChamado(ficha.situacaoDaConta)
  const nome = pessoa.nome ?? 'Conta apagada'
  const arroba = pessoa.arroba ? `@${pessoa.arroba}` : null

  return (
    <aside className={aberta ? 'ficha fc aberta' : 'ficha fc'} aria-label={`Ficha de ${nome}`}>
      <button type="button" className="bt sm fc-volta" onClick={aoFechar}>
        <Icone nome="volta" />Voltar à conversa
      </button>
      <div className="ft">
        <Avatar fotoUrl={pessoa.fotoUrl} nome={pessoa.nome} grande />
        <h2>{nome}</h2>
        <span>{[arroba, ficha.desde && `desde ${mesEAno(ficha.desde)}`].filter(Boolean).join(' · ')}</span>
        <span className={`st ${etiqueta.classe}`}><i />{etiqueta.texto}</span>
      </div>
      <dl className="dl">
        <div><dt>E-mail</dt><dd>{ficha.emailMascarado ?? '—'}</dd></div>
        <div><dt>Partidas</dt><dd>{ficha.partidas}</dd></div>
        <div><dt>Chamados</dt><dd>{ficha.chamados} · {ficha.resolvidos} resolvidos</dd></div>
        <div><dt>Punições</dt><dd>{ficha.punicoes === 0 ? 'nenhuma' : ficha.punicoes}</dd></div>
      </dl>
      {ligadoA && (
        <>
          <h3 className="h4">{tituloDoLigado(ligadoA)}</h3>
          <div className="mini">
            <i />
            <div>
              <b>{ligadoA.nome ?? '—'}</b>
              {ligadoA.resumo && <span>{ligadoA.resumo}</span>}
            </div>
          </div>
        </>
      )}
      <h3 className="h4">CHAMADOS ANTERIORES · {conversa.anteriores.length}</h3>
      {conversa.anteriores.length === 0 ? (
        <p className="aj">Primeiro chamado desta pessoa.</p>
      ) : (
        <ul className="ants">
          {conversa.anteriores.map((a) => (
            <li key={a.id}>
              <Link para={enderecoDoAtendimento(filtro, a.id)} classe="ant">
                <span>
                  <b>{numeroDoChamado(a.numero)} · {rotuloDoAssunto(a.assunto)}</b>
                  <span>{a.ultimaMensagem ? `“${a.ultimaMensagem}” · ` : ''}{situacaoDoAnterior(a)}</span>
                </span>
                <Icone nome="dir" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      <h3 className="h4">ATALHOS</h3>
      <div className="atalhos">
        <Link para={`/admin/contas/${encodeURIComponent(pessoa.userId)}`} classe="bt sm">
          Abrir a conta de {arroba ?? nome}
        </Link>
        <Link para={`/admin/denuncias?conta=${encodeURIComponent(pessoa.userId)}`} classe="bt sm">
          Denúncias contra {arroba ?? 'esta conta'}
        </Link>
        {pessoa.arroba && (
          <Link para={enderecoDoAtendimento({ situacao: 'RESOLVIDO', busca: `@${pessoa.arroba}`, pagina: 1 })} classe="bt sm">
            Chamados resolvidos de @{pessoa.arroba}
          </Link>
        )}
      </div>
    </aside>
  )
}
