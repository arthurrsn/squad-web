import { useEffect, useState } from 'react'
import { erroDoCampo } from '../../core/api/erros.ts'
import { buscarConfigDaLiga, salvarConfigDaLiga } from './apiDaLiga.ts'
import { Secoes } from './CamposDaLiga'
import { erroDaTela } from './erros.ts'
import { HistoricoDaLiga } from './HistoricoDaLiga'
import { Icone } from './Icone'
import { Janela } from './Janela'
import {
  CAMPOS, corpoDoPut, ESPORTES, errosDeFormato, lerConfig, mudancas, planoDoTexto, porSalvar, primeiraMaiuscula,
  textosDaConfig, type Config, type Digitado, type Esporte,
} from './liga.ts'
import './liga.css'

type Props = { pode: boolean; esporteInicial: string | null }

/** Configuração da Liga (w12): os números da Liga por esporte. Equipe vê; ADMIN e DONO mudam. */
export function ConfiguracaoDaLiga({ pode, esporteInicial }: Props) {
  const [esporte, setEsporte] = useState<Esporte>(ESPORTES.find((e) => e.valor === esporteInicial)?.valor ?? 'FUTEBOL')
  const [travado, setTravado] = useState(false)

  return (
    <>
      <div className="top">
        <div>
          <small>SÓ A EQUIPE · VALE DO PRÓXIMO JOGO EM DIANTE</small>
          <h1>Configuração da Liga</h1>
        </div>
      </div>
      <div className="lg-abas" role="group" aria-label="Esporte">
        {ESPORTES.map((e) => (
          <button
            key={e.valor}
            type="button"
            className={`lg-ab-${e.valor}`}
            aria-pressed={e.valor === esporte}
            disabled={travado && e.valor !== esporte}
            title={travado && e.valor !== esporte ? 'Salve ou descarte as mudanças antes de trocar de esporte.' : undefined}
            onClick={() => setEsporte(e.valor)}
          >
            <i aria-hidden="true" />
            {e.rotulo}
          </button>
        ))}
      </div>
      <Liga key={esporte} esporte={esporte} pode={pode} aoTravar={setTravado} />
    </>
  )
}

type LigaProps = { esporte: Esporte; pode: boolean; aoTravar: (v: boolean) => void }

