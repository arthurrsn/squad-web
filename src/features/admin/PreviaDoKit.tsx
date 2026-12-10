import { useState, type CSSProperties } from 'react'
import { CabecaDoPerfil } from './CabecaDoPerfil'
import { EXEMPLO, PALETA_DA_SQUAD, type Pecas } from './regrasDosKits.ts'

type Props = { pecas: Pecas; titulo: string; familiaDoNome: string | null }

// Esportes de exemplo do perfil da prévia, só para as cores do kit aparecerem nos cartões.
const ESPORTES = [
  ['FUTEVÔLEI', 'BOM', ['Ataque', 'Defesa']],
  ['VÔLEI', 'REGULAR', ['Ponteira', 'Líbero']],
  ['BEACH TENNIS', 'INICIANTE', ['Fundo']],
  ['FUTEBOL', 'INICIANTE', ['Atacante', 'Meia']],
] as const

const imagem = (a: { url: string | null; animada: boolean } | null) => (a && !a.animada ? a.url : null)

/** A prévia do celular: o perfil de exemplo vestindo o kit enquanto a equipe edita. */
export function PreviaDoKit({ pecas, titulo, familiaDoNome }: Props) {
  const [zona, setZona] = useState(true)
  const [semEfeito, setSemEfeito] = useState(false)
  const [outra, setOutra] = useState(false)
  const paleta = pecas.paleta ?? PALETA_DA_SQUAD
  const estilo = { '--k-principal': paleta.principal, '--k-destaque': paleta.destaque } as CSSProperties
  const efeito = pecas.efeito && !semEfeito ? pecas.efeito : null
  const animadas = [pecas.moldura?.animada && 'MOLDURA', pecas.selo?.animada && 'SELO'].filter(Boolean)

  return (
    <section className={zona ? 'kprev zs' : 'kprev'} aria-label="Prévia no perfil">
      <small className="kprev-r">PRÉVIA NO PERFIL</small>
      <div className="kcel" style={estilo}>
        <CabecaDoPerfil
          capaUrl={pecas.capa?.url ?? null}
          capaAnimada={pecas.capa?.animada}
          molduraUrl={imagem(pecas.moldura)}
          seloUrl={imagem(pecas.selo)}
          textura={pecas.textura}
          principal={paleta.principal}
        >
          <b className="kcab-nome" style={familiaDoNome ? { fontFamily: `"${familiaDoNome}", var(--font-grito)` } : undefined}>
            {EXEMPLO.nome}
          </b>
          <span className="kcab-tit" style={familiaDoNome ? { fontFamily: `"${familiaDoNome}", var(--font-grito)` } : undefined}>
            1º LUGAR · {(titulo.trim() || 'TÍTULO DO CAMPEONATO').toUpperCase()}
          </span>
          <span className="kcab-arroba">{EXEMPLO.arroba}</span>
          {zona && (
            <>
              <i className="kz kz0">PODE SER CORTADO</i>
              <i className="kz kz1">BARRA DO APP</i>
              <i className="kz kz2">FOTO</i>
              <i className="kz kz3">NOME, TÍTULO E @</i>
              <i className="kz kz4">PODE SER CORTADO</i>
            </>
          )}
          {animadas.length > 0 && <span className="kcab-anim baixo">{animadas.join(' E ')} ANIMADA</span>}
        </CabecaDoPerfil>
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
        {efeito && (
          <div className={'chave' in efeito ? `kef kef-${efeito.chave.toLowerCase()}` : 'kef kef-arq'} aria-hidden="true">
            {'chave' in efeito ? (
              Array.from({ length: 14 }, (_, i) => <i key={i} style={{ '--i': i } as CSSProperties} />)
            ) : (
              <span>EFEITO DE CHEGADA · {efeito.arquivo.nome ?? 'animação'} · toca no app</span>
            )}
          </div>
        )}
      </div>
      <div className="tg2">
        <button type="button" className="so-largo" aria-pressed={zona} onClick={() => setZona(!zona)}>Zona segura</button>
        <button type="button" aria-pressed={semEfeito} onClick={() => setSemEfeito(!semEfeito)} disabled={!pecas.efeito}>
          Sem efeito
        </button>
        <button type="button" aria-pressed={outra} onClick={() => setOutra(!outra)}>Visto por outra pessoa</button>
      </div>
    </section>
  )
}
