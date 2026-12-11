import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { ArrastarCamada } from './ArrastarCamada'
import type { Ajuste } from './arteDoCartaz.ts'
import { CabecaDoPerfil } from './CabecaDoPerfil'
import { Icone } from './Icone'
import { fundoDe, textoSobre } from './posts.ts'
import { EXEMPLO, PALETA_DA_SQUAD, type CamadaDoKit, type Pecas, type Pronta } from './regrasDosKits.ts'

type Props = {
  pecas: Pecas
  titulo: string
  familiaDoNome: string | null
  /** A camada que a equipe está ajustando: arrastar na prévia a move. */
  mexendo: CamadaDoKit | null
  aoAjustar: (camada: CamadaDoKit, a: Ajuste) => void
}

const NOME_DA_CAMADA: Record<CamadaDoKit, string> = { capa: 'a capa', textura: 'a textura', grafite: 'o grafite' }

/** A textura cobre a página e anda em % da largura nos dois eixos, como no app (o perfil não tem altura fixa). */
function camadaDaTextura(t: Pronta, a: Ajuste): { classe: string; estilo: CSSProperties } {
  const lugar: CSSProperties = { backgroundPosition: `${a.dx}cqw ${a.dy}cqw`, scale: `${a.escala / 100}`, opacity: a.opacidade / 100 }
  if ('chave' in t) return { classe: `ktex tx-${t.chave.toLowerCase()}`, estilo: lugar }
  return { classe: 'ktex tx-arq', estilo: { ...lugar, backgroundImage: t.arquivo.url ? `url("${t.arquivo.url}")` : undefined } }
}

// Esportes de exemplo do perfil da prévia, só para as cores do kit aparecerem nos cartões.
const ESPORTES = [
  ['FUTEVÔLEI', 'BOM', ['Ataque', 'Defesa']],
  ['VÔLEI', 'REGULAR', ['Ponteira', 'Líbero']],
  ['BEACH TENNIS', 'INICIANTE', ['Fundo']],
  ['FUTEBOL', 'INICIANTE', ['Atacante', 'Meia']],
] as const

const imagem = (a: { url: string | null; animada: boolean } | null) => (a && !a.animada ? a.url : null)

