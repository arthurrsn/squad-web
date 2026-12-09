import { useId, useState } from 'react'
import { lancarResultado } from './api.ts'
import { Janela } from './Janela'
import { useAcao } from './useAcao.ts'
import {
  corDoTime,
  corpoDoResultado,
  corpoDoWo,
  erroDoLancamento,
  lancamentoDoPlacar,
  oQueACorrecaoMuda,
  pedePenaltis,
  placarDoWo,
  textoDoPlacar,
  vencedor,
  type JogoDaJanela,
  type Lancamento,
  type TimeDoJogo,
} from './organizar.ts'

type Props = { campId: string; jogo: JogoDaJanela; aoFechar: () => void; aoFeito: () => void }

const VAZIO: Lancamento = { placarA: '', placarB: '', penaltisA: '', penaltisB: '' }

function Placares({ jogo, l, aoMudar }: { jogo: JogoDaJanela; l: Lancamento; aoMudar: (l: Lancamento) => void }) {
  const id = useId()
  const penaltis = pedePenaltis(l, jogo.mataMata)
  const campo = (chave: keyof Lancamento, time: TimeDoJogo, rotulo: string) => (
    <div className="og-placar">
      <label htmlFor={`${id}-${chave}`}>
        <i className="cp-dot" style={{ background: corDoTime(time.cor) }} aria-hidden="true" />
        {rotulo}
      </label>
      <input
        id={`${id}-${chave}`}
        inputMode="numeric"
        pattern="[0-9]*"
        maxLength={2}
        value={l[chave]}
        onChange={(e) => aoMudar({ ...l, [chave]: e.target.value.replace(/\D/g, '') })}
      />
    </div>
  )
  return (
    <>
      <div className="og-placares">
        {campo('placarA', jogo.timeA, jogo.timeA.nome)}
        <span aria-hidden="true">×</span>
        {campo('placarB', jogo.timeB, jogo.timeB.nome)}
      </div>
      {penaltis && (
        <>
          <p className="aj">Empate no mata-mata: lance os pênaltis.</p>
          <div className="og-placares">
            {campo('penaltisA', jogo.timeA, `Pênaltis ${jogo.timeA.nome}`)}
            <span aria-hidden="true">×</span>
            {campo('penaltisB', jogo.timeB, `Pênaltis ${jogo.timeB.nome}`)}
          </div>
        </>
      )}
    </>
  )
}

function Quem({ jogo, l }: { jogo: JogoDaJanela; l: Lancamento }) {
  const v = vencedor(l, jogo.mataMata)
  if (!v || v === 'EMPATE' || !jogo.proxima) return null
  return <p className="og-segue">{v === 'A' ? jogo.timeA.nome : jogo.timeB.nome} vai para {jogo.proxima}.</p>
}

/** Lançar resultado (painel na lateral): placar, pênaltis no empate do mata-mata e quem segue. */
export function JanelaLancar({ campId, jogo, aoFechar, aoFeito }: Props) {
  const id = useId()
  const [l, setL] = useState<Lancamento>(VAZIO)
  const [nota, setNota] = useState('')
  const { ocupado, erro, setErro, rodar } = useAcao(aoFeito)
  function lancar() {
    const problema = erroDoLancamento(l, jogo.mataMata)
    if (problema) return setErro(problema)
    void rodar(() => lancarResultado(campId, jogo.jogoId, corpoDoResultado(l, jogo.mataMata, { nota })))
  }
  return (
    <Janela titulo="Lançar resultado" aoFechar={aoFechar} ocupado={ocupado} lado>
      <p className="mt">{jogo.fase} · {jogo.timeA.nome} × {jogo.timeB.nome}</p>
      <Placares jogo={jogo} l={l} aoMudar={(n) => { setL(n); setErro(undefined) }} />
      <Quem jogo={jogo} l={l} />
      <div className="cmp">
        <label className="rot" htmlFor={`${id}-nota`}>NOTA DA EQUIPE (OPCIONAL)</label>
        <input id={`${id}-nota`} value={nota} maxLength={300} placeholder="Ex.: jogo terminou mais cedo pela chuva" onChange={(e) => setNota(e.target.value)} />
      </div>
      <p className="aj">A tabela e a chave andam sozinhas. A nota só a equipe vê.</p>
      {erro && <p className="erro" role="alert">{erro}</p>}
      <div className="mb">
        <button type="button" className="bt" disabled={ocupado} onClick={aoFechar}>Voltar</button>
        <button type="button" className="bt pri" disabled={ocupado} onClick={lancar}>{ocupado ? 'Lançando…' : 'Lançar resultado'}</button>
      </div>
    </Janela>
  )
}

