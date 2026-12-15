import { useEffect, useState } from 'react'
import { navegar } from '../../core/caminho.ts'
import { Link } from '../../core/Link'
import { buscarDetalhe, buscarPendencias } from './api.ts'
import { erroDaTela } from './erros.ts'
import type { Ficha } from './fichaDoCampeonato.ts'
import { JanelaCorrigir, JanelaLancar } from './JanelasDoResultado'
import { OrganizarAgora } from './OrganizarAgora'
import { OrganizarJogos, OrganizarTabela, OrganizarTimes } from './OrganizarListas'
import { jogoDaJanela, lerDetalhe, lerPendencias, type Detalhe, type Pendencias } from './organizar.ts'
import { linkDaAba, type SubDeOrganizar } from './rotas.ts'

type Props = { ficha: Ficha; sub: SubDeOrganizar; jogo: string | null; aoMudar: () => void }

const SUBS: { sub: SubDeOrganizar; rotulo: string }[] = [
  { sub: 'agora', rotulo: 'Agora' },
  { sub: 'jogos', rotulo: 'Jogos' },
  { sub: 'tabela', rotulo: 'Tabela e chave' },
  { sub: 'times', rotulo: 'Times' },
]

/** Organizar (w07): inscrições, sorteio, jogos e resultados, com o que o app mostra ao vivo. */
export function AbaOrganizar({ ficha, sub, jogo, aoMudar }: Props) {
  const [dados, setDados] = useState<{ pend: Pendencias; detalhe: Detalhe } | null>(null)
  const [erro, setErro] = useState<string>()
  const [versao, setVersao] = useState(0)
  const rascunho = ficha.situacao === 'RASCUNHO'

  useEffect(() => {
    if (rascunho) return
    const controle = new AbortController()
    Promise.all([buscarPendencias(ficha.id, controle.signal), buscarDetalhe(ficha.id, controle.signal)])
      .then(([p, d]) => {
        setDados({ pend: lerPendencias(p), detalhe: lerDetalhe(d) })
        setErro(undefined)
      })
      .catch((e: unknown) => {
        if (!controle.signal.aborted) setErro(erroDaTela(e))
      })
    return () => controle.abort()
  }, [ficha.id, rascunho, versao])

  if (rascunho) {
    return <p className="aviso2 og-rascunho">Organizar começa depois de publicar: as inscrições, o sorteio e os jogos aparecem aqui.</p>
  }

  const recarregar = () => {
    setVersao((v) => v + 1)
    aoMudar()
  }
  const sairDoJogo = () => navegar(linkDaAba(ficha.id, 'organizar', sub), true)
  const lancando = jogo && dados ? jogoDaJanela(jogo, dados.detalhe) : null
  const pendentes = dados ? dados.pend.inscricoes.length + dados.pend.jogosSemResultado.length : ficha.pendentes

  return (
    <div className="og-corpo">
      <nav className="og-subs" aria-label="Partes do Organizar">
        {SUBS.map((s) => (
          <Link key={s.sub} para={linkDaAba(ficha.id, 'organizar', s.sub)} classe={s.sub === sub ? 'og-sub on' : 'og-sub'} atual={s.sub === sub}>
            {s.rotulo}
            {s.sub === 'agora' && pendentes > 0 && <em>{pendentes}</em>}
          </Link>
        ))}
      </nav>
      {erro && (
        <div className="estado" role="alert">
          <p>{erro}</p>
          <button type="button" className="bt" onClick={() => setVersao((v) => v + 1)}>Tentar de novo</button>
        </div>
      )}
      {!dados && !erro && <p className="estado" role="status">Carregando o campeonato…</p>}
      {dados && sub === 'agora' && (
        <OrganizarAgora
          campId={ficha.id}
          pend={dados.pend}
          detalhe={dados.detalhe}
          aoFeito={recarregar}
          lancar={(id) => navegar(`${linkDaAba(ficha.id, 'organizar', sub)}?jogo=${encodeURIComponent(id)}`)}
        />
      )}
      {dados && sub === 'jogos' && <OrganizarJogos campId={ficha.id} detalhe={dados.detalhe} aoFeito={recarregar} />}
      {dados && sub === 'tabela' && <OrganizarTabela detalhe={dados.detalhe} />}
      {dados && sub === 'times' && <OrganizarTimes campId={ficha.id} detalhe={dados.detalhe} aoFeito={recarregar} />}
      {jogo && dados && !lancando && (
        <p className="erro" role="alert">Esse jogo não existe mais ou ainda não tem os dois times.</p>
      )}
      {lancando?.placar && (
        <JanelaCorrigir
          key={lancando.jogoId}
          campId={ficha.id}
          jogo={lancando}
          aoFechar={sairDoJogo}
          aoFeito={() => {
            sairDoJogo()
            recarregar()
          }}
        />
      )}
      {lancando && !lancando.placar && (
        <JanelaLancar
          key={lancando.jogoId}
          campId={ficha.id}
          jogo={lancando}
          aoFechar={sairDoJogo}
          aoFeito={() => {
            sairDoJogo()
            recarregar()
          }}
        />
      )}
    </div>
  )
}
