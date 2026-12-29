import { useId, useState, type FormEvent, type ReactNode } from 'react'
import { erroDoCampo } from '../../core/api/erros.ts'
import { erroDaTela } from './erros.ts'
import { ESPORTES } from './liga.ts'
import {
  CAMPOS_DA_TEMPORADA, corpoDaTemporada, errosDaTemporada, FINALISTAS_MAX, NOME_MAX, PREMIO_MAX, SIGLA_MAX,
  type Digitado, type Erros, type Modo,
} from './dadosDaTemporada.ts'
import { Icone } from './Icone'

type CampoProps = { rotulo: string; ajuda?: string; erro?: string; id: string; largo?: boolean; children: ReactNode }

function Campo({ rotulo, ajuda, erro, id, largo, children }: CampoProps) {
  return (
    <div className={largo ? 'tp-campo largo' : 'tp-campo'}>
      <label htmlFor={id} className="tp-rot">{rotulo}</label>
      {children}
      {erro ? <p className="erro" id={`${id}-erro`} role="alert">{erro}</p> : ajuda && <p className="tp-aj">{ajuda}</p>}
    </div>
  )
}

type Props = {
  modo: Modo
  inicial: Digitado
  pode: boolean
  rotulo: string
  salvar: (corpo: ReturnType<typeof corpoDaTemporada>) => Promise<void>
  /** Para a tela mostrar "Como fica" enquanto a pessoa digita. */
  aoMudar?: (d: Digitado) => void
  descartar: ReactNode
}

