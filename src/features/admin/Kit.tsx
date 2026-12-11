import { useEffect, useState, type FormEvent } from 'react'
import { navegar } from '../../core/caminho.ts'
import { Link } from '../../core/Link'
import { buscarFontes, buscarKit, criarKit, duplicarKit, salvarKit } from './api.ts'
import { guardarDegrade } from './coresRecentes.ts'
import { erroDaTela, mensagemDoErro, perdeuOPainel } from './erros.ts'
import { Icone } from './Icone'
import { JanelaDaFonte } from './JanelaDaFonte'
import {
  avisoDeUso, camadasMexiveis, corpoDoKit, errosDoKit, estadoDoContraste, etiquetaDoKit, lerFontes, lerKit, PECAS_VAZIAS,
  type CamadaDoKit, type Fonte, type KitLido, type Pecas,
} from './regrasDosKits.ts'
import { objeto, texto } from './ler.ts'
import { PreviaDoKit } from './PreviaDoKit'
import { SecoesDoKit } from './SecoesDoKit'
import './kits.css'

type Erros = ReturnType<typeof errosDoKit>
const SEM_ERROS: Erros = { campos: {}, geral: null }

/** Carrega cada fonte da biblioteca para o seletor e a prévia mostrarem o nome nela. */
function useFamilias(fontes: Fonte[] | null | undefined): Record<string, string> {
  const [familias, setFamilias] = useState<Record<string, string>>({})
  useEffect(() => {
    let vale = true
    for (const f of fontes ?? []) {
      if (!f.url) continue
      const familia = `KitFonte-${f.id}`
      new FontFace(familia, `url("${f.url}")`)
        .load()
        .then((face) => {
          if (!vale) return
          document.fonts.add(face)
          setFamilias((atual) => ({ ...atual, [f.id]: familia }))
        })
        // Sem a fonte, o nome aparece na fonte da Squad: a prévia continua.
        .catch(() => undefined)
    }
    return () => {
      vale = false
    }
  }, [fontes])
  return familias
}

