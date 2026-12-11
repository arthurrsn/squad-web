import { useEffect, useId, useRef, useState } from 'react'
import { codigoDoErro } from '../../core/api/erros.ts'
import { navegar } from '../../core/caminho.ts'
import perfil from '../../assets/celular-perfil-campeao.webp'
import { buscarKits, liberarPremio, salvarPremio } from './api.ts'
import { CONTRASTE_MINIMO, CORES_DE_FUNDO, CORES_PRINCIPAIS, contrasteDoNome, textoDoContraste } from './arteDoCartaz.ts'
import { CampoDeArquivo } from './CampoDeArquivo'
import type { Sujo } from './Campeonato'
import { CardNaVitrine } from './CardNaVitrine'
import { Celular } from './Celular'
import { erroDaTela, mensagemDoErro, perdeuOPainel } from './erros.ts'
import {
  COLOCACOES_DO_PREMIO,
  corpoDoPremio,
  lerFicha,
  pecasEmTexto,
  type ArteDoCard,
  type CardDaVitrine,
  type Colocacao,
  type EscolhaDoPremio,
  type Ficha,
  type FundoDoCard,
  type Quando,
} from './fichaDoCampeonato.ts'
import { Icone } from './Icone'
import { Janela } from './Janela'
import { Chips, Secao } from './PartesDoForm'
import { SeletorDeCor } from './SeletorDeCor'
import { lerListaDeKits, type ItemDoKit } from './regrasDosKits.ts'

type Props = { ficha: Ficha; aoSalvo: (f: Ficha) => void; aoMudarSujo: (s: Sujo) => void }

const QUANDOS: { valor: Quando; rotulo: string }[] = [
  { valor: 'NA_FINAL', rotulo: 'Na hora em que a final é lançada' },
  { valor: 'DEPOIS_DE_REVISAR', rotulo: 'Só depois que eu revisar' },
]

const ARTES_DO_CARD: { valor: ArteDoCard; rotulo: string }[] = [
  { valor: 'CAMPEONATO', rotulo: 'Arte do campeonato' },
  { valor: 'TROFEU', rotulo: 'Troféu' },
  { valor: 'ARQUIVO', rotulo: 'Outra arte' },
]

const MESES = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez']

/** "Campeonato · Dez 26", com o mês em que termina (a data da entrega fica perto disso). */
function subDoCard(terminaEm: string | null): string {
  const d = terminaEm ? new Date(terminaEm) : null
  return d && !Number.isNaN(d.getTime()) ? `Campeonato · ${MESES[d.getMonth()]} ${String(d.getFullYear() % 100).padStart(2, '0')}` : 'Campeonato'
}

