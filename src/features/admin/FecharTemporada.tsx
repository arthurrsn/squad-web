import { useState, type FormEvent } from 'react'
import { erroDoCampo } from '../../core/api/erros.ts'
import { fecharTemporada } from './apiDaLiga.ts'
import { erroDaTela } from './erros.ts'
import { esportesDaTemporada, ESPORTES } from './liga.ts'
import { lerFechada, type Fechada, type Temporada } from './dadosDaTemporada.ts'
import { Icone } from './Icone'
import { Janela } from './Janela'

type Props = { temporada: Temporada; aoFechar: () => void; aoTerminar: (r: Fechada) => void }

/** Fechar é irreversível e mexe nos pontos de todo mundo: pede o nome da temporada e diz o que acontece. */
export function FecharTemporada({ temporada, aoFechar, aoTerminar }: Props) {
  const [digitado, setDigitado] = useState('')
  const [enviando, setEnviando] = useState(false)
  const [erro, setErro] = useState<string>()
  const confere = digitado.trim() === temporada.nome
  const n = temporada.finalistas
  const convites = n * ESPORTES.length

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (!confere || enviando) return
    setEnviando(true)
    setErro(undefined)
    try {
      aoTerminar(lerFechada(await fecharTemporada(temporada.id, digitado.trim())))
    } catch (err) {
      setErro(erroDoCampo(err, 'confirmacao') ?? erroDaTela(err))
      setEnviando(false)
    }
  }

  return (
    <Janela titulo={`Fechar a ${temporada.nome}?`} aoFechar={aoFechar} ocupado={enviando}>
      <form className="jan-form tp-fechar" onSubmit={(e) => void enviar(e)}>
        <p className="tp-perigo" role="note">
          <Icone nome="olho" /> Não dá para desfazer. Mexe nos pontos de todo mundo em todos os esportes ({esportesDaTemporada}).
        </p>
        <small className="tp-rot">O QUE ACONTECE</small>
        <ul className="tp-efeitos">
          <li><Icone nome="ok" /><span><b>Convida os {n} finalistas de cada esporte</b>Os Ídolos; sobrando vaga, os próximos em pontos. Até {convites} convites nas Novidades: {esportesDaTemporada}.</span></li>
          <li><Icone nome="ok" /><span><b>Gera as marcas do elo em que cada um terminou</b>Como "Craque · {temporada.sigla || 'T1'}", para quem jogou ranqueada na temporada.</span></li>
          <li><Icone nome="ok" /><span><b>Puxa todo mundo para o meio</b>Cada pessoa fica com 85% da distância até a mediana do esporte. Com mediana 1000, quem tem 1400 fica com 1340.</span></li>
          <li><Icone nome="ok" /><span><b>Recalibra as faixas dos elos</b>Pela distribuição real. As faixas novas aparecem na Configuração da Liga.</span></li>
          <li className="nao"><Icone nome="x" /><span><b>Não cria a final</b>Crie depois em Campeonatos, como oficial, com os convidados.</span></li>
        </ul>
        <label htmlFor="tp-confirmar" className="tp-rot">PARA CONFIRMAR, DIGITE O NOME DA TEMPORADA</label>
        <input
          id="tp-confirmar" className="tp-in" value={digitado} autoComplete="off" placeholder={temporada.nome}
          onChange={(e) => setDigitado(e.target.value)} aria-invalid={erro ? true : undefined} disabled={enviando}
        />
        {erro && <p className="erro" role="alert">{erro}</p>}
        <div className="mb">
          <button type="button" className="bt" onClick={aoFechar} disabled={enviando}>Voltar</button>
          <button type="submit" className="bt vm pri" disabled={!confere || enviando}>{enviando ? 'Fechando…' : 'Fechar temporada'}</button>
        </div>
      </form>
    </Janela>
  )
}
