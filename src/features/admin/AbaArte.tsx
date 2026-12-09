import { useEffect, useId, useRef, useState } from 'react'
import { erroDoCampo } from '../../core/api/erros.ts'
import { salvarArte } from './api.ts'
import {
  aplicarModelo,
  contrasteDoNome,
  CONTRASTE_MINIMO,
  CORES_DA_FITA,
  CORES_DE_FUNDO,
  CORES_PRINCIPAIS,
  corpoDaArte,
  FITA_MAX,
  FUNDOS,
  MODELOS,
  modeloAtual,
  POSICOES,
  SELO,
  textoDoContraste,
  TEXTURAS,
  travaDaArte,
  type Arte,
} from './arteDoCartaz.ts'
import { CampoDeArquivo } from './CampoDeArquivo'
import type { Sujo } from './Campeonato'
import { Cartaz } from './Cartaz'
import { Celular } from './Celular'
import { mensagemDoErro, perdeuOPainel } from './erros.ts'
import { lerFicha, type Ficha } from './fichaDoCampeonato.ts'
import { enviarArte, erroDoEnvio } from './envioDaArte.ts'
import { Icone } from './Icone'
import { Chips, Secao } from './PartesDoForm'
import { SeletorDeCor } from './SeletorDeCor'

type Props = { ficha: Ficha; aoSalvo: (f: Ficha) => void; aoMudarSujo: (s: Sujo) => void }
type Nomes = { arte: string | null; foto: string | null; textura: string | null }

