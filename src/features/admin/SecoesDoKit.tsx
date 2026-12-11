import { useId, useState, type ReactNode } from 'react'
import { CORES_DE_FUNDO, CORES_PRINCIPAIS, LIMITES, type Ajuste } from './arteDoCartaz.ts'
import { enviarPeca, PecaRecusada } from './envioDePeca.ts'
import { Icone } from './Icone'
import { Chips, Regua } from './PartesDoForm'
import {
  AJUSTE_DO_KIT, EFEITOS, TEXTURAS, camadasMexiveis, trocarCor, type Arquivo, type CamadaDoKit, type Fonte, type Pecas, type Pronta, type Uso,
} from './regrasDosKits.ts'
import { SeletorDeCor } from './SeletorDeCor'
import { diaCurto } from './tempo.ts'

type Props = {
  pecas: Pecas
  mudar: (m: (p: Pecas) => Pecas) => void
  erros: Partial<Record<keyof Pecas, string>>
  fontes: Fonte[] | null
  familias: Record<string, string>
  aoSubirFonte: () => void
  /** A camada que está sendo ajustada (a prévia arrasta a mesma). */
  mexendo: CamadaDoKit | null
  aoMexer: (c: CamadaDoKit) => void
}

const ROTULO_DA_CAMADA: Record<CamadaDoKit, string> = { capa: 'Capa', textura: 'Textura', grafite: 'Grafite' }

const PNG = 'image/png,.png'
const LOTTIE = 'application/json,.json'

