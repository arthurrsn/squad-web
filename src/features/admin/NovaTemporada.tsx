import { useState } from 'react'
import { navegar } from '../../core/caminho.ts'
import { Link } from '../../core/Link'
import { criarTemporada } from './apiDaLiga.ts'
import { FormDaTemporada } from './FormDaTemporada'
import { ESPORTES } from './liga.ts'
import { datasPadrao, doCampo, duracaoEmDias, lerUma, type Digitado } from './dadosDaTemporada.ts'
import { Icone } from './Icone'

const FINALISTAS_PADRAO = '8'

/** Criar temporada (w17-temporadas-criar): uma só para o app inteiro, sem cidade. */
export function NovaTemporada({ pode }: { pode: boolean }) {
  const [inicial] = useState<Digitado>(() => ({
    nome: '', sigla: '', premio: '', finalistas: FINALISTAS_PADRAO, ...datasPadrao(new Date()),
  }))
  const [atual, setAtual] = useState(inicial)
  const dias = duracaoEmDias(doCampo(atual.comecaEm) ?? '', doCampo(atual.terminaEm) ?? '')

  async function salvar(corpo: unknown) {
    const criada = lerUma(await criarTemporada(corpo))
    navegar(criada ? `/admin/liga/temporadas/${encodeURIComponent(criada.id)}` : '/admin/liga/temporadas')
  }

  return (
    <div className="tp">
      <header className="tp-topo">
        <div>
          <small className="tp-rot">TEMPORADAS · NOVA</small>
          <h1>{atual.nome.trim() || 'Nova temporada'}</h1>
        </div>
      </header>
      <div className="tp-nova">
        <FormDaTemporada
          modo="nova" inicial={inicial} pode={pode} rotulo="Criar temporada" salvar={salvar} aoMudar={setAtual}
          descartar={<Link para="/admin/liga/temporadas" classe="bt">Descartar</Link>}
        />
        <aside className="tp-como cx" aria-label="Como fica">
          <h2>Como fica</h2>
          <dl>
            {ESPORTES.map((e) => (
              <div key={e.valor}><dt>{e.rotulo}</dt><dd>{atual.finalistas || '—'} finalistas</dd></div>
            ))}
            <div><dt>Duração</dt><dd>{dias ? `${dias} dias` : '—'}</dd></div>
          </dl>
          <ul className="tp-efeitos">
            <li><Icone nome="ok" /><span><b>Os pontos da Liga não mudam ao abrir</b>A tabela mostra os Ídolos e depois quem tem mais pontos.</span></li>
            <li><Icone nome="ok" /><span><b>O ajuste para o meio e as faixas novas vêm no fechamento</b></span></li>
            <li className="nao"><Icone nome="x" /><span><b>A final não é criada aqui</b>Depois de fechar, crie em Campeonatos como oficial.</span></li>
          </ul>
        </aside>
      </div>
    </div>
  )
}
