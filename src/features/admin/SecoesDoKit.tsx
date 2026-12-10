import { useState, type ReactNode } from 'react'
import { CampoDeCor } from './CampoDeCor'
import { enviarPeca, PecaRecusada } from './envioDePeca.ts'
import { Icone } from './Icone'
import { EFEITOS, PALETA_DA_SQUAD, TEXTURAS, trocarCor, type Arquivo, type Fonte, type Pecas, type Pronta, type Uso } from './regrasDosKits.ts'
import { diaCurto } from './tempo.ts'

type Props = {
  pecas: Pecas
  mudar: (m: (p: Pecas) => Pecas) => void
  erros: Partial<Record<keyof Pecas, string>>
  fontes: Fonte[] | null
  familias: Record<string, string>
  aoSubirFonte: () => void
}

const PNG = 'image/png,.png'
const LOTTIE = 'application/json,.json'

/** As cinco seções do editor (w14): cada peça sobe direto ao armazenamento e aparece na prévia na hora. */
export function SecoesDoKit({ pecas, mudar, erros, fontes, familias, aoSubirFonte }: Props) {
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
  const paleta = pecas.paleta ?? PALETA_DA_SQUAD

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

      <Secao n={3} titulo="Cores e textura" />
      <div className="duo full">
        <CampoDeCor rotulo="COR PRINCIPAL" ajuda="Cards de esporte, botões e bordas." valor={paleta.principal} padrao={!pecas.paleta}
          aoMudar={(c) => mudar((p) => ({ ...p, paleta: trocarCor(p.paleta, 'principal', c) }))} />
        <CampoDeCor rotulo="COR DE DESTAQUE" ajuda="Título, nível e detalhes." valor={paleta.destaque} padrao={!pecas.paleta}
          aoMudar={(c) => mudar((p) => ({ ...p, paleta: trocarCor(p.paleta, 'destaque', c) }))} />
      </div>
      {pecas.paleta && (
        <button type="button" className="link kvolta" onClick={() => mudar((p) => ({ ...p, paleta: null }))}>Voltar às cores da Squad</button>
      )}
      {erros.paleta && <p className="erro" role="alert">{erros.paleta}</p>}
      <span className="rotulo" id="kit-textura">TEXTURA</span>
      <Escolhas
        rotulo="kit-textura"
        nenhuma="Nenhuma"
        prontas={TEXTURAS}
        valor={pecas.textura}
        escolher={(t) => mudar((p) => ({ ...p, textura: t }))}
        upload={botaoDeArquivo('KIT_TEXTURA', PNG, <><Icone nome="up" />Subir textura</>, (a) => mudar((p) => ({ ...p, textura: { arquivo: a } })), 'ch')}
      />
      {aviso('KIT_TEXTURA', 'textura')}

      <Secao n={4} titulo="Nome" ajuda="Só o nome e o título usam a fonte do kit" />
      <span className="rotulo" id="kit-fonte">FONTE DO NOME</span>
      <div className="kchs" role="group" aria-labelledby="kit-fonte">
        <button type="button" className="ch grito" aria-pressed={pecas.fonteId === null} onClick={() => mudar((p) => ({ ...p, fonteId: null }))}>
          BIG SHOULDERS · PADRÃO
        </button>
        {fontes?.map((f) => (
          <button key={f.id} type="button" className="ch" aria-pressed={pecas.fonteId === f.id}
            style={familias[f.id] ? { fontFamily: `"${familias[f.id]}", var(--font-display)` } : undefined}
            onClick={() => mudar((p) => ({ ...p, fonteId: f.id }))}>
            {f.nome.toUpperCase()}
          </button>
        ))}
        <button type="button" className="ch" onClick={aoSubirFonte}><Icone nome="mais" />Subir fonte</button>
      </div>
      <p className="aj">
        {fonte
          ? [fonte.nome, fonte.origem, `licença ${fonte.licenca}`, fonte.subidaPor && `subida por ${fonte.subidaPor}${fonte.subidaEm ? ` em ${diaCurto(fonte.subidaEm).toLowerCase()}` : ''}`].filter(Boolean).join(' · ')
          : fontes === null ? 'Não deu pra carregar as fontes; o kit usa a da Squad.' : 'Big Shoulders, a fonte da Squad. Letra que faltar na fonte do kit cai nela.'}
      </p>
      {erros.fonteId && <p className="erro" role="alert">{erros.fonteId}</p>}

      <Secao n={5} titulo="Efeito de chegada" />
      <Escolhas
        rotulo="kit-efeito-t"
        nenhuma="Nenhum"
        prontas={EFEITOS}
        valor={pecas.efeito}
        escolher={(t) => mudar((p) => ({ ...p, efeito: t }))}
        upload={botaoDeArquivo('KIT_EFEITO', LOTTIE, <><Icone nome="up" />Subir animação</>, (a) => mudar((p) => ({ ...p, efeito: { arquivo: a } })), 'ch')}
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
      <button type="button" className="ch" aria-pressed={valor === null} onClick={() => escolher(null)}>{nenhuma}</button>
      {prontas.map(([c, nome]) => (
        <button key={c} type="button" className="ch" aria-pressed={chave === c} onClick={() => escolher({ chave: c })}>{nome}</button>
      ))}
      {valor && 'arquivo' in valor && (
        <button type="button" className="ch" aria-pressed="true">{valor.arquivo.nome ?? 'Arquivo'}</button>
      )}
      {upload}
    </div>
  )
}