/** A prévia do celular: o perfil de exemplo vestindo o kit enquanto a equipe edita. */
export function PreviaDoKit({ pecas, titulo, familiaDoNome, mexendo, aoAjustar }: Props) {
  const [zona, setZona] = useState(true)
  // Cada toque em Tocar efeito é uma nova primeira visita: a chave remonta o efeito do começo.
  const [vez, setVez] = useState(0)
  const [tocando, setTocando] = useState(false)
  const [outra, setOutra] = useState(false)
  const [real, setReal] = useState(false)
  const paleta = pecas.paleta ?? PALETA_DA_SQUAD
  // O fundo do kit é da página inteira, parado atrás do perfil; kit sem fundo fica com o do app.
  const fundo = pecas.fundo ? fundoDe('cor' in pecas.fundo ? pecas.fundo.cor : '', 'degrade' in pecas.fundo ? pecas.fundo.degrade : null) : undefined
  const estilo = { '--k-principal': paleta.principal, '--k-destaque': paleta.destaque, background: fundo } as CSSProperties
  const tex = pecas.textura ? camadaDaTextura(pecas.textura, pecas.ajustes.textura) : null
  const g = pecas.ajustes.grafite
  const mexer = (c: CamadaDoKit) =>
    mexendo === c ? (
      <ArrastarCamada nome={NOME_DA_CAMADA[c]} ajuste={pecas.ajustes[c]} emLargura={c !== 'capa'} aoAjustar={(a) => aoAjustar(c, a)} />
    ) : null
  const efeito = pecas.efeito && tocando ? pecas.efeito : null
  const tocar = () => {
    setVez((v) => v + 1)
    setTocando(true)
  }
  const animadas = [pecas.moldura?.animada && 'MOLDURA', pecas.selo?.animada && 'SELO'].filter(Boolean)

  return (
    <section className={zona && !real ? 'kprev zs' : 'kprev'} aria-label="Prévia no perfil">
      <small className="kprev-r">PRÉVIA NO PERFIL</small>
      <div className="kcel" style={estilo}>
        <div className="kpag" aria-hidden="true">
          {tex && <div className={tex.classe} style={tex.estilo} />}
          {pecas.grafite && (
            <div className="kgraf" style={{ translate: `${g.dx}cqw ${g.dy}cqw`, scale: `${g.escala / 100}`, opacity: g.opacidade / 100 }}>
              {Array.from({ length: 6 }, () => EXEMPLO.nome).join(' ')}
            </div>
          )}
        </div>
        <div className="kcel-rolo">
        {/* Na visualização real, a capa é cortada como o app corta: a altura do topo segue o conteúdo do topo. */}
        <div className={real ? 'kcab-corte' : undefined} style={real ? ({ '--corte': outra ? CORTE_DE_OUTRA : CORTE_DO_DONO } as CSSProperties) : undefined}>
        <CabecaDoPerfil
          capaUrl={pecas.capa?.url ?? null}
          capaAnimada={pecas.capa?.animada}
          ajusteDaCapa={pecas.capa ? pecas.ajustes.capa : undefined}
          capaPadrao={pecas.paleta !== null}
          molduraUrl={imagem(pecas.moldura)}
          seloUrl={imagem(pecas.selo)}
          principal={paleta.principal}
          sobre={mexer('capa')}
        >
          <b className="kcab-nome" style={familiaDoNome ? { fontFamily: `"${familiaDoNome}", var(--font-grito)` } : undefined}>
            {EXEMPLO.nome}
          </b>
          <span className="kcab-tit" style={familiaDoNome ? { fontFamily: `"${familiaDoNome}", var(--font-grito)` } : undefined}>
            1º LUGAR · {(titulo.trim() || 'TÍTULO DO CAMPEONATO').toUpperCase()}
          </span>
          <span className="kcab-arroba">{EXEMPLO.arroba}</span>
          {zona && !real && (
            <>
              <i className="kz kz0">PODE SER CORTADO</i>
              <i className="kz kz1">BARRA DO APP</i>
              <i className="kz kz2">FOTO</i>
              <i className="kz kz3">NOME, TÍTULO E @</i>
              <i className="kz kz4">PODE SER CORTADO</i>
            </>
          )}
          {real && !outra && <span className="kr-editar kcab-editar">Editar perfil</span>}
          {animadas.length > 0 && <span className="kcab-anim baixo">{animadas.join(' E ')} ANIMADA</span>}
        </CabecaDoPerfil>
        </div>
        {real ? <CorpoReal titulo={titulo} outra={outra} principal={paleta.principal} /> : (
        <div className="kcel-corpo">
          <p className="kbio">Areia, pôr do sol e dupla fixa no Posto 4</p>
          <div className="kesps">
            {ESPORTES.map(([nome, nivel, posicoes]) => (
              <div key={nome} className="kesp">
                <span className="l1"><b>{nome}</b><em>{nivel}</em></span>
                <span className="pos">{posicoes.map((p) => <i key={p}>{p}</i>)}</span>
              </div>
            ))}
          </div>
          <div className="kbts">
            <span>{outra ? 'Seguir' : 'Editar perfil'}</span>
            <span>{outra ? 'Chamar para jogar' : 'Compartilhar perfil'}</span>
          </div>
          <div className="kvit"><small>VITRINE</small><b>{(titulo.trim() || 'Título').toUpperCase()}</b></div>
        </div>
        )}
        </div>
        {mexer('textura')}
        {mexer('grafite')}
        {/* Como no app: o efeito cobre a tela inteira, por cima do perfil. */}
        {efeito && <EfeitoDeChegada key={vez} efeito={efeito} aoAcabar={() => setTocando(false)} />}
      </div>
      <div className="tg2">
        <button type="button" className="so-largo" aria-pressed={zona && !real} onClick={() => setZona(!zona)} disabled={real}>Zona segura</button>
        <button type="button" onClick={tocar} disabled={!pecas.efeito}>Tocar efeito</button>
        <button type="button" aria-pressed={outra} onClick={() => setOutra(!outra)}>Visto por outra pessoa</button>
        <button type="button" aria-pressed={real} onClick={() => setReal(!real)}>Visualização real</button>
      </div>
    </section>
  )
}

/**
 * O efeito de chegada na tela inteira, como no app: toca uma vez e some, ou some num clique. O Lottie é
 * baixado só aqui (import sob demanda), para o painel não carregar o tocador sem precisar.
 */