/** As cinco seções do editor (w14): cada peça sobe direto ao armazenamento e aparece na prévia na hora. */
export function SecoesDoKit({ pecas, mudar, erros, fontes, familias, aoSubirFonte, mexendo, aoMexer }: Props) {
  const id = useId()
  const mexiveis = camadasMexiveis(pecas)
  const ajustar = (c: CamadaDoKit, a: Ajuste) => mudar((p) => ({ ...p, ajustes: { ...p.ajustes, [c]: a } }))
  const [enviando, setEnviando] = useState<Uso | null>(null)
  const [recusas, setRecusas] = useState<Partial<Record<Uso, string>>>({})

  async function subir(uso: Uso, arquivo: File | undefined, aplicar: (a: Arquivo) => void) {
    if (!arquivo || enviando) return
    setEnviando(uso)
    setRecusas((r) => ({ ...r, [uso]: undefined }))
    try {
      aplicar(await enviarPeca(uso, arquivo))
    } catch (e: unknown) {
      const texto = e instanceof PecaRecusada ? e.message : 'O arquivo não subiu. Tenta de novo.'
      setRecusas((r) => ({ ...r, [uso]: texto }))
    } finally {
      setEnviando(null)
    }
  }

  const botaoDeArquivo = (uso: Uso, aceita: string, rotulo: ReactNode, aplicar: (a: Arquivo) => void, classe = 'bt sm') => (
    <label className={`${classe} arq${enviando ? ' ocupado' : ''}`}>
      {enviando === uso ? 'Subindo…' : rotulo}
      <input type="file" accept={aceita} disabled={enviando !== null} onChange={(e) => {
        void subir(uso, e.target.files?.[0], aplicar)
        e.target.value = ''
      }} />
    </label>
  )

  const aviso = (uso: Uso, campo: keyof Pecas) => {
    const texto = recusas[uso] ?? erros[campo]
    return texto ? <p className="erro" role="alert">{texto}</p> : null
  }

  const fonte = fontes?.find((f) => f.id === pecas.fonteId) ?? null

  return (
    <>
      <Secao n={1} titulo="Capa" ajuda="Fundo do topo do perfil" />
      <div className="up full">
        <Miniatura a={pecas.capa} capa />
        <div className="up-tx">
          <b>{pecas.capa?.nome ?? 'Sem capa: fica a da Squad'}</b>
          <span>JPG ou PNG 1080 × 900 até 1 MB. O modelo mostra o que pode ser cortado, onde ficam a barra do app, a foto e o nome, e a área livre para a arte.</span>
          <div className="up-acs">
            {botaoDeArquivo('KIT_CAPA', 'image/png,image/jpeg,.png,.jpg,.jpeg', <><Icone nome="up" />{pecas.capa ? 'Trocar' : 'Subir capa'}</>, (a) => mudar((p) => ({ ...p, capa: a })))}
            {botaoDeArquivo('KIT_CAPA', LOTTIE, <>Animada <em className="em">Lottie até 300 KB</em></>, (a) => mudar((p) => ({ ...p, capa: a })))}
            {pecas.capa && <button type="button" className="bt sm" onClick={() => mudar((p) => ({ ...p, capa: null }))}>Tirar</button>}
            <a className="bt sm" href="/modelos/modelo-capa-1080x900.png" download>Baixar modelo</a>
          </div>
        </div>
      </div>
      {aviso('KIT_CAPA', 'capa')}

      <Secao n={2} titulo="Moldura e selo" ajuda="PNG transparente ou animação" />
      <div className="duo full">
        <div className="up">
          <Miniatura a={pecas.moldura} />
          <div className="up-tx">
            <b>{pecas.moldura ? `Moldura · ${pecas.moldura.nome ?? 'arquivo'}` : 'Moldura'}</b>
            <span>512 × 512, transparente, com o círculo da foto (366 px no meio) vazado, ou Lottie até 300 KB</span>
            <div className="up-acs">
              {botaoDeArquivo('KIT_MOLDURA', `${PNG},${LOTTIE}`, <><Icone nome="up" />{pecas.moldura ? 'Trocar' : 'Subir'}</>, (a) => mudar((p) => ({ ...p, moldura: a })))}
              {pecas.moldura && <button type="button" className="bt sm" onClick={() => mudar((p) => ({ ...p, moldura: null }))}>Tirar</button>}
              <a className="bt sm" href="/modelos/modelo-moldura-512x512.png" download>Baixar modelo</a>
            </div>
          </div>
        </div>
        <div className="up">
          <Miniatura a={pecas.selo} />
          <div className="up-tx">
            <b>{pecas.selo ? `Selo · ${pecas.selo.nome ?? 'arquivo'}` : 'Selo'}</b>
            <span>256 × 256, transparente, até 150 KB</span>
            <div className="up-acs">
              {botaoDeArquivo('KIT_SELO', PNG, <><Icone nome="up" />{pecas.selo ? 'Trocar' : 'Subir'}</>, (a) => mudar((p) => ({ ...p, selo: a })))}
              {pecas.selo && <button type="button" className="bt sm" onClick={() => mudar((p) => ({ ...p, selo: null }))}>Tirar</button>}
            </div>
          </div>
        </div>
      </div>
      {aviso('KIT_MOLDURA', 'moldura')}
      {aviso('KIT_SELO', 'selo')}

      <Secao n={3} titulo="Fundo, cores e textura" ajuda="A página inteira do perfil" />
      <div className="duo full">
        <SeletorDeCor
          rotulo="FUNDO DA PÁGINA"
          atalhos={CORES_DE_FUNDO}
          valor={pecas.fundo && 'cor' in pecas.fundo ? pecas.fundo.cor : null}
          degrade={pecas.fundo && 'degrade' in pecas.fundo ? pecas.fundo.degrade : null}
          aoMudar={(c) => mudar((p) => ({ ...p, fundo: c ? { cor: c } : null }))}
          aoMudarDegrade={(d) => mudar((p) => ({ ...p, fundo: d ? { degrade: d } : null }))}
          ajuda="Cobre o perfil de cima a baixo e fica parado enquanto a pessoa rola. Sem cor, fica o fundo do app."
          erro={erros.fundo}
        />
        <div className="kcores">
          <SeletorDeCor rotulo="COR PRINCIPAL" atalhos={CORES_PRINCIPAIS} valor={pecas.paleta?.principal ?? null}
            ajuda={`Cards de esporte, botões e bordas.${pecas.paleta ? '' : ' Sem escolher, o verde da Squad.'}`}
            aoMudar={(c) => mudar((p) => ({ ...p, paleta: c ? trocarCor(p.paleta, 'principal', c) : null }))} />
          <SeletorDeCor rotulo="COR DE DESTAQUE" atalhos={CORES_PRINCIPAIS} valor={pecas.paleta?.destaque ?? null}
            ajuda={`Título, nível e detalhes.${pecas.paleta ? '' : ' Sem escolher, o amarelo da Squad.'}`}
            aoMudar={(c) => mudar((p) => ({ ...p, paleta: c ? trocarCor(p.paleta, 'destaque', c) : null }))} />
          {erros.paleta && <p className="erro" role="alert">{erros.paleta}</p>}
        </div>
      </div>
      <span className="rotulo" id="kit-textura">TEXTURA</span>
      <Escolhas
        rotulo="kit-textura"
        nenhuma="Nenhuma"
        prontas={TEXTURAS}
        valor={pecas.textura}
        escolher={(t) => mudar((p) => ({ ...p, textura: t }))}
        upload={botaoDeArquivo('KIT_TEXTURA', PNG, <><Icone nome="up" />Subir textura</>, (a) => mudar((p) => ({ ...p, textura: { arquivo: a } })), 'kch')}
      />
      {aviso('KIT_TEXTURA', 'textura')}
      <span className="rotulo" id="kit-grafite">GRAFITE</span>
      <div className="kchs full" role="group" aria-labelledby="kit-grafite">
        <button type="button" className="kch" aria-pressed={!pecas.grafite} onClick={() => mudar((p) => ({ ...p, grafite: false }))}>Sem grafite</button>
        <button type="button" className="kch" aria-pressed={pecas.grafite} onClick={() => mudar((p) => ({ ...p, grafite: true }))}>Grafite com o nome</button>
      </div>
      <p className="aj">O nome da pessoa repetido em letra grande, inclinado, por cima do fundo.</p>
      {erros.grafite && <p className="erro" role="alert">{erros.grafite}</p>}

      <Secao n={4} titulo="Ajustar no perfil" ajuda="Posição, tamanho e visibilidade" />
      {mexiveis.length === 0 || mexendo === null ? (
        <p className="aj full">Suba a capa ou escolha uma textura ou o grafite para ajustar aqui.</p>
      ) : (
        <div className="ctz-ajuste full">
          {mexiveis.length > 1 && (
            <Chips rotulo="MEXENDO EM" opcoes={mexiveis.map((c) => ({ valor: c, rotulo: ROTULO_DA_CAMADA[c] }))} valor={mexendo} aoMudar={aoMexer} />
          )}
          <p className="aj"><Icone nome="dir" />Arraste na prévia ao lado para mudar a posição. Com a prévia selecionada, as setas movem de 1 em 1%.</p>
          <Regua id={`${id}-tam`} rotulo="TAMANHO" min={LIMITES.escalaMin} max={LIMITES.escalaMax} passo={5} valor={pecas.ajustes[mexendo].escala}
            aoMudar={(v) => ajustar(mexendo, { ...pecas.ajustes[mexendo], escala: v })} />
          <Regua id={`${id}-vis`} rotulo="VISIBILIDADE" min={LIMITES.opacidadeMin} max={100} passo={5} valor={pecas.ajustes[mexendo].opacidade}
            aoMudar={(v) => ajustar(mexendo, { ...pecas.ajustes[mexendo], opacidade: v })} />
          <div className="ctz-ajuste-pe">
            <span className="aj">Posição: {pecas.ajustes[mexendo].dx}% na horizontal, {pecas.ajustes[mexendo].dy}% na vertical.</span>
            <button type="button" className="bt" onClick={() => ajustar(mexendo, AJUSTE_DO_KIT[mexendo])}>Voltar ao padrão</button>
          </div>
        </div>
      )}

      <Secao n={5} titulo="Nome" ajuda="Só o nome e o título usam a fonte do kit" />
      <span className="rotulo" id="kit-fonte">FONTE DO NOME</span>
      <div className="kchs" role="group" aria-labelledby="kit-fonte">
        <button type="button" className="kch grito" aria-pressed={pecas.fonteId === null} onClick={() => mudar((p) => ({ ...p, fonteId: null }))}>
          BIG SHOULDERS · PADRÃO
        </button>
        {fontes?.map((f) => (
          <button key={f.id} type="button" className="kch" aria-pressed={pecas.fonteId === f.id}
            style={familias[f.id] ? { fontFamily: `"${familias[f.id]}", var(--font-display)` } : undefined}
            onClick={() => mudar((p) => ({ ...p, fonteId: f.id }))}>
            {f.nome.toUpperCase()}
          </button>
        ))}
        <button type="button" className="kch" onClick={aoSubirFonte}><Icone nome="mais" />Subir fonte</button>
      </div>
      <p className="aj">
        {fonte
          ? [fonte.nome, fonte.origem, `licença ${fonte.licenca}`, fonte.subidaPor && `subida por ${fonte.subidaPor}${fonte.subidaEm ? ` em ${diaCurto(fonte.subidaEm).toLowerCase()}` : ''}`].filter(Boolean).join(' · ')
          : fontes === null ? 'Não deu pra carregar as fontes; o kit usa a da Squad.' : 'Big Shoulders, a fonte da Squad. Letra que faltar na fonte do kit cai nela.'}
      </p>
      {erros.fonteId && <p className="erro" role="alert">{erros.fonteId}</p>}

      <Secao n={6} titulo="Efeito de chegada" />
      <details className="ctz-tuto full">
        <summary><span className="ktuto-i" aria-hidden="true">i</span>Como fazer um efeito de chegada que funciona</summary>
        <div className="ctz-tuto-c">
          <ol>
            <li><b>Lottie, não vídeo.</b> Anime no After Effects e exporte com o Bodymovin, ou monte no LottieFiles. O arquivo é um .json de até 300 KB.</li>
            <li><b>Na medida da tela.</b> Desenhe em 1080 × 1920, em pé. O efeito cobre a tela inteira do perfil, por cima de tudo, e corta as sobras nos celulares mais compridos ou mais largos.</li>
            <li><b>Fundo transparente.</b> Chama subindo do pé da tela, confete caindo, brilho vindo dos cantos. Passa pelo perfil e termina vazio: a pessoa precisa se ver.</li>
            <li><b>Curto e sem repetir.</b> De 2 a 3 segundos, terminando vazio. Toca uma vez por pessoa que abre o perfil e some num toque.</li>
            <li><b>Só formas.</b> Imagem dentro do Lottie (PNG embutido ou de fora) e expressão (script) são recusadas: o servidor confere ao salvar.</li>
            <li><b>Confira aqui.</b> Depois de subir, use Tocar efeito na prévia para ver a chegada como na primeira visita, quantas vezes quiser.</li>
          </ol>
        </div>
      </details>
      <Escolhas
        rotulo="kit-efeito-t"
        nenhuma="Nenhum"
        prontas={EFEITOS}
        valor={pecas.efeito}
        escolher={(t) => mudar((p) => ({ ...p, efeito: t }))}
        upload={botaoDeArquivo('KIT_EFEITO', LOTTIE, <><Icone nome="up" />Subir animação</>, (a) => mudar((p) => ({ ...p, efeito: { arquivo: a } })), 'kch')}
      />
      <span className="so-leitor" id="kit-efeito-t">Efeito de chegada</span>
      <p className="aj">Toca só na primeira vez que cada pessoa abre o perfil, some com um toque e não aparece para quem desligou animações no celular.</p>
      {aviso('KIT_EFEITO', 'efeito')}
    </>
  )
}

