import { useId, type ReactNode } from 'react'
import { doTexto, eloDosPontos, faixaEmTexto, formatar, type Config, type Digitado } from './liga.ts'

const ESCUDO = 'M12 3.5 19 6v5.5c0 4.5-3 7.6-7 9-4-1.4-7-4.5-7-9V6z'

export function Emblema({ elo }: { elo: number }) {
  return (
    <svg className={`lg-emb lg-e${elo}`} viewBox="0 0 24 24" aria-hidden="true">
      <path d={ESCUDO} fill="currentColor" />
    </svg>
  )
}

export type Formulario = {
  config: Config
  digitado: Digitado
  erros: Record<string, string>
  editavel: boolean
  aoMudar: (chave: string, valor: string) => void
}

type CampoProps = {
  f: Formulario
  chave: string
  rotulo: string
  /** Colado ao número ("h", "%", "dias"). */
  un?: string
  /** Texto cinza depois do número. */
  sufixo?: ReactNode
  ajuda?: string
}

function Campo({ f, chave, rotulo, un, sufixo, ajuda }: CampoProps) {
  const id = useId()
  const valor = f.digitado[chave] ?? ''
  const era = formatar(chave, f.config.plano[chave])
  const erro = f.erros[chave]
  const novo = doTexto(chave, valor)
  const diferente = novo === null || novo !== f.config.plano[chave]
  return (
    <div className="lg-cp">
      <label htmlFor={id} className="lg-rot">
        {rotulo}
        {diferente && <em>ERA {era}</em>}
      </label>
      <div className={erro ? 'lg-in erro-in' : diferente ? 'lg-in mudou' : 'lg-in'}>
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={valor}
          size={Math.max(2, valor.length)}
          readOnly={!f.editavel}
          aria-invalid={erro ? true : undefined}
          aria-describedby={erro || ajuda ? `${id}-aj` : undefined}
          onChange={(e) => f.aoMudar(chave, e.target.value)}
        />
        {un && <span className="lg-un">{un}</span>}
        {sufixo && <span className="lg-suf">{sufixo}</span>}
      </div>
      {erro ? (
        <p className="erro" id={`${id}-aj`} role="alert">{erro}</p>
      ) : (
        ajuda && <p className="aj" id={`${id}-aj`}>{ajuda}</p>
      )}
    </div>
  )
}

function Secao({ n, titulo, nota, children }: { n: number; titulo: string; nota?: string; children: ReactNode }) {
  const id = useId()
  return (
    <section className="lg-sec" aria-labelledby={id}>
      <header>
        <b aria-hidden="true">{n}</b>
        <h2 id={id}>{titulo}</h2>
        {nota && <p>{nota}</p>}
      </header>
      {children}
    </section>
  )
}