/** Criar e editar a temporada. Depois de aberta só aparecem fim, finalistas e prêmio (o resto o servidor recusa). */
export function FormDaTemporada({ modo, inicial, pode, rotulo, salvar, aoMudar, descartar }: Props) {
  const base = useId()
  const [d, setD] = useState(inicial)
  const [erros, setErros] = useState<Erros>({})
  const [aviso, setAviso] = useState<string>()
  const [enviando, setEnviando] = useState(false)
  const aberta = modo === 'aberta'

  function muda(campo: keyof Digitado, valor: string) {
    const novo = { ...d, [campo]: valor }
    setD(novo)
    aoMudar?.(novo)
  }

  async function enviar(e: FormEvent) {
    e.preventDefault()
    if (enviando || !pode) return
    const achados = errosDaTemporada(d, modo)
    setErros(achados)
    setAviso(undefined)
    if (Object.keys(achados).length > 0) return
    setEnviando(true)
    try {
      await salvar(corpoDaTemporada(d, modo))
    } catch (err) {
      const doServidor: Erros = {}
      for (const c of CAMPOS_DA_TEMPORADA) {
        const m = erroDoCampo(err, c)
        if (m) doServidor[c] = m
      }
      setErros(doServidor)
      setAviso(Object.keys(doServidor).length > 0 ? 'Não deu para salvar. Confira os campos marcados.' : erroDaTela(err))
      setEnviando(false)
    }
  }

  const id = (c: string) => `${base}-${c}`
  const invalido = (c: keyof Digitado) => (erros[c] ? true : undefined)
  const dica = (c: keyof Digitado) => (erros[c] ? `${id(c)}-erro` : undefined)

  return (
    <form className="tp-form" onSubmit={(e) => void enviar(e)} noValidate>
      <fieldset disabled={!pode || enviando} className="tp-fs">
        <legend className="so-leitor">Dados da temporada</legend>
        {!aberta && (
          <div className="tp-par">
            <Campo id={id('nome')} rotulo="NOME" erro={erros.nome} ajuda="Vira a marca de quem jogou: Craque · T1.">
              <input id={id('nome')} className="tp-in" value={d.nome} maxLength={NOME_MAX} placeholder="Temporada 1" autoComplete="off"
                aria-invalid={invalido('nome')} aria-describedby={dica('nome')} onChange={(e) => muda('nome', e.target.value)} />
            </Campo>
            <Campo id={id('sigla')} rotulo="SIGLA" erro={erros.sigla} ajuda="Aparece na marca do perfil.">
              <input id={id('sigla')} className="tp-in" value={d.sigla} maxLength={SIGLA_MAX} placeholder="T1" autoComplete="off"
                aria-invalid={invalido('sigla')} aria-describedby={dica('sigla')} onChange={(e) => muda('sigla', e.target.value)} />
            </Campo>
          </div>
        )}
        {!aberta && (
          <>
            <div className="tp-campo">
              <span className="tp-rot">ESPORTES</span>
              <ul className="tp-esportes" aria-label="Esportes da temporada">
                {ESPORTES.map((e) => <li key={e.valor} className={`tp-esp ${e.valor}`}><i aria-hidden="true" />{e.rotulo}</li>)}
              </ul>
              <p className="tp-aj">Todos os esportes da Liga. Beach tennis não tem Liga.</p>
            </div>
            <div className="tp-campo">
              <span className="tp-rot">ONDE VALE</span>
              <p className="tp-fixo">O app inteiro · todos os esportes da Liga</p>
              <p className="tp-aj">Uma temporada só, sem cidade. A tabela e a final são por esporte.</p>
            </div>
          </>
        )}
        <div className="tp-par">
          {!aberta && (
            <Campo id={id('comecaEm')} rotulo="COMEÇA" erro={erros.comecaEm} ajuda="Abre sozinha nesse dia.">
              <input id={id('comecaEm')} className="tp-in" type="datetime-local" value={d.comecaEm}
                aria-invalid={invalido('comecaEm')} aria-describedby={dica('comecaEm')} onChange={(e) => muda('comecaEm', e.target.value)} />
            </Campo>
          )}
          <Campo id={id('terminaEm')} rotulo="TERMINA" erro={erros.terminaEm} ajuda={aberta ? 'Horário de Brasília.' : '3 meses por padrão.'}>
            <input id={id('terminaEm')} className="tp-in" type="datetime-local" value={d.terminaEm}
              aria-invalid={invalido('terminaEm')} aria-describedby={dica('terminaEm')} onChange={(e) => muda('terminaEm', e.target.value)} />
          </Campo>
        </div>
        <Campo
          id={id('finalistas')} rotulo="FINALISTAS" erro={erros.finalistas}
          ajuda={`São ${d.finalistas || 'N'} vagas por esporte: os Ídolos e, sobrando vaga, os próximos em pontos.${aberta ? ' Muda na hora a linha da final e o "faltam X pontos" de todo mundo.' : ''}`}
        >
          <div className="tp-com-sufixo">
            <input id={id('finalistas')} className="tp-in" type="number" inputMode="numeric" min={1} max={FINALISTAS_MAX} value={d.finalistas}
              aria-invalid={invalido('finalistas')} aria-describedby={dica('finalistas')} onChange={(e) => muda('finalistas', e.target.value)} />
            <span>por esporte</span>
          </div>
        </Campo>
        <Campo id={id('premio')} rotulo="PRÊMIO" erro={erros.premio} ajuda="Texto livre, aparece no app. Nada é pago pelo app." largo>
          <textarea id={id('premio')} className="tp-in" rows={3} value={d.premio} maxLength={PREMIO_MAX}
            aria-invalid={invalido('premio')} aria-describedby={dica('premio')} onChange={(e) => muda('premio', e.target.value)} />
        </Campo>
        {!aberta && (
          <p className="tp-nota" role="note"><Icone nome="cadeado" /> Valor do prêmio e parte jurídica com o Arthur e o advogado antes de abrir.</p>
        )}
      </fieldset>

      {aviso && <p className="erro" role="alert">{aviso}</p>}
      {!pode && <p className="tp-aj">Só ADMIN e DONO mexem nas temporadas. Você vê tudo.</p>}
      <div className="tp-rodape">
        <span className="tp-aj">{aberta ? 'Aberta: só o fim, os finalistas e o prêmio mudam.' : 'Dá para mudar tudo até abrir.'}</span>
        <div className="tp-botoes">
          {descartar}
          <button type="submit" className="bt pri" disabled={!pode || enviando}>{enviando ? 'Salvando…' : rotulo}</button>
        </div>
      </div>
    </form>
  )
}