function EfeitoDeChegada({ efeito, aoAcabar }: { efeito: Pronta; aoAcabar: () => void }) {
  const caixa = useRef<HTMLDivElement>(null)
  const [falhou, setFalhou] = useState(false)
  const url = 'arquivo' in efeito ? efeito.arquivo.url : null
  const fim = useRef(aoAcabar)
  useEffect(() => {
    fim.current = aoAcabar
  })

  useEffect(() => {
    // Os prontos são CSS: sem animação no sistema eles não terminam sozinhos, então somem no tempo do efeito.
    if (!url) {
      const t = setTimeout(() => fim.current(), 4200)
      return () => clearTimeout(t)
    }
    let vivo = true
    let animacao: { destroy: () => void } | null = null
    import('lottie-web/build/player/lottie_light')
      .then(({ default: lottie }) => {
        if (!vivo || !caixa.current) return
        const a = lottie.loadAnimation({
          container: caixa.current,
          renderer: 'svg',
          loop: false,
          autoplay: true,
          path: url,
          // Como o BoxFit.cover do app: cobre o topo inteiro e corta o que sobra.
          rendererSettings: { preserveAspectRatio: 'xMidYMid slice' },
        })
        a.addEventListener('complete', () => fim.current())
        a.addEventListener('data_failed', () => setFalhou(true))
        animacao = a
      })
      .catch(() => vivo && setFalhou(true))
    return () => {
      vivo = false
      animacao?.destroy()
    }
  }, [url])

  if ('chave' in efeito) {
    return (
      <div className={`kef kef-${efeito.chave.toLowerCase()}`} onClick={aoAcabar} aria-hidden="true">
        {Array.from({ length: 14 }, (_, i) => (
          <i key={i} style={{ '--i': i } as CSSProperties} />
        ))}
      </div>
    )
  }
  return (
    <div className="kef kef-arq" ref={caixa} onClick={aoAcabar} aria-hidden="true">
      {(falhou || !url) && <span>Não deu para tocar o efeito aqui. Confira o arquivo.</span>}
    </div>
  )
}

/**
 * Quanto o app corta da capa em cima e embaixo, em px da capa de 1080 × 900. No perfil de outra pessoa o topo tem
 * 690 px de altura (medido no Flutter); no da própria pessoa, o botão Editar perfil (40 + 8 de espaço, em 390 de tela)
 * deixa o topo cerca de 133 px mais alto.
 */
const CORTE_DE_OUTRA = 105
const CORTE_DO_DONO = 38

const TITULO_DE_EXEMPLO = 'TÍTULO DO CAMPEONATO'
const ESPORTES_REAIS = ['Futevôlei', 'Vôlei', 'Beach tennis', 'Futebol']
const GRADE = 6

/**
 * O resto do perfil como o app desenha hoje (perfil_page.dart), preenchido com dados de exemplo: Editar perfil, bio,
 * os esportes com o escolhido na cor do kit, os números do esporte, as posições, a vitrine e a grade de posts. O que
 * só o dono vê (Editar perfil, a posição no mês) some em "Visto por outra pessoa".
 */
function CorpoReal({ titulo, outra, principal }: { titulo: string; outra: boolean; principal: string }) {
  return (
    <div className="kcel-corpo kreal">
      {/* O app ainda não mostra seguidores: o número é só de exemplo na prévia. */}
      <p className="kr-seg"><b>1.248</b> seguidores <b>312</b> seguindo</p>
      <p className="kbio">Areia, pôr do sol e dupla fixa no Posto 4. Bora marcar um jogo?</p>
      <div className="kr-chips">
        {ESPORTES_REAIS.map((e, i) => (
          <span key={e} className={i === 0 ? 'on' : undefined} style={i === 0 ? { color: textoSobre(principal) } : undefined}>{e}</span>
        ))}
      </div>
      <div className="kr-nums">
        {!outra && <span><b className="am">3<small>º</small></b>no mês</span>}
        <span><b>42</b>partidas</span>
        <span><b className="tag">BOM</b>nível</span>
      </div>
      <p className="kr-pos">Ataque e defesa</p>
      <div className="kr-vit">
        <small>VITRINE</small>
        <div className="kr-tit">
          <i>NO PERFIL</i>
          <Icone nome="trofeu" />
          <b>{(titulo.trim() || TITULO_DE_EXEMPLO).toUpperCase()}</b>
          <em>Campeonato · Dez 26</em>
        </div>
      </div>
      <div className="kr-abas"><span className="on">Posts</span><span>Jogos</span></div>
      <div className="kr-grade">{Array.from({ length: GRADE }, (_, i) => <i key={i} />)}</div>
    </div>
  )
}
