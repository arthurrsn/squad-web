import { useState, type FormEvent } from 'react'
import { encerrarSuspensao, liberarEmail, tirarDaEquipe, tirarDonoDeQuadra, tornarDonoDeQuadra } from './api.ts'
import { quem, type Ficha } from './regrasDaConta.ts'
import { erroDaTela } from './erros.ts'
import { Janela } from './Janela'

type Acao = 'encerrar' | 'dono' | 'semDono' | 'liberar' | 'tirar'

type Props = { acao: Acao; ficha: Ficha; aoFechar: () => void; aoConcluir: (feito: string) => void }

const PORQUE_MAX = 500

type Texto = { titulo: string; corpo: string; botao: string; enviando: string; feito: string; porque?: string; perigo?: boolean }

function textos(acao: Acao, alvo: string): Texto {
  switch (acao) {
    case 'encerrar':
      return {
        titulo: `Encerrar a suspensão de ${alvo}?`,
        corpo: 'A conta volta a entrar no app agora. A suspensão continua no histórico.',
        botao: 'Encerrar a suspensão',
        enviando: 'Encerrando…',
        feito: 'Suspensão encerrada.',
      }
    case 'dono':
      return {
        titulo: `Tornar ${alvo} dono de quadra?`,
        corpo:
          'A conta passa a entrar no painel do dono de quadra para cadastrar quadras e horários, e a pessoa recebe um ' +
          'e-mail avisando. Conta da equipe (membro ou administrador) não vira dono.',
        botao: 'Tornar dono de quadra',
        enviando: 'Mudando…',
        feito: 'A conta agora é de dono de quadra.',
      }
    case 'semDono':
      return {
        titulo: `Tirar ${alvo} de dono de quadra?`,
        corpo:
          'A conta volta a ser comum: perde o painel do dono de quadra. Os locais e as reservas que ela já tem ' +
          'continuam no app. A mudança fica no histórico com o porquê.',
        botao: 'Tirar de dono de quadra',
        enviando: 'Mudando…',
        feito: 'A conta voltou a ser comum.',
        porque: 'POR QUÊ',
        perigo: true,
      }
    case 'liberar':
      return {
        titulo: 'Liberar o e-mail da conta banida?',
        corpo:
          'A conta não volta: os dados saíram com o banimento. Só o e-mail fica livre para um cadastro novo. Ninguém ' +
          'recebe e-mail, e a liberação fica no histórico com o porquê.',
        botao: 'Liberar e-mail',
        enviando: 'Liberando…',
        feito: 'E-mail liberado para um cadastro novo.',
        porque: 'POR QUE LIBERAR',
      }
    case 'tirar':
      return {
        titulo: `Tirar ${alvo} da equipe?`,
        corpo:
          'A conta volta a ser de jogador: a sessão no painel cai na hora e o que ela fez continua no histórico. A ' +
          'pessoa recebe um e-mail avisando.',
        botao: 'Tirar da equipe',
        enviando: 'Tirando…',
        feito: 'A conta saiu da equipe.',
        porque: 'POR QUÊ',
        perigo: true,
      }
  }
}

/** As confirmações simples da ficha: encerrar a suspensão, dono de quadra, liberar e-mail e tirar da equipe. */
export function JanelaDaConta({ acao, ficha, aoFechar, aoConcluir }: Props) {
  const [porque, setPorque] = useState('')
  const [erro, setErro] = useState<string>()
  const [erroDoPorque, setErroDoPorque] = useState<string>()
  const [enviando, setEnviando] = useState(false)
  const t = textos(acao, quem(ficha.arroba))

  async function enviar(e: FormEvent) {
    e.preventDefault()
    setErro(undefined)
    setErroDoPorque(undefined)
    if (t.porque && !porque.trim()) {
      setErroDoPorque('Escreva o porquê: fica no histórico.')
      return
    }
    setEnviando(true)
    try {
      if (acao === 'encerrar') await encerrarSuspensao(ficha.userId)
      else if (acao === 'dono') await tornarDonoDeQuadra(ficha.userId)
      else if (acao === 'semDono') await tirarDonoDeQuadra(ficha.userId, porque.trim())
      else if (acao === 'liberar') await liberarEmail(ficha.userId, porque.trim())
      else await tirarDaEquipe(ficha.userId, porque.trim())
      aoConcluir(t.feito)
    } catch (err) {
      setErro(erroDaTela(err))
      setEnviando(false)
    }
  }

  return (
    <Janela titulo={t.titulo} aoFechar={aoFechar} ocupado={enviando}>
      <form onSubmit={enviar} noValidate className="jan-form">
        <p className="mt">{t.corpo}</p>
        {t.porque && (
          <>
            <label className="rotulo" htmlFor="porque">
              {t.porque} <em>FICA NO HISTÓRICO</em>
            </label>
            <textarea
              id="porque"
              value={porque}
              maxLength={PORQUE_MAX}
              onChange={(e) => setPorque(e.target.value)}
              aria-invalid={erroDoPorque ? true : undefined}
              aria-describedby={erroDoPorque ? 'porque-erro' : undefined}
            />
            {erroDoPorque && <p id="porque-erro" className="erro">{erroDoPorque}</p>}
          </>
        )}
        {acao === 'tirar' && (
          <p className="mt">Você não pode tirar a si mesmo. O Dono da Squad nunca sai pelo painel.</p>
        )}
        {erro && <p className="erro" role="alert">{erro}</p>}
        <div className="mb">
          <button type="button" className="bt" onClick={aoFechar} disabled={enviando}>Cancelar</button>
          <button type="submit" className={t.perigo ? 'bt vm pri' : 'bt pri'} disabled={enviando}>
            {enviando ? t.enviando : t.botao}
          </button>
        </div>
      </form>
    </Janela>
  )
}