/** O editor do kit (w14): formulário à esquerda, prévia do perfil à direita (embaixo no celular). */
export function Kit({ id }: { id: string | null }) {
  const [kit, setKit] = useState<KitLido | null | undefined>(id ? undefined : null)
  const [erroAoCarregar, setErroAoCarregar] = useState<string>()
  const [versao, setVersao] = useState(0)
  const [nome, setNome] = useState('')
  const [pecas, setPecas] = useState<Pecas>(PECAS_VAZIAS)
  const [fontes, setFontes] = useState<Fonte[] | null>()
  const [subirFonte, setSubirFonte] = useState(false)
  const [salvando, setSalvando] = useState<'rascunho' | 'kit' | 'duplicar' | null>(null)
  const [erros, setErros] = useState<Erros>(SEM_ERROS)
  const [camada, setCamada] = useState<CamadaDoKit | null>(null)
  const [salvo, setSalvo] = useState<string | null>(null)
  const familias = useFamilias(fontes)

  useEffect(() => {
    if (!id) return
    const controle = new AbortController()
    buscarKit(id, controle.signal)
      .then((corpo) => {
        const lido = lerKit(corpo)
        if (!lido) throw new Error('kit')
        setKit(lido)
        setNome(lido.nome)
        setPecas(lido.pecas)
        setErroAoCarregar(undefined)
      })
      .catch((e: unknown) => {
        if (!controle.signal.aborted) setErroAoCarregar(erroDaTela(e))
      })
    return () => controle.abort()
  }, [id, versao])

  useEffect(() => {
    const controle = new AbortController()
    buscarFontes(controle.signal)
      .then((corpo) => setFontes(lerFontes(corpo)))
      .catch((e: unknown) => {
        if (controle.signal.aborted) return
        perdeuOPainel(e)
        setFontes(null)
      })
    return () => controle.abort()
  }, [])

  function mudar(m: (p: Pecas) => Pecas) {
    setPecas(m)
    setSalvo(null)
  }

  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    const rascunho = (e.nativeEvent as SubmitEvent).submitter?.getAttribute('value') === 'rascunho'
    if (salvando) return
    setSalvando(rascunho ? 'rascunho' : 'kit')
    setErros(SEM_ERROS)
    setSalvo(null)
    try {
      const corpo = corpoDoKit(nome, rascunho, pecas)
      // O degradê do fundo entra nas cores recentes só quando o kit salva (como o da borda do post).
      const degrade = pecas.fundo && 'degrade' in pecas.fundo ? pecas.fundo.degrade : null
      if (!id) {
        const novo = texto(objeto(await criarKit(corpo))?.id)
        if (degrade) guardarDegrade(degrade)
        if (novo) navegar(`/admin/kits/${encodeURIComponent(novo)}`, true)
        return
      }
      const lido = lerKit(await salvarKit(id, corpo))
      if (degrade) guardarDegrade(degrade)
      if (lido) {
        setKit(lido)
        setNome(lido.nome)
        setPecas(lido.pecas)
      }
      setSalvo(rascunho ? 'Rascunho salvo.' : 'Kit salvo.')
    } catch (falha: unknown) {
      if (!perdeuOPainel(falha)) setErros(errosDoKit(falha))
    } finally {
      setSalvando(null)
    }
  }

  async function duplicar() {
    if (!id || salvando) return
    setSalvando('duplicar')
    setErros(SEM_ERROS)
    try {
      const novo = texto(objeto(await duplicarKit(id))?.id)
      if (novo) navegar(`/admin/kits/${encodeURIComponent(novo)}`)
    } catch (falha: unknown) {
      if (!perdeuOPainel(falha)) setErros({ campos: {}, geral: mensagemDoErro(falha) })
    } finally {
      setSalvando(null)
    }
  }

  if (erroAoCarregar) {
    return (
      <div className="cx estado" role="alert">
        <p>{erroAoCarregar}</p>
        <button type="button" className="bt" onClick={() => setVersao((v) => v + 1)}>Tentar de novo</button>
        <Link para="/admin/kits" classe="bt">Voltar aos kits</Link>
      </div>
    )
  }
  if (kit === undefined) return <p className="cx estado" role="status">Carregando o kit…</p>

  const contraste = estadoDoContraste(pecas.capa)
  // A camada em ajuste: a escolhida, se ainda existe no kit; senão a primeira que dá para mexer.
  const mexiveis = camadasMexiveis(pecas)
  const mexendo = camada && mexiveis.includes(camada) ? camada : mexiveis[0] ?? null
  const aviso = kit ? avisoDeUso(kit.usadoPor) : null
  const tag = kit ? etiquetaDoKit(kit.situacao, kit.usadoPor) : null

  return (
    <>
      <div className="top">
        <div>
          <small><Link para="/admin/kits" classe="kvoltar">KITS DE PERFIL</Link> · {kit ? 'EDITAR' : 'NOVO'}</small>
          <h1>{nome.trim() || (kit ? 'Kit sem nome' : 'Novo kit')}</h1>
        </div>
        {kit && (
          <div className="kits-acs">
            {tag && <span className={`tag ${tag.classe}`}>{tag.texto}</span>}
            <button type="button" className="bt" onClick={() => void duplicar()} disabled={salvando !== null}>
              {salvando === 'duplicar' ? 'Duplicando…' : 'Duplicar'}
            </button>
          </div>
        )}
      </div>
      <div className="ked">
        <form className="kform" onSubmit={(e) => void salvar(e)}>
          {aviso && <div className="kav"><Icone nome="olho" /><span>{aviso}</span></div>}
          <label className="rotulo" htmlFor="kit-nome">NOME DO KIT<em>SÓ NO PAINEL</em></label>
          <input
            id="kit-nome"
            className="kin"
            required
            maxLength={60}
            value={nome}
            aria-invalid={erros.campos.nome ? true : undefined}
            aria-describedby="kit-nome-a"
            onChange={(e) => {
              setNome(e.target.value)
              setSalvo(null)
            }}
          />
          <p className="aj" id="kit-nome-a">{erros.campos.nome ?? 'Só a equipe vê. Na coleção da pessoa aparece o nome do campeonato.'}</p>
          <SecoesDoKit
            pecas={pecas}
            mudar={mudar}
            erros={erros.campos}
            fontes={fontes === undefined ? [] : fontes}
            familias={familias}
            aoSubirFonte={() => setSubirFonte(true)}
            mexendo={mexendo}
            aoMexer={setCamada}
          />
          <div className="salvar">
            <span className={contraste.ok ? 'ck' : 'ck ruim'} role="status">
              <Icone nome={contraste.ok ? 'ok' : 'x'} />
              {contraste.texto}
            </span>
            <button type="submit" value="rascunho" className="bt" disabled={salvando !== null}>
              {salvando === 'rascunho' ? 'Salvando…' : 'Salvar rascunho'}
            </button>
            <button type="submit" value="kit" className="bt pri" disabled={salvando !== null || contraste.trava}
              title={contraste.trava ? 'O nome precisa de contraste de 4,5:1 sobre a capa' : undefined}>
              {salvando === 'kit' ? 'Salvando…' : 'Salvar kit'}
            </button>
          </div>
          {erros.geral && <p className="erro kfim" role="alert">{erros.geral}</p>}
          {salvo && <p className="aviso-ok kfim" role="status">{salvo}</p>}
        </form>
        <PreviaDoKit
          pecas={pecas}
          titulo={nome}
          familiaDoNome={pecas.fonteId ? familias[pecas.fonteId] ?? null : null}
          mexendo={mexendo}
          aoAjustar={(c, a) => mudar((p) => ({ ...p, ajustes: { ...p.ajustes, [c]: a } }))}
        />
      </div>
      {subirFonte && (
        <JanelaDaFonte
          aoFechar={() => setSubirFonte(false)}
          aoSubir={(f) => {
            setSubirFonte(false)
            setFontes((atual) => [...(atual ?? []), { id: f.id, nome: f.nome, url: f.url, origem: '', licenca: '', subidaPor: null, subidaEm: null, usadaEm: [] }])
            mudar((p) => ({ ...p, fonteId: f.id }))
            // Recarrega para trazer origem, licença e quem subiu.
            buscarFontes().then((corpo) => setFontes(lerFontes(corpo))).catch(() => undefined)
          }}
        />
      )}
    </>
  )
}