/** Prêmio de perfil (w05): um kit da biblioteca por colocação, o título da vitrine e quando entra. */
export function AbaPremio({ ficha, aoSalvo, aoMudarSujo }: Props) {
  const id = useId()
  const [inicial, setInicial] = useState(ficha.premio)
  const [titulo, setTitulo] = useState(ficha.premio.titulo)
  const [quando, setQuando] = useState<Quando>(ficha.premio.quando)
  const [premios, setPremios] = useState<EscolhaDoPremio[]>(ficha.premio.premios)
  const [card, setCard] = useState<CardDaVitrine>(ficha.premio.vitrine)
  const [comTerceiro, setComTerceiro] = useState(ficha.premio.premios.some((p) => p.colocacao === 'TERCEIRO'))
  const [trocando, setTrocando] = useState<Colocacao | null>(null)
  const [salvando, setSalvando] = useState(false)
  const [liberando, setLiberando] = useState(false)
  const [erro, setErro] = useState<string>()
  const [salvo, setSalvo] = useState<string>()

  const corpo = corpoDoPremio(titulo, quando, premios, card)
  const mudou = JSON.stringify(corpo) !== JSON.stringify(corpoDoPremio(inicial.titulo, inicial.quando, inicial.premios, inicial.vitrine))
  const quantos = mudou ? null : inicial.quantosGanham

  const salvarRef = useRef<() => Promise<boolean>>(async () => false)
  async function salvar() {
    if (!titulo.trim() && premios.some((p) => p.colocacao === 'CAMPEAO')) {
      setErro('Dê o nome do título que vai para a vitrine do campeão.')
      return false
    }
    if (card.arte === 'ARQUIVO' && !card.arteChave) {
      setErro('Suba a arte do card ou escolha outra opção.')
      return false
    }
    setSalvando(true)
    setErro(undefined)
    try {
      const nova = lerFicha(await salvarPremio(ficha.id, corpo))
      if (nova) {
        setInicial(nova.premio)
        setPremios(nova.premio.premios)
        setTitulo(nova.premio.titulo)
        setCard(nova.premio.vitrine)
        setQuando(nova.premio.quando)
        aoSalvo(nova)
      }
      setSalvo('Salvo.')
      return true
    } catch (e: unknown) {
      perdeuOPainel(e)
      setErro(codigoDoErro(e) === 'KIT_INVALIDO' ? 'Um dos kits está em rascunho ou não existe mais. Troque e salve de novo.' : mensagemDoErro(e))
      return false
    } finally {
      setSalvando(false)
    }
  }
  useEffect(() => {
    salvarRef.current = salvar
  })

  useEffect(() => {
    aoMudarSujo(mudou ? { oQue: 'o prêmio de perfil', salvar: () => salvarRef.current() } : null)
  }, [mudou, aoMudarSujo])
  useEffect(() => () => aoMudarSujo(null), [aoMudarSujo])

  function escolher(colocacao: Colocacao, kit: ItemDoKit) {
    setPremios((ps) => [
      ...ps.filter((p) => p.colocacao !== colocacao),
      { colocacao, kitId: kit.id, kitNome: kit.nome, miniaturaUrl: kit.miniaturaUrl, pecas: kit.pecas, quantosGanham: 0 },
    ])
    setTrocando(null)
    setSalvo(undefined)
  }

  function tirar(colocacao: Colocacao) {
    setPremios((ps) => ps.filter((p) => p.colocacao !== colocacao))
    if (colocacao === 'TERCEIRO') setComTerceiro(false)
    setSalvo(undefined)
  }

  async function liberar() {
    setLiberando(true)
    setErro(undefined)
    try {
      const nova = lerFicha(await liberarPremio(ficha.id))
      if (nova) {
        setInicial(nova.premio)
        aoSalvo(nova)
      }
      setSalvo('Prêmio liberado: campeão, vice e 3º já receberam as peças.')
    } catch (e: unknown) {
      perdeuOPainel(e)
      setErro(mensagemDoErro(e))
    } finally {
      setLiberando(false)
    }
  }

  function mudarCard(c: Partial<CardDaVitrine>) {
    setCard((atual) => ({ ...atual, ...c }))
    setSalvo(undefined)
  }

  const cartaz = ficha.arte
  const temFoto = !!cartaz.fundo.fotoUrl
  const corDoCard = card.cor ?? cartaz.corPrincipal
  const fundoDoCard = card.corFundo ?? cartaz.corFundo
  const arteDoCard = card.arte === 'TROFEU' ? null : card.arte === 'ARQUIVO' ? card.arteUrl : cartaz.arteUrl
  const contraste = contrasteDoNome({
    fundo: { ...cartaz.fundo, tipo: card.fundo === 'FOTO' && temFoto ? 'FOTO' : card.fundo === 'LISO' ? 'LISO' : 'DEGRADE' },
    corPrincipal: corDoCard,
    corFundo: fundoDoCard,
  })
  const fundos: { valor: FundoDoCard; rotulo: string }[] = [
    { valor: 'DEGRADE', rotulo: 'Degradê' },
    { valor: 'LISO', rotulo: 'Liso' },
    ...(temFoto || card.fundo === 'FOTO' ? [{ valor: 'FOTO' as const, rotulo: 'Foto do cartaz' }] : []),
  ]

  const linhas = COLOCACOES_DO_PREMIO.filter((c) => c.colocacao !== 'TERCEIRO' || comTerceiro)
  const podeLiberar = inicial.quando === 'DEPOIS_DE_REVISAR' && inicial.finalLancada && !inicial.liberadoEm
  return (
    <div className="cp-corpo">
      <form className="pds-form cfm" noValidate onSubmit={(e) => { e.preventDefault(); void salvar() }}>
        <p className="cp-nota-vd">
          <b>Cada colocação ganha um kit de perfil.</b> As peças entram na coleção de cada pessoa do elenco, e ela veste o
          kit inteiro ou mistura com peças de outros prêmios. Só o campeão ganha título na vitrine.
        </p>
        <Secao n={1} titulo="Quem ganha o quê" lado="Kits vêm da biblioteca" />
        <ul className="pr-l">
          {linhas.map((c) => {
            const p = premios.find((x) => x.colocacao === c.colocacao)
            return (
              <li key={c.colocacao} className="pr-ln">
                <span className="pr-mini">
                  {p?.miniaturaUrl ? <img src={p.miniaturaUrl} alt="" loading="lazy" /> : <Icone nome="coroa" />}
                  <em>{c.curto}</em>
                </span>
                <div className="pr-tx">
                  <b>{p ? p.kitNome : `${c.rotulo}: sem kit`}</b>
                  <span>{p ? pecasEmTexto(p.pecas) : 'Essa colocação não ganha nada até você escolher um kit.'}</span>
                  {p && <span>{p.quantosGanham > 0 ? `${p.quantosGanham} ${p.quantosGanham === 1 ? 'pessoa' : 'pessoas'}` : 'Ninguém ganhou ainda'}{c.colocacao === 'PARTICIPANTE' ? ' · todos os times inscritos' : ''}</span>}
                  {c.colocacao === 'CAMPEAO' ? (
                    <span className="pr-vit"><Icone nome="coroa" /> Título na vitrine: {titulo.trim() || 'sem nome'}</span>
                  ) : (
                    <span className="pr-nao">Não entra na vitrine</span>
                  )}
                </div>
                <div className="pr-b">
                  <button type="button" className="bt sm" onClick={() => setTrocando(c.colocacao)}>{p ? 'Trocar kit' : 'Escolher kit'}</button>
                  {p && <button type="button" className="bt sm" onClick={() => navegar(`/admin/kits/${encodeURIComponent(p.kitId)}`)}>Editar kit</button>}
                  {p && <button type="button" className="bt sm vm" onClick={() => tirar(c.colocacao)}>Tirar</button>}
                </div>
              </li>
            )
          })}
        </ul>
        {!comTerceiro && (
          <button type="button" className="pr-mais" onClick={() => setComTerceiro(true)}>
            <Icone nome="mais" /> Prêmio para o 3º lugar
          </button>
        )}
        <div className="cmp">
          <label className="rot" htmlFor={`${id}-tit`}>NOME DO TÍTULO</label>
          <input id={`${id}-tit`} value={titulo} maxLength={60} placeholder="1º lugar · Campeonato Fuligem 2026" onChange={(e) => { setTitulo(e.target.value); setSalvo(undefined) }} />
          <p className="aj">A linha embaixo do nome de quem é campeão. Só o título vai para a vitrine.</p>
        </div>
        <Secao n={2} titulo="Card na vitrine" lado="Como o título aparece no perfil do campeão" />
        <div className="duas-c">
          <div className="vcard-escolhas">
            <Chips rotulo="ARTE DO CARD" opcoes={ARTES_DO_CARD} valor={card.arte} aoMudar={(v) => mudarCard({ arte: v })} />
            {card.arte === 'CAMPEONATO' && !cartaz.arteUrl && <p className="aj">O campeonato ainda não tem arte: o card mostra o troféu até ela entrar.</p>}
            {card.arte === 'ARQUIVO' && (
              <CampoDeArquivo
                uso="CAMPEONATO_VITRINE"
                nome={null}
                url={card.arteUrl}
                regra="PNG transparente e quadrado, até 4 MB. No card ela tem 48 × 48: desenhe em 192 × 192."
                vazio="Arte só do card"
                aoEnviado={(a) => mudarCard({ arteChave: a.chave, arteUrl: a.url })}
                aoRemover={() => mudarCard({ arte: 'CAMPEONATO', arteChave: null, arteUrl: null })}
              />
            )}
            <Chips rotulo="FUNDO DO CARD" opcoes={fundos} valor={card.fundo} aoMudar={(v) => mudarCard({ fundo: v })} />
            {card.fundo === 'FOTO' && !temFoto && <p className="aj">O cartaz não tem foto de fundo: o card fica em degradê.</p>}
            <SeletorDeCor
              rotulo="COR DO CARD"
              atalhos={CORES_PRINCIPAIS}
              valor={corDoCard}
              ajuda={card.cor ? 'Borda, troféu e a etiqueta NO PERFIL. Toque de novo na cor para voltar à do cartaz.' : 'Borda, troféu e a etiqueta NO PERFIL. Agora: a cor principal do cartaz.'}
              aoMudar={(c) => mudarCard({ cor: c })}
            />
            {card.fundo !== 'FOTO' && (
              <SeletorDeCor
                rotulo="COR DO FUNDO"
                atalhos={CORES_DE_FUNDO}
                valor={fundoDoCard}
                ajuda={card.corFundo ? 'Toque de novo na cor para voltar à do cartaz.' : 'Agora: a cor de fundo do cartaz.'}
                aoMudar={(c) => mudarCard({ corFundo: c })}
              />
            )}
            {contraste < CONTRASTE_MINIMO && (
              <p className="erro" role="status">O nome branco fica com contraste {textoDoContraste(contraste)} nesse fundo. Escureça o fundo para ler bem.</p>
            )}
          </div>
          <div className="vcard-palco" aria-label="Prévia do card na vitrine">
            <small>VITRINE</small>
            <CardNaVitrine
              nome={titulo.trim() || ficha.dados.nome}
              sub={subDoCard(ficha.dados.terminaEm)}
              cor={corDoCard}
              corFundo={fundoDoCard}
              fundo={card.fundo}
              arteUrl={arteDoCard}
              fotoUrl={cartaz.fundo.fotoUrl}
              escurecer={cartaz.fundo.escurecer}
            />
          </div>
        </div>
        <Secao n={3} titulo="Quando entra" />
        <Chips rotulo="QUANDO CAMPEÃO, VICE E 3º GANHAM" opcoes={QUANDOS} valor={quando} aoMudar={(v) => { setQuando(v); setSalvo(undefined) }} />
        <p className="aj">
          Quem jogou ganha quando o campeonato começa. Se o resultado for corrigido, o kit e o título saem de quem ganhou
          errado e vão para quem ganhou de verdade.
        </p>
        {podeLiberar && (
          <div className="cp-liberar">
            <span>A final foi lançada. Confira o resultado e libere o prêmio de campeão, vice e 3º.</span>
            <button type="button" className="bt pri" disabled={liberando || mudou} onClick={() => void liberar()}>{liberando ? 'Liberando…' : 'Liberar o prêmio'}</button>
          </div>
        )}
        <div className="pf-pe cp-pe">
          {erro && <p className="erro" role="alert">{erro}</p>}
          <div className="cp-pe-l">
            <span className={mudou ? 'cp-sujo' : 'aj'} role="status">
              {mudou ? 'Alterações não salvas' : salvo ?? `${quantos ?? 0} ${quantos === 1 ? 'pessoa vai' : 'pessoas vão'} ganhar alguma peça`}
            </span>
            <div className="pf-b">
              <button type="submit" className="bt pri" disabled={salvando || !mudou}>{salvando ? 'Salvando…' : 'Salvar'}</button>
            </div>
          </div>
        </div>
      </form>
      <Celular rotulo="Perfil do campeão" imagem={perfil} alt="O perfil de quem foi campeão, vestido com o kit" legenda="O perfil do campeão aprovado (perfil-app), com o kit vestido." />
      {trocando && (
        <EscolherKit
          colocacao={COLOCACOES_DO_PREMIO.find((c) => c.colocacao === trocando)?.rotulo ?? ''}
          atual={premios.find((p) => p.colocacao === trocando)?.kitId ?? null}
          aoEscolher={(k) => escolher(trocando, k)}
          aoFechar={() => setTrocando(null)}
        />
      )}
    </div>
  )
}

