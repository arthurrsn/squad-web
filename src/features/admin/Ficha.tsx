import { useState } from 'react'
import { Link } from '../../core/Link'
import { banir, suspender } from './api.ts'
import { Avatar } from './Avatar'
import {
  botoesDaFicha,
  detalheDoItem,
  etiquetaDaFicha,
  filtrarHistorico,
  FILTROS,
  linkDasDenuncias,
  linkDosChamados,
  ROTULO_DA_ACAO,
  tipoDeConta,
  type Acao,
  type FiltroDoHistorico,
  type Ficha as DadosDaFicha,
} from './regrasDaConta.ts'
import type { Eu } from './eu.ts'
import { Icone, type NomeDoIcone } from './Icone'
import { JanelaDaConta } from './JanelaDaConta'
import { JanelaDaEquipe } from './JanelaDaEquipe'
import { JanelaDePunicao } from './JanelaDePunicao'
import { diaCurto, mesEAno } from './tempo.ts'

type Props = { ficha: DadosDaFicha; eu: Eu; aoMudar: () => void }

const ICONE_DA_ACAO: Partial<Record<Acao, NomeDoIcone>> = {
  dono: 'casa',
  equipe: 'escudo',
  tornarAdmin: 'escudo',
  tornarMembro: 'escudo',
  tirar: 'x',
}

const CLASSE_DA_ACAO: Partial<Record<Acao, string>> = { suspender: 'vm', tirar: 'vm', banir: 'vm pri' }

export function Ficha({ ficha, eu, aoMudar }: Props) {
  const [filtro, setFiltro] = useState<FiltroDoHistorico>('TUDO')
  const [acao, setAcao] = useState<Acao>()
  const [feito, setFeito] = useState<string>()
  const { botoes, aviso } = botoesDaFicha(ficha, eu)
  const etiqueta = etiquetaDaFicha(ficha)
  const historico = filtrarHistorico(ficha.historico, filtro)
  const chamados = linkDosChamados(ficha.arroba)
  const nome = ficha.nome ?? 'Conta banida'

  function concluir(texto: string) {
    setAcao(undefined)
    setFeito(texto)
    aoMudar()
  }

  return (
    <div className="conta">
      <section className="cx ficha" aria-label={`Ficha de ${nome}`}>
        <div className="ft">
          <Avatar fotoUrl={ficha.fotoUrl} nome={ficha.nome} grande />
          <h2>{nome}</h2>
          <span>{[ficha.arroba && `@${ficha.arroba}`, ficha.desde && `desde ${mesEAno(ficha.desde)}`].filter(Boolean).join(' · ')}</span>
          <span className={`st ${etiqueta.classe}`}><i />{etiqueta.texto}</span>
        </div>
        <dl className="dl">
          <div><dt>E-mail</dt><dd>{ficha.emailMascarado ?? '—'}</dd></div>
          <div><dt>Tipo de conta</dt><dd>{tipoDeConta(ficha.papel)}</dd></div>
          <div><dt>Partidas</dt><dd className="numero">{ficha.partidas}</dd></div>
          <div><dt>Posts</dt><dd className="numero">{ficha.posts}</dd></div>
          <div className="lk">
            <dt>Denúncias recebidas</dt>
            <dd>
              <Link para={linkDasDenuncias(ficha.userId)} rotulo={`Ver as ${ficha.denunciasRecebidas} denúncias recebidas`}>
                {ficha.denunciasRecebidas}<Icone nome="dir" />
              </Link>
            </dd>
          </div>
          <div className="lk">
            <dt>Chamados</dt>
            <dd>
              {chamados ? (
                <Link para={chamados} rotulo={`Ver os ${ficha.chamados} chamados no Atendimento`}>
                  {ficha.chamados}<Icone nome="dir" />
                </Link>
              ) : (
                ficha.chamados
              )}
            </dd>
          </div>
        </dl>
        {feito && <p className="aviso-ok" role="status">{feito}</p>}
        <div className="acs-f">
          {botoes.map((b) => (
            <button
              key={b.acao}
              type="button"
              className={`bt sm ${b.travado ? 'off' : CLASSE_DA_ACAO[b.acao] ?? ''}`}
              disabled={b.travado}
              onClick={() => setAcao(b.acao)}
            >
              <Icone nome={b.travado ? 'cadeado' : ICONE_DA_ACAO[b.acao] ?? 'dir'} />
              {ROTULO_DA_ACAO[b.acao]}
            </button>
          ))}
          {aviso && (
            <p className="aj">
              {ficha.papel === 'DONO' && <Icone nome="cadeado" />}
              {aviso}
            </p>
          )}
        </div>
        {(ficha.situacao === 'ATIVA' || ficha.situacao === 'SUSPENSA') && botoes.some((b) => b.acao === 'banir') && (
          <p className="aj">Suspender e banir mandam e-mail para a pessoa com o motivo.</p>
        )}
      </section>
      <section className="cx hist" aria-labelledby="historico">
        <h2 id="historico">Histórico</h2>
        {ficha.historicoOculto ? (
          <p className="hist-vazio">O histórico do Dono da Squad só o próprio Dono vê.</p>
        ) : (
        <>
        <div className="fil" role="group" aria-label="Filtrar o histórico">
          {FILTROS.map((f) => (
            <button key={f.filtro} type="button" aria-pressed={f.filtro === filtro} onClick={() => setFiltro(f.filtro)}>
              {f.rotulo}
            </button>
          ))}
        </div>
        {historico.length === 0 ? (
          <p className="hist-vazio">Nada aqui.</p>
        ) : (
          <ol className="evs">
            {historico.map((i, n) => (
              <li key={`${i.em}-${n}`} className="ev">
                <span className="dt">{diaCurto(i.em)}</span>
                <div>
                  <b>{i.titulo}</b>
                  {detalheDoItem(i) && <span>{detalheDoItem(i)}</span>}
                </div>
              </li>
            ))}
          </ol>
        )}
              </>
        )}
      </section>
      {(acao === 'suspender' || acao === 'banir') && (
        <JanelaDePunicao
          tipo={acao}
          arroba={ficha.arroba}
          aoFechar={() => setAcao(undefined)}
          aoConfirmar={async (dias, motivo, nota) => {
            if (acao === 'banir') await banir(ficha.userId, motivo, nota)
            else await suspender(ficha.userId, dias, motivo, nota)
            concluir(acao === 'banir' ? 'Conta banida.' : `Conta suspensa por ${dias === 1 ? '1 dia' : `${dias} dias`}.`)
          }}
        />
      )}
      {(acao === 'encerrar' || acao === 'dono' || acao === 'semDono' || acao === 'liberar' || acao === 'tirar') && (
        <JanelaDaConta acao={acao} ficha={ficha} aoFechar={() => setAcao(undefined)} aoConcluir={concluir} />
      )}
      {(acao === 'equipe' || acao === 'tornarAdmin' || acao === 'tornarMembro') && (
        <JanelaDaEquipe acao={acao} ficha={ficha} eu={eu} aoFechar={() => setAcao(undefined)} aoConcluir={concluir} />
      )}
    </div>
  )
}