function Secao({ n, titulo, ajuda }: { n: number; titulo: string; ajuda?: string }) {
  return (
    <div className="sec">
      <span className="n" aria-hidden="true">{n}</span>
      <h2>{titulo}</h2>
      {ajuda && <p>{ajuda}</p>}
    </div>
  )
}

function Miniatura({ a, capa }: { a: Arquivo | null; capa?: boolean }) {
  if (a?.url && !a.animada) return <img className={capa ? 'ar capa' : 'ar xadrez'} src={a.url} alt="" />
  return <span className="ar xadrez" aria-hidden="true">{a?.animada ? 'LOTTIE' : ''}</span>
}

type EscolhasProps = {
  rotulo: string
  nenhuma: string
  prontas: readonly (readonly [string, string])[]
  valor: Pronta | null
  escolher: (p: Pronta | null) => void
  upload: ReactNode
}

function Escolhas({ rotulo, nenhuma, prontas, valor, escolher, upload }: EscolhasProps) {
  const chave = valor && 'chave' in valor ? valor.chave : null
  return (
    <div className="kchs full" role="group" aria-labelledby={rotulo}>
      <button type="button" className="kch" aria-pressed={valor === null} onClick={() => escolher(null)}>{nenhuma}</button>
      {prontas.map(([c, nome]) => (
        <button key={c} type="button" className="kch" aria-pressed={chave === c} onClick={() => escolher({ chave: c })}>{nome}</button>
      ))}
      {valor && 'arquivo' in valor && (
        <button type="button" className="kch" aria-pressed="true">{valor.arquivo.nome ?? 'Arquivo'}</button>
      )}
      {upload}
    </div>
  )
}