const POR_PAGINA = 12

/** A biblioteca de kits para escolher o da colocação; kit em rascunho não serve (400 KIT_INVALIDO). */
function EscolherKit({ colocacao, atual, aoEscolher, aoFechar }: { colocacao: string; atual: string | null; aoEscolher: (k: ItemDoKit) => void; aoFechar: () => void }) {
  const [busca, setBusca] = useState('')
  const [kits, setKits] = useState<ItemDoKit[] | null>(null)
  const [erro, setErro] = useState<string>()

  useEffect(() => {
    const controle = new AbortController()
    const espera = setTimeout(() => {
      buscarKits(null, busca.trim(), null, 1, POR_PAGINA, controle.signal)
        .then((corpo) => {
          setKits(lerListaDeKits(corpo).itens.filter((k) => k.situacao !== 'RASCUNHO'))
          setErro(undefined)
        })
        .catch((e: unknown) => {
          if (!controle.signal.aborted) setErro(erroDaTela(e))
        })
    }, 250)
    return () => {
      clearTimeout(espera)
      controle.abort()
    }
  }, [busca])

  return (
    <Janela titulo={`Kit do ${colocacao.toLowerCase()}`} aoFechar={aoFechar}>
      <label className="busca">
        <Icone nome="busca" />
        <span className="so-leitor">Buscar kit</span>
        <input type="search" value={busca} maxLength={100} placeholder="Buscar kit pelo nome" onChange={(e) => setBusca(e.target.value)} />
      </label>
      {erro && <p className="erro" role="alert">{erro}</p>}
      {!kits && !erro && <p className="mt" role="status">Carregando a biblioteca…</p>}
      {kits && kits.length === 0 && <p className="mt">Nenhum kit pronto{busca ? ` com “${busca}”` : ''}. Monte um em Kits de perfil.</p>}
      {kits && kits.length > 0 && (
        <ul className="pr-kits">
          {kits.map((k) => (
            <li key={k.id}>
              <button type="button" className={k.id === atual ? 'on' : undefined} aria-pressed={k.id === atual} onClick={() => aoEscolher(k)}>
                <span className="pr-mini">{k.miniaturaUrl ? <img src={k.miniaturaUrl} alt="" loading="lazy" /> : <Icone nome="coroa" />}</span>
                <span className="pr-tx"><b>{k.nome}</b><span>{pecasEmTexto(k.pecas)}</span><span>{k.origem}</span></span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="mb">
        <button type="button" className="bt" onClick={aoFechar}>Voltar</button>
      </div>
    </Janela>
  )
}
