import { useState, type FormEvent } from 'react'
import { erroDoCampo } from '../../core/api/erros.ts'
import { Link } from '../../core/Link'
import { criarQuadra, editarQuadra, type Esporte, type Local, type Quadra } from './api.ts'
import { Campo } from './Campo'
import { mensagemDoErro } from './erros.ts'
import { lerValor, nomeDoEsporte, tempo, textoDoValor, valorDoTempo } from './formato.ts'
import { daApi, paraApi, problemaDoDia, type GradeDaSemana } from './grade.ts'
import { GradeSemanal } from './GradeSemanal'

const ESPORTES: Esporte[] = ['FUTEBOL', 'VOLEI', 'FUTEVOLEI', 'BEACH_TENNIS']
const MINIMOS = [60, 90, 120]

type Erros = { nome?: string; esportes?: string; duracao?: string; valor?: string; grade?: string; geral?: string }

type Props = { local: Local; quadra?: Quadra; aoSalvar: () => void }

export function QuadraForm({ local, quadra, aoSalvar }: Props) {
  const [nome, setNome] = useState(quadra?.nome ?? '')
  const [esportes, setEsportes] = useState<Esporte[]>(quadra?.esportes ?? [])
  const [minimo, setMinimo] = useState(quadra?.duracaoMinutos ?? 60)
  const [valor, setValor] = useState(quadra?.valorHoraCentavos ? textoDoValor(quadra.valorHoraCentavos) : '')
  const [grade, setGrade] = useState<GradeDaSemana>(() => daApi(quadra?.grade ?? []))
  const [erros, setErros] = useState<Erros>({})
  const [enviando, setEnviando] = useState(false)

  function alternarEsporte(esporte: Esporte, marcado: boolean) {
    setEsportes((atuais) => (marcado ? [...atuais, esporte] : atuais.filter((e) => e !== esporte)))
  }

  async function enviar(e: FormEvent) {
    e.preventDefault()
    const nomeLimpo = nome.trim()
    const valorLido = lerValor(valor)
    const novos: Erros = {}
    if (nomeLimpo.length < 1 || nomeLimpo.length > 25) novos.nome = 'Use de 1 a 25 caracteres.'
    if (esportes.length === 0) novos.esportes = 'Escolha ao menos um esporte.'
    if ('erro' in valorLido) novos.valor = valorLido.erro
    if (grade.some((dia) => problemaDoDia(dia))) novos.grade = 'Corrija os horários marcados em vermelho.'
    setErros(novos)
    if (Object.keys(novos).length > 0 || 'erro' in valorLido) return

    setEnviando(true)
    const dados = {
      nome: nomeLimpo,
      esportes: ESPORTES.filter((esporte) => esportes.includes(esporte)),
      duracaoMinutos: minimo,
      valorHoraCentavos: valorLido.centavos,
      grade: paraApi(grade),
    }
    try {
      if (quadra) await editarQuadra(local.id, quadra.id, dados)
      else await criarQuadra(local.id, dados)
      aoSalvar()
    } catch (err) {
      const doServidor: Erros = {
        nome: erroDoCampo(err, 'nome'),
        esportes: erroDoCampo(err, 'esportes'),
        duracao: erroDoCampo(err, 'duracaoMinutos'),
        valor: erroDoCampo(err, 'valorHoraCentavos'),
        grade: erroDoCampo(err, 'grade'),
      }
      if (!Object.values(doServidor).some(Boolean)) doServidor.geral = mensagemDoErro(err)
      setErros(doServidor)
      setEnviando(false)
    }
  }

  return (
    <div className="ficha">
      <p className="olho">{local.nome}</p>
      <h1>{quadra ? 'Editar quadra' : 'Nova quadra'}</h1>
      <form onSubmit={enviar} noValidate>
        <Campo id="quadra-nome" rotulo="Nome da quadra" placeholder="Quadra 1, Areia, Coberta" valor={nome} aoMudar={setNome} erro={erros.nome} maxLength={25} />
        <fieldset aria-describedby={erros.esportes ? 'quadra-esportes-erro' : undefined}>
          <legend>Esportes</legend>
          <div className="fichas">
          {ESPORTES.map((esporte) => (
            <label key={esporte} className="opcao">
              <input
                type="checkbox"
                checked={esportes.includes(esporte)}
                onChange={(e) => alternarEsporte(esporte, e.target.checked)}
              />
              {nomeDoEsporte(esporte)}
            </label>
          ))}
          </div>
          {erros.esportes && <span id="quadra-esportes-erro" className="erro">{erros.esportes}</span>}
        </fieldset>
        <fieldset aria-describedby="quadra-minimo-ajuda">
          <legend>Tempo mínimo de aluguel</legend>
          <p id="quadra-minimo-ajuda" className="ajuda">Quem aluga escolhe quanto tempo quer, do mínimo até 3h, de meia em meia hora.</p>
          <div className="fichas">
          {MINIMOS.map((minutos) => (
            <label key={minutos} className="opcao">
              <input type="radio" name="minimo" checked={minimo === minutos} onChange={() => setMinimo(minutos)} />
              {tempo(minutos)}
            </label>
          ))}
          </div>
          {erros.duracao && <span className="erro">{erros.duracao}</span>}
        </fieldset>
        <Campo
          id="quadra-valor"
          rotulo="Valor por hora (opcional)"
          valor={valor}
          aoMudar={setValor}
          erro={erros.valor}
          ajuda={contaDoValor(valor)}
          inputMode="decimal"
          placeholder="120,00"
        />
        <GradeSemanal grade={grade} minimo={minimo} aoMudar={setGrade} erro={erros.grade} />
        {quadra && <p className="ajuda">Mudar a grade não cancela as reservas marcadas.</p>}
        {erros.geral && <p className="erro" role="alert">{erros.geral}</p>}
        <div className="acoes">
          <button type="submit" className="bt pri" disabled={enviando}>{enviando ? 'Salvando…' : 'Salvar'}</button>
          <Link para="/painel/locais" classe="bt">Cancelar</Link>
        </div>
      </form>
    </div>
  )
}

/** Mostra ao dono o que o app vai calcular para quem aluga. */
function contaDoValor(valor: string): string {
  const lido = lerValor(valor)
  const conta = 'centavos' in lido && lido.centavos
    ? `1h30 sai por ${valorDoTempo(lido.centavos, 90)} e 2h por ${valorDoTempo(lido.centavos, 120)}. `
    : ''
  return `${conta}O pagamento é combinado direto com a quadra.`
}