export function Secoes({ f }: { f: Formulario }) {
  const { config } = f
  const piso = eloDosPontos(config.faixas, config.plano['inatividade.piso'])
  const exemplo = Math.round((config.plano['k.depois'] * config.plano['pesos.desafio']) / 2)
  return (
    <>
      <Secao n={1} titulo="Pontos por jogo" nota="ganho = peso × K × (resultado − chance de ganhar)">
        <div className="lg-grade g3">
          <Campo f={f} chave="pesos.desafio" rotulo="Peso do desafio" un="×" ajuda="Desafio direto entre dois times." />
          <Campo f={f} chave="pesos.galera" rotulo="Peso do campeonato da galera" un="×" />
          <Campo f={f} chave="pesos.oficial" rotulo="Peso do campeonato oficial" un="×" />
        </div>
        <div className="lg-grade g3">
          <Campo f={f} chave="k.colocacao" rotulo="K na colocação" sufixo="nas 5 primeiras ranqueadas" ajuda="Ninguém sai da colocação acima do Destaque." />
          <Campo f={f} chave="k.ate20" rotulo="K até a 20ª ranqueada" />
          <Campo f={f} chave="k.depois" rotulo="K depois" ajuda={`Times iguais, peso do desafio: +${exemplo} para quem ganha, −${exemplo} para quem perde.`} />
        </div>
      </Secao>
      <Secao n={2} titulo="Bônus de campanha" nota="Só no oficial, para o elenco inteiro, quando o campeonato termina">
        <div className="lg-grade g3">
          <Campo f={f} chave="bonus.campeao" rotulo="Campeão" sufixo="pontos" />
          <Campo f={f} chave="bonus.vice" rotulo="Vice" sufixo="pontos" />
          <Campo f={f} chave="bonus.semi" rotulo="Semifinal" sufixo="pontos" />
        </div>
      </Secao>
      <Secao n={3} titulo="Prazos" nota="Calado no prazo, vale o placar lançado">
        <div className="lg-grade g2">
          <Campo f={f} chave="prazos.umDiaMin" rotulo="Campeonato de 1 dia" un="h" sufixo="depois do placar" ajuda="Para contestar no oficial; na galera, para confirmar ou recusar e para o organizador julgar." />
          <Campo f={f} chave="prazos.maisDiasMin" rotulo="Campeonato de mais de 1 dia" un="h" sufixo="depois do placar" ajuda="As mesmas regras, com mais tempo." />
          <Campo f={f} chave="prazos.desafioMin" rotulo="Desafio: fechar o placar" un="h" ajuda="Sem acordo, não vale pra Liga e conta no fair play dos dois." />
          <Campo f={f} chave="prazos.respostaContestacaoMin" rotulo="Oficial: o outro lado responder" un="h" sufixo="depois da contestação" ajuda="Depois disso a equipe decide com o que tiver." />
        </div>
      </Secao>
      <Secao n={4} titulo="Fair play" nota="Desafio e campeonato da galera">
        <div className="lg-grade g2">
          <Campo f={f} chave="fairPlay.regua" rotulo="Régua" un="%" sufixo="das últimas ranqueadas em acordo" ajuda="Abaixo disso, o castigo cai em cada pessoa do elenco." />
          <Campo f={f} chave="fairPlay.janela" rotulo="Últimas ranqueadas contadas" sufixo="jogos" />
          <Campo f={f} chave="fairPlay.minimoParaValer" rotulo="Só vale a partir de" sufixo="ranqueadas no esporte" ajuda="Antes disso, ninguém cai por fair play." />
          <Campo f={f} chave="fairPlay.janelaDaEscadaDias" rotulo="Janela da escada" un="dias" ajuda="Depois disso, a próxima vez volta a ser a 1ª." />
        </div>
        <div className="lg-grade g3">
          <Campo f={f} chave="fairPlay.escadaDias.0" rotulo="1ª vez" un="dias" sufixo="sem ranqueada" />
          <Campo f={f} chave="fairPlay.escadaDias.1" rotulo="2ª vez" un="dias" sufixo="sem ranqueada" />
          <Campo f={f} chave="fairPlay.escadaDias.2" rotulo="3ª vez" un="dias" sufixo="e vai para a fila" ajuda="Entra em Contas suspeitas." />
        </div>
        {f.erros['fairPlay.escadaDias'] && <p className="erro" role="alert">{f.erros['fairPlay.escadaDias']}</p>}
        <div className="lg-grade g2">
          <Campo f={f} chave="fairPlay.observacao.jogos" rotulo="Observação depois do castigo" sufixo="jogos seguintes" />
          <Campo f={f} chave="fairPlay.observacao.desacordos" rotulo="Desacordos que levam ao próximo degrau" sufixo="desacordos" />
        </div>
      </Secao>
      <Secao n={5} titulo="Quem para de jogar">
        <div className="lg-grade g2">
          <Campo f={f} chave="inatividade.dias" rotulo="Sem ranqueada há" un="dias" ajuda="Vale do Craque para cima." />
          <Campo f={f} chave="inatividade.pontosPorSemana" rotulo="Perde" un="pontos" sufixo="por semana" />
          <Campo
            f={f}
            chave="inatividade.piso"
            rotulo="Até o piso"
            sufixo={piso && <><Emblema elo={piso.elo} /> {piso.nome}</>}
            ajuda="Quem sumiu como Fenômeno fica no piso, não volta à Base."
          />
        </div>
      </Secao>
      <Secao n={6} titulo="Faixas dos elos" nota="Só leitura: mudam na virada da temporada">
        <FaixasDosElos config={config} />
        <p className="lg-recalibra">
          <b>Recalibra na virada da temporada</b>, pela distribuição real, junto com o ajuste para o meio. Ninguém cai de
          elo no meio da temporada sem jogar. Todo mundo começa com 1000.
        </p>
      </Secao>
    </>
  )
}

function FaixasDosElos({ config }: { config: Config }) {
  const { idolo, faixas } = config
  const comuns = faixas.filter((x) => x.elo < 5)
  return (
    <table className="lg-faixas">
      <thead>
        <tr><th scope="col">Elo</th><th scope="col">Pontos</th></tr>
      </thead>
      <tbody>
        {comuns.map((x) => (
          <tr key={x.elo}>
            <th scope="row" className={`lg-e${x.elo}`}><Emblema elo={x.elo} />{x.nome}</th>
            <td>{faixaEmTexto(x)}</td>
          </tr>
        ))}
        <tr>
          <th scope="row" className="lg-e5"><Emblema elo={5} />Ídolo</th>
          <td>{idolo.percentual}% do topo, com {idolo.minimo} ou mais e {idolo.ranqueadas} ranqueadas</td>
        </tr>
        <tr className="lg-colocacao">
          <th scope="row">Em colocação</th>
          <td>menos de 5 ranqueadas</td>
        </tr>
      </tbody>
    </table>
  )
}
