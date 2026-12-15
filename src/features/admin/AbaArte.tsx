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
  FORCA_MIN,
  FUNDOS,
  MODELOS,
  modeloAtual,
  POSICOES,
  textoDoContraste,
  TEXTURAS,
  travaDaArte,
  AJUSTE_PADRAO,
  LIMITES,
  type Ajuste,
  type Arte,
  type Camada,
} from './arteDoCartaz.ts'
import { CampoDeArquivo } from './CampoDeArquivo'
import type { Sujo } from './Campeonato'
import { Cartaz } from './Cartaz'
import { Celular } from './Celular'
import { TelaDoApp } from './TelaDoApp'
import { mensagemDoErro, perdeuOPainel } from './erros.ts'
import { lerFicha, type Ficha } from './fichaDoCampeonato.ts'
import { enviarArte, erroDoEnvio } from './envioDaArte.ts'
import { Icone } from './Icone'
import { Chips, Regua, Secao } from './PartesDoForm'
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
  const [camadaEscolhida, setCamadaEscolhida] = useState<Camada>('arte')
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
      const campo = ['fundo.fotoChave', 'fundo.escurecer', 'forcaDaCor', 'textura.arquivoChave', 'fita', 'corPrincipal', 'corDestaque', 'corFundo', 'corFita', 'arteChave']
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

  // As camadas que existem no cartaz agora: só elas aparecem para ajustar.
  const camadas: { camada: Camada; rotulo: string }[] = [
    ...(a.arteUrl && a.artePosicao !== 'NENHUMA' ? [{ camada: 'arte' as const, rotulo: 'Arte' }] : []),
    ...(a.textura.tipo === 'GRAFITE' ? [{ camada: 'grafite' as const, rotulo: 'Grafite' }] : []),
    ...(a.textura.tipo !== 'NENHUMA' && a.textura.tipo !== 'GRAFITE' ? [{ camada: 'textura' as const, rotulo: 'Textura' }] : []),
  ]
  const ajustando = camadas.find((c) => c.camada === camadaEscolhida)?.camada ?? camadas[0]?.camada ?? null
  const ajustar = (c: Camada, ajuste: Ajuste) => mudar({ ...a, ajustes: { ...a.ajustes, [c]: ajuste } })
  const modelo = modeloAtual(a)
  const texturaAjuda = a.textura.tipo === 'GRAFITE'
    ? 'O nome do campeonato pichado no fundo, apagando antes do título.'
    : 'PNG que se repete, até 4 MB. Fica por cima do fundo e atrás de tudo. Tamanho, posição e transparência se ajustam na seção 3.'
  return (
    <div className="cp-corpo">
      <form className="pds-form cfm" noValidate onSubmit={(e) => { e.preventDefault(); void salvar() }}>
        <Secao n={1} titulo="Arte do campeonato" lado="Cartaz, taça da chave e post do campeão" />
        <CampoDeArquivo
          uso="CAMPEONATO"
          nome={nomes.arte}
          url={a.arteUrl}
          vazio="Sem arte ainda"
          regra="PNG transparente, até 4 MB. Vira a arte grande do cartaz, a taça da chave e o post do campeão. O perfil de quem ganha usa o kit da aba Prêmio de perfil."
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
              regra="JPG ou PNG até 4 MB, de qualquer tamanho a partir de 1080 × 900. O painel corta pelo centro na medida do cartaz. Foto do lugar, sem rosto em destaque e sem marca."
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
          <details className="ctz-tuto">
            <summary>Como fazer uma textura que funciona</summary>
            <div className="ctz-tuto-c">
              <div className="ctz-tuto-ex" aria-hidden="true">
                <span className="ladrilho" />
                <span className="repete" />
              </div>
              <ol>
                <li><b>Um ladrilho só, quadrado.</b> 200 × 200 ou 400 × 400 px. O cartaz repete esse quadrado lado a lado e para baixo, como piso.</li>
                <li><b>Sem emenda.</b> O que sai pela borda da direita tem que continuar na borda da esquerda, e o de baixo no de cima. Senão aparece a linha do corte a cada repetição. No Photoshop: Filtro › Outros › Deslocamento; no Photopea é igual, de graça.</li>
                <li><b>Fundo transparente e desenho claro.</b> Linhas, pontos ou rabiscos em branco ou numa cor só, finos. A textura fica por cima do fundo e atrás do nome: se for forte, o nome perde a leitura.</li>
                <li><b>PNG até 4 MB.</b> Exporte em PNG-24 com transparência. Se passar do tamanho, diminua o ladrilho ou use menos cores.</li>
                <li><b>Ajuste aqui.</b> Depois de subir, use a seção 3 para o tamanho, a transparência e arrastar no cartaz ao lado, e confira a leitura com os times embaixo.</li>
              </ol>
            </div>
          </details>
        </fieldset>

        <Secao n={3} titulo="Ajustar no cartaz" lado="Posição, tamanho e transparência" />
        {ajustando === null ? (
          <p className="aj">Suba a arte ou escolha uma textura ou o grafite para ajustar aqui.</p>
        ) : (
          <div className="ctz-ajuste">
            {camadas.length > 1 && (
              <Chips rotulo="MEXENDO EM" opcoes={camadas.map((c) => ({ valor: c.camada, rotulo: c.rotulo }))} valor={ajustando} aoMudar={(v) => setCamadaEscolhida(v)} />
            )}
            <p className="aj"><Icone nome="dir" />Arraste no cartaz ao lado para mudar a posição. Com o cartaz selecionado, as setas movem de 1 em 1%.</p>
            <Regua id={`${id}-tam`} rotulo="TAMANHO" min={LIMITES.escalaMin} max={LIMITES.escalaMax} passo={5} valor={a.ajustes[ajustando].escala} aoMudar={(v) => ajustar(ajustando, { ...a.ajustes[ajustando], escala: v })} />
            <Regua id={`${id}-vis`} rotulo="VISIBILIDADE" min={LIMITES.opacidadeMin} max={100} passo={5} valor={a.ajustes[ajustando].opacidade} aoMudar={(v) => ajustar(ajustando, { ...a.ajustes[ajustando], opacidade: v })} />
            <div className="ctz-ajuste-pe">
              <span className="aj">Posição: {a.ajustes[ajustando].dx}% na horizontal, {a.ajustes[ajustando].dy}% na vertical.</span>
              <button type="button" className="bt" onClick={() => ajustar(ajustando, AJUSTE_PADRAO[ajustando])}>Voltar ao padrão</button>
            </div>
          </div>
        )}

        <Secao n={4} titulo="Cores" lado="Fundo da página e destaque" />
        <div className="duas-c">
          {a.fundo.tipo !== 'LISO' && (
            <SeletorDeCor
              rotulo={a.fundo.tipo === 'FOTO' ? 'TOM DA FOTO' : 'FUNDO · COR DE CIMA'}
              atalhos={CORES_PRINCIPAIS}
              valor={a.corPrincipal}
              ajuda={a.fundo.tipo === 'FOTO' ? 'Tinge o alto da foto.' : 'Onde o degradê começa, no alto da página.'}
              aoMudar={(c) => c && mudar({ ...a, corPrincipal: c })}
            />
          )}
          <SeletorDeCor
            rotulo={a.fundo.tipo === 'LISO' ? 'COR DO FUNDO' : 'FUNDO · COR DE BAIXO'}
            atalhos={CORES_DE_FUNDO}
            valor={a.corFundo}
            ajuda={a.fundo.tipo === 'LISO' ? 'A página inteira nessa cor.' : 'Onde o degradê termina e o resto da página.'}
            aoMudar={(c) => c && mudar({ ...a, corFundo: c })}
          />
          <div className="cmp">
            <label className="rot" htmlFor={`${id}-forca`}>FORÇA DA COR DO FUNDO</label>
            <div className="ctz-esc">
              <input id={`${id}-forca`} type="range" min={FORCA_MIN} max={100} step={5} value={a.forcaDaCor} onChange={(e) => mudar({ ...a, forcaDaCor: Number(e.target.value) })} />
              <output htmlFor={`${id}-forca`}>{a.forcaDaCor}%</output>
            </div>
            <p className="aj">Menos força mistura as cores do fundo com o preto do app: um rosa forte vira um tom escuro e discreto atrás dos times.</p>
          </div>
          <SeletorDeCor rotulo="COR DE DESTAQUE" atalhos={CORES_PRINCIPAIS} valor={a.corDestaque} ajuda="O CAMPEONATO e a etiqueta INSCRIÇÕES ABERTAS. Não depende do fundo." aoMudar={(c) => c && mudar({ ...a, corDestaque: c })} />
        </div>

        <Secao n={5} titulo="Fita" />
        <div className="duas-c">
          <div className="cmp">
            <label className="rot" htmlFor={`${id}-fita`}>TEXTO DA FITA <em>OPCIONAL</em></label>
            <input id={`${id}-fita`} value={a.fita} maxLength={FITA_MAX} placeholder="VÁRZEA DA AREIA" onChange={(e) => mudar({ ...a, fita: e.target.value })} />
            <p className="aj">Até {FITA_MAX} letras. Sem texto, fica sem fita.</p>
          </div>
          <SeletorDeCor rotulo="COR DA FITA" atalhos={CORES_DA_FITA} valor={a.corFita} ajuda="A faixa inclinada no alto do cartaz." aoMudar={(c) => c && mudar({ ...a, corFita: c })} />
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
      <Celular rotulo="Assim aparece no app" legenda="Muda enquanto você mexe. Arraste no cartaz para posicionar; os times são de exemplo, para conferir a leitura.">
        <TelaDoApp
          maxTimes={ficha.dados.maxTimes}
          arte={a}
          fotoUrl={a.fundo.fotoUrl}
          texturaUrl={a.textura.arquivoUrl}
          cartaz={
            <Cartaz
              arte={a}
              dados={ficha.dados}
              arteUrl={a.arteUrl}
              fotoUrl={a.fundo.fotoUrl}
              texturaUrl={a.textura.arquivoUrl}
              mexer={ajustando ? { camada: ajustando, aoAjustar: ajustar } : undefined}
              naPagina
            />
          }
        />
      </Celular>
    </div>
  )
}