function Liga({ esporte, pode, aoTravar }: LigaProps) {
  const [config, setConfig] = useState<Config>()
  const [digitado, setDigitado] = useState<Digitado>({})
  const [erroDaTelaCheia, setErroDaTelaCheia] = useState<string>()
  const [versao, setVersao] = useState(0)
  const [erros, setErros] = useState<Record<string, string>>({})
  const [aviso, setAviso] = useState<string>()
  const [confirmando, setConfirmando] = useState(false)
  const [salvando, setSalvando] = useState(false)
  const [salvou, setSalvou] = useState(false)
  const [recarga, setRecarga] = useState(0)

  useEffect(() => {
    const controle = new AbortController()
    buscarConfigDaLiga(esporte, controle.signal)
      .then((corpo) => {
        const lida = lerConfig(corpo)
        if (!lida) {
          setErroDaTelaCheia('Não deu para ler a configuração da Liga. Tente de novo.')
          return
        }
        setConfig(lida)
        setDigitado(textosDaConfig(lida))
        setErroDaTelaCheia(undefined)
      })
      .catch((e: unknown) => {
        if (!controle.signal.aborted) setErroDaTelaCheia(erroDaTela(e))
      })
    return () => controle.abort()
  }, [esporte, versao])

  const n = config ? porSalvar(config, digitado) : 0
  useEffect(() => aoTravar(n > 0 || salvando), [n, salvando, aoTravar])

  function mudar(chave: string, valor: string) {
    setDigitado((d) => ({ ...d, [chave]: valor }))
    setErros((atual) => {
      const resto = { ...atual }
      delete resto[chave]
      return resto
    })
    setAviso(undefined)
    setSalvou(false)
  }

  function descartar() {
    if (!config) return
    setDigitado(textosDaConfig(config))
    setErros({})
    setAviso(undefined)
  }

  function pedirConfirmacao() {
    const deFormato = errosDeFormato(digitado)
    if (Object.keys(deFormato).length > 0) {
      setErros(deFormato)
      setAviso('Não deu para salvar. Confira os campos marcados.')
      return
    }
    setErros({})
    setAviso(undefined)
    setConfirmando(true)
  }

  async function salvar() {
    const plano = planoDoTexto(digitado)
    if (!config || !plano) return
    setSalvando(true)
    setErros({})
    setAviso(undefined)
    try {
      const corpo = await salvarConfigDaLiga(esporte, corpoDoPut(plano, config.idolo))
      const nova = lerConfig(corpo) ?? { ...config, plano }
      setConfig(nova)
      setDigitado(textosDaConfig(nova))
      setSalvou(true)
      setRecarga((r) => r + 1)
    } catch (e) {
      const doServidor: Record<string, string> = {}
      for (const chave of [...Object.keys(CAMPOS), 'fairPlay.escadaDias']) {
        const msg = erroDoCampo(e, chave)
        if (msg) doServidor[chave] = msg
      }
      setErros(doServidor)
      const detalhe = erroDaTela(e)
      setAviso(
        Object.keys(doServidor).length > 0
          ? 'Não deu para salvar. Confira os campos marcados.'
          : `Não deu para salvar. Nada mudou na Liga e as suas mudanças continuam aqui. ${detalhe}`,
      )
    } finally {
      setConfirmando(false)
      setSalvando(false)
    }
  }

  if (erroDaTelaCheia) {
    return (
      <div className="cx estado" role="alert">
        <p className="erro">{erroDaTelaCheia}</p>
        <button type="button" className="bt" onClick={() => { setErroDaTelaCheia(undefined); setVersao((v) => v + 1) }}>
          Tentar de novo
        </button>
      </div>
    )
  }
  if (!config) return <p className="cx estado" role="status">Carregando…</p>

  const lista = mudancas(config, digitado)
  const sujo = n > 0
  const nomeDoEsporte = ESPORTES.find((e) => e.valor === esporte)?.rotulo.toLowerCase() ?? ''
  const comCampoComErro = Object.keys(erros).length > 0

  return (
    <div className="lg-pagina">
      <form
        className="lg-form"
        noValidate
        onSubmit={(e) => {
          e.preventDefault()
          if (pode && sujo && !salvando) pedirConfirmacao()
        }}
      >
        {aviso && (
          <div className="lg-aviso-erro" role="alert">
            <Icone nome="x" />
            <p>{aviso}</p>
            {!comCampoComErro && (
              <button type="button" className="bt sm" onClick={() => void salvar()} disabled={salvando}>
                {salvando ? 'Salvando…' : 'Tentar de novo'}
              </button>
            )}
          </div>
        )}
        {salvou && !sujo && (
          <p className="aviso-ok" role="status">Salvo. Vale do próximo jogo em diante.</p>
        )}
        <Secoes f={{ config, digitado, erros, editavel: pode && !salvando, aoMudar: mudar }} />
        <div className="lg-rodape">
          <p>
            {!pode
              ? 'Só administrador muda a Liga.'
              : sujo
                ? `${lista.length || n} ${(lista.length || n) === 1 ? 'mudança' : 'mudanças'} por salvar`
                : 'Nenhuma mudança por salvar'}
          </p>
          {pode ? (
            <div className="lg-acoes">
              {sujo && <button type="button" className="bt" onClick={descartar} disabled={salvando}>Descartar</button>}
              <button type="submit" className="bt pri" disabled={!sujo || salvando}>Salvar</button>
            </div>
          ) : (
            <span className="bt off" aria-disabled="true"><Icone nome="cadeado" />Salvar é com administrador</span>
          )}
        </div>
      </form>
      <aside className="lg-lado">
        <p className="lg-vale"><Icone nome="olho" /><span>Mudança vale do próximo jogo em diante. Nada do que já fechou é recalculado.</span></p>
        <HistoricoDaLiga esporte={esporte} recarga={recarga} />
      </aside>
      {confirmando && (
        <Janela titulo={`Salvar a Liga do ${nomeDoEsporte}?`} aoFechar={() => setConfirmando(false)} ocupado={salvando}>
          <div className="jan-form">
            <p className="rotulo">O QUE MUDA</p>
            <ul className="lg-muda">
              {lista.map((m) => (
                <li key={m.chave}>
                  <Icone nome="ok" />
                  <span><b>{primeiraMaiuscula(m.rotulo)}:</b> {m.antes} → {m.depois}</span>
                </li>
              ))}
            </ul>
            <p className="lg-vale lg-vale-jan">
              <Icone nome="relogio" />
              <span>
                Vale do próximo jogo em diante: todo placar que fechar depois de salvar já usa os valores novos. Nada do
                que já fechou é recalculado.
              </span>
            </p>
            <div className="mb">
              <button type="button" className="bt" onClick={() => setConfirmando(false)} disabled={salvando}>Voltar</button>
              <button type="button" className="bt pri" onClick={() => void salvar()} disabled={salvando}>
                {salvando ? 'Salvando…' : 'Salvar e valer'}
              </button>
            </div>
          </div>
        </Janela>
      )}
    </div>
  )
}