/** W.O.: a pessoa marca quem faltou; o placar sai do regulamento. */
export function JanelaWo({ campId, jogo, esporte, aoFechar, aoFeito }: Props & { esporte: string }) {
  const id = useId()
  const [faltou, setFaltou] = useState<'A' | 'B' | null>(null)
  const [nota, setNota] = useState('')
  const { ocupado, erro, setErro, rodar } = useAcao(aoFeito)
  const gols = placarDoWo(esporte)
  function confirmar() {
    if (!faltou) return setErro('Marque o time que faltou.')
    void rodar(() => lancarResultado(campId, jogo.jogoId, corpoDoWo(faltou === 'A' ? 'B' : 'A', nota)))
  }
  return (
    <Janela titulo="Marcar W.O." aoFechar={aoFechar} ocupado={ocupado}>
      <fieldset className="cmp">
        <legend className="rot">QUEM FALTOU</legend>
        <div className="chs">
          {(['A', 'B'] as const).map((lado) => {
            const t = lado === 'A' ? jogo.timeA : jogo.timeB
            return (
              <label key={lado} className={faltou === lado ? 'on' : undefined}>
                <input type="radio" name={`${id}-faltou`} checked={faltou === lado} onChange={() => { setFaltou(lado); setErro(undefined) }} />
                <i className="cp-dot" style={{ background: corDoTime(t.cor) }} aria-hidden="true" />
                {t.nome}
              </label>
            )
          })}
        </div>
      </fieldset>
      {faltou && (
        <p className="og-segue">
          Fica {faltou === 'A' ? `${jogo.timeA.nome} 0 × ${gols} ${jogo.timeB.nome}` : `${jogo.timeA.nome} ${gols} × 0 ${jogo.timeB.nome}`}, como manda o regulamento.
        </p>
      )}
      <div className="cmp">
        <label className="rot" htmlFor={`${id}-nota`}>NOTA DA EQUIPE (OPCIONAL)</label>
        <input id={`${id}-nota`} value={nota} maxLength={300} placeholder="Ex.: não apareceu até 15 min depois" onChange={(e) => setNota(e.target.value)} />
      </div>
      {erro && <p className="erro" role="alert">{erro}</p>}
      <div className="mb">
        <button type="button" className="bt" disabled={ocupado} onClick={aoFechar}>Voltar</button>
        <button type="button" className="bt pri" disabled={ocupado} onClick={confirmar}>{ocupado ? 'Lançando…' : 'Confirmar W.O.'}</button>
      </div>
    </Janela>
  )
}

/** Corrigir um resultado já lançado: o placar novo, o que muda na tabela ou na chave e o motivo obrigatório. */
export function JanelaCorrigir({ campId, jogo, aoFechar, aoFeito }: Props) {
  const id = useId()
  const antes = jogo.placar
  const [l, setL] = useState<Lancamento>(antes ? lancamentoDoPlacar(antes) : VAZIO)
  const [motivo, setMotivo] = useState('')
  const { ocupado, erro, setErro, rodar } = useAcao(aoFeito)
  const muda = antes ? oQueACorrecaoMuda(antes, l, jogo.mataMata, { a: jogo.timeA.nome, b: jogo.timeB.nome }, jogo.grupo) : []
  function corrigir() {
    const problema = erroDoLancamento(l, jogo.mataMata) ?? (motivo.trim() ? null : 'Conte o motivo da correção: fica no histórico do jogo.')
    if (problema) return setErro(problema)
    void rodar(() => lancarResultado(campId, jogo.jogoId, corpoDoResultado(l, jogo.mataMata, { motivo })))
  }
  return (
    <Janela titulo="Corrigir resultado" aoFechar={aoFechar} ocupado={ocupado}>
      {antes && <p className="mt">Lançado: {textoDoPlacar(antes, jogo.timeA.nome, jogo.timeB.nome)}</p>}
      <Placares jogo={jogo} l={l} aoMudar={(n) => { setL(n); setErro(undefined) }} />
      {muda.length > 0 && (
        <ul className="og-muda">
          {muda.map((m) => <li key={m}>{m}</li>)}
        </ul>
      )}
      <div className="cmp">
        <label className="rot" htmlFor={`${id}-motivo`}>MOTIVO DA CORREÇÃO</label>
        <input id={`${id}-motivo`} value={motivo} maxLength={300} required placeholder="Ex.: o placar foi anotado trocado" onChange={(e) => { setMotivo(e.target.value); setErro(undefined) }} />
      </div>
      {erro && <p className="erro" role="alert">{erro}</p>}
      <div className="mb">
        <button type="button" className="bt" disabled={ocupado} onClick={aoFechar}>Voltar</button>
        <button type="button" className="bt pri" disabled={ocupado} onClick={corrigir}>{ocupado ? 'Corrigindo…' : 'Corrigir resultado'}</button>
      </div>
    </Janela>
  )
}