/** Arte e cores (w04): a arte, o fundo do cartaz (quatro modelos para ajustar), textura, cores e fita. */
export function AbaArte({ ficha, aoSalvo, aoMudarSujo }: Props) {
  const id = useId()
  const [inicial, setInicial] = useState<Arte>(ficha.arte)
  const [a, setA] = useState<Arte>(ficha.arte)
  const [nomes, setNomes] = useState<Nomes>({ arte: null, foto: null, textura: null })
  const [salvando, setSalvando] = useState(false)
  const [erro, setErro] = useState<string>()
  const [salvo, setSalvo] = useState(false)
  const [subindoTextura, setSubindoTextura] = useState(false)
  const [erroDaTextura, setErroDaTextura] = useState<string>()
  const mudou = JSON.stringify(corpoDaArte(a)) !== JSON.stringify(corpoDaArte(inicial))
  const contraste = contrasteDoNome(a)
  const trava = travaDaArte(a)

  const mudar = (nova: Arte) => {
    setA(nova)
    setSalvo(false)
    setErro(undefined)
  }

  const salvarRef = useRef<() => Promise<boolean>>(async () => false)
  async function salvar() {
    if (trava) {
      setErro(trava)
      return false
    }
    setSalvando(true)
    setErro(undefined)
    try {
      const nova = lerFicha(await salvarArte(ficha.id, corpoDaArte(a)))
      if (nova) {
        setInicial(nova.arte)
        setA(nova.arte)
        aoSalvo(nova)
      }
      setSalvo(true)
      return true
    } catch (e: unknown) {
      perdeuOPainel(e)
      const campo = ['fundo.fotoChave', 'fundo.escurecer', 'textura.arquivoChave', 'fita', 'corPrincipal', 'corFundo', 'corFita', 'arteChave']
        .map((c) => erroDoCampo(e, c)).find(Boolean)
      setErro(campo ?? mensagemDoErro(e))
      return false
    } finally {
      setSalvando(false)
    }
  }
  useEffect(() => {
    salvarRef.current = salvar
  })

  useEffect(() => {
    aoMudarSujo(mudou ? { oQue: 'a arte e as cores', salvar: () => salvarRef.current() } : null)
  }, [mudou, aoMudarSujo])
  useEffect(() => () => aoMudarSujo(null), [aoMudarSujo])

  async function subirTextura(arquivo: File | undefined) {
    if (!arquivo) return
    setSubindoTextura(true)
    setErroDaTextura(undefined)
    try {
      const e = await enviarArte('CAMPEONATO_TEXTURA', arquivo)
      mudar({ ...a, textura: { tipo: 'ARQUIVO', arquivoChave: e.chave, arquivoUrl: e.url } })
      setNomes((n) => ({ ...n, textura: e.nome }))
    } catch (e: unknown) {
      setErroDaTextura(erroDoEnvio(e))
    } finally {
      setSubindoTextura(false)
    }
  }

  const modelo = modeloAtual(a)
  const texturaAjuda = a.textura.tipo === 'GRAFITE'
    ? 'O nome do campeonato pichado no fundo, apagando antes do título.'
    : 'PNG que se repete, até 200 KB. Fica por cima do fundo e atrás de tudo.'
  return (
    <div className="cp-corpo">
      <form className="pds-form cfm" noValidate onSubmit={(e) => { e.preventDefault(); void salvar() }}>
        <Secao n={1} titulo="Arte do campeonato" lado="Cartaz, taça da chave e post do campeão" />
        <CampoDeArquivo
          uso="CAMPEONATO"
          nome={nomes.arte}
          url={a.arteUrl}
          vazio="Sem arte ainda"
          regra="PNG transparente, até 2 MB. Vira a arte grande do cartaz, a taça da chave e o post do campeão. O perfil de quem ganha usa o kit da aba Prêmio de perfil."
          aoEnviado={(e) => {
            mudar({ ...a, arteChave: e.chave, arteUrl: e.url })
            setNomes((n) => ({ ...n, arte: e.nome }))
          }}
          aoRemover={() => mudar({ ...a, arteChave: null, arteUrl: null })}
        />
        <Chips rotulo="ARTE NO CARTAZ" opcoes={POSICOES.map((p) => ({ valor: p.posicao, rotulo: p.rotulo }))} valor={a.artePosicao} aoMudar={(v) => mudar({ ...a, artePosicao: v })} />

        <Secao n={2} titulo="Fundo do cartaz" lado="Comece por um modelo e ajuste" />
        <div className="ctz-modelos" role="group" aria-label="Modelos de fundo">
          {MODELOS.map((m) => {
            const previa = aplicarModelo(a, m.id)
            return (
              <button key={m.id} type="button" className={modelo === m.id ? 'ctz-mod on' : 'ctz-mod'} aria-pressed={modelo === m.id} onClick={() => mudar(previa)}>
                <span className="ctz-mini" aria-hidden="true">
                  <Cartaz arte={previa} dados={ficha.dados} arteUrl={a.arteUrl} fotoUrl={a.fundo.fotoUrl} texturaUrl={a.textura.arquivoUrl} />
                </span>
                <b>{m.rotulo}</b>
              </button>
            )
          })}
        </div>
        <Chips rotulo="FUNDO" opcoes={FUNDOS.map((f) => ({ valor: f.tipo, rotulo: f.rotulo }))} valor={a.fundo.tipo} aoMudar={(v) => mudar({ ...a, fundo: { ...a.fundo, tipo: v } })} />
        {a.fundo.tipo === 'FOTO' && (
          <>
            <CampoDeArquivo
              uso="CAMPEONATO_FUNDO"
              nome={nomes.foto}
              url={a.fundo.fotoUrl}
              vazio="Suba a foto do local"
              regra="JPG ou PNG, 1080 × 900, até 1 MB. Foto do lugar, sem rosto em destaque e sem marca. A cor principal tinge o alto da foto."
              aoEnviado={(e) => {
                mudar({ ...a, fundo: { ...a.fundo, fotoChave: e.chave, fotoUrl: e.url } })
                setNomes((n) => ({ ...n, foto: e.nome }))
              }}
              aoRemover={() => mudar({ ...a, fundo: { ...a.fundo, fotoChave: null, fotoUrl: null } })}
            />
            <div className="cmp">
              <label className="rot" htmlFor={`${id}-esc`}>ESCURECER A FOTO</label>
              <div className="ctz-esc">
                <input id={`${id}-esc`} type="range" min={0} max={90} step={5} value={a.fundo.escurecer} onChange={(e) => mudar({ ...a, fundo: { ...a.fundo, escurecer: Number(e.target.value) } })} />
                <output htmlFor={`${id}-esc`}>{a.fundo.escurecer}%</output>
              </div>
              <p className="aj">Quanto mais clara a foto, mais escuro precisa. O painel não deixa salvar se o nome perder a leitura.</p>
            </div>
          </>
        )}
        <fieldset className="cmp">
          <legend className="rot">TEXTURA POR CIMA</legend>
          <div className="chs">
            {TEXTURAS.map((t) => (
              <label key={t.tipo} className={a.textura.tipo === t.tipo ? 'on' : undefined}>
                <input type="radio" name={`${id}-tx`} checked={a.textura.tipo === t.tipo} onChange={() => mudar({ ...a, textura: { ...a.textura, tipo: t.tipo } })} />
                {t.rotulo}
              </label>
            ))}
            <label className={a.textura.tipo === 'ARQUIVO' ? 'on' : undefined}>
              <Icone nome="up" /> {subindoTextura ? 'Subindo…' : a.textura.tipo === 'ARQUIVO' ? (nomes.textura ?? 'Textura própria') : 'Subir textura'}
              <input type="file" accept="image/png" disabled={subindoTextura} onChange={(e) => { void subirTextura(e.target.files?.[0]); e.target.value = '' }} />
            </label>
          </div>
          <p className="aj">{texturaAjuda}</p>
          {erroDaTextura && <p className="erro" role="alert">{erroDaTextura}</p>}
        </fieldset>

        <Secao n={3} titulo="Cores" lado="Destaque e fundo do cartaz" />
        <div className="duas-c">
          <SeletorDeCor rotulo="COR PRINCIPAL" atalhos={CORES_PRINCIPAIS} valor={a.corPrincipal} ajuda="Etiquetas, fita, textura e o tom do fundo." aoMudar={(c) => c && mudar({ ...a, corPrincipal: c })} />
          <SeletorDeCor rotulo="COR DE FUNDO" atalhos={CORES_DE_FUNDO} valor={a.corFundo} ajuda="Onde o cartaz termina e começa o conteúdo." aoMudar={(c) => c && mudar({ ...a, corFundo: c })} />
        </div>

        <Secao n={4} titulo="Fita e selo" />
        <div className="duas-c">
          <div className="cmp">
            <label className="rot" htmlFor={`${id}-fita`}>TEXTO DA FITA <em>OPCIONAL</em></label>
            <input id={`${id}-fita`} value={a.fita} maxLength={FITA_MAX} placeholder="VÁRZEA DA AREIA" onChange={(e) => mudar({ ...a, fita: e.target.value })} />
            <p className="aj">Até {FITA_MAX} letras. Sem texto, fica sem fita.</p>
          </div>
          <SeletorDeCor rotulo="COR DA FITA" atalhos={CORES_DA_FITA} valor={a.corFita} ajuda="A faixa inclinada no alto do cartaz." aoMudar={(c) => c && mudar({ ...a, corFita: c })} />
        </div>
        <div className="cmp">
          <label className="rot" htmlFor={`${id}-selo`}>SELO</label>
          <input id={`${id}-selo`} value={SELO} readOnly aria-readonly="true" />
          <p className="aj">Igual em todo campeonato da Squad; não muda.</p>
        </div>

        <div className="pf-pe cp-pe">
          {erro && <p className="erro" role="alert">{erro}</p>}
          <div className="cp-pe-l">
            <span className={contraste >= CONTRASTE_MINIMO ? 'cp-contraste ok' : 'cp-contraste'} role="status">
              <Icone nome={contraste >= CONTRASTE_MINIMO ? 'ok' : 'x'} />
              {contraste >= CONTRASTE_MINIMO
                ? `Nome legível sobre o fundo · contraste ${textoDoContraste(contraste)}`
                : `Nome ilegível sobre o fundo · contraste ${textoDoContraste(contraste)}, precisa de 4,5:1`}
              {mudou && <em className="cp-sujo"> · Alterações não salvas</em>}
              {salvo && !mudou && <em> · Salvo.</em>}
            </span>
            <div className="pf-b">
              <button type="submit" className="bt pri" disabled={salvando || !!trava}>{salvando ? 'Salvando…' : 'Salvar'}</button>
            </div>
          </div>
        </div>
      </form>
      <Celular rotulo="Cartaz no app" legenda="Muda enquanto você mexe.">
        <Cartaz arte={a} dados={ficha.dados} arteUrl={a.arteUrl} fotoUrl={a.fundo.fotoUrl} texturaUrl={a.textura.arquivoUrl} />
      </Celular>
    </div>
  )
}
