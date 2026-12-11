import { useEffect, useRef, useState } from 'react'
import { Link } from '../../core/Link'
import { buscarChamado, resolverChamado } from './api.ts'
import {
  enderecoDoAtendimento,
  lerConversa,
  numeroDoChamado,
  rotuloDoAssunto,
  separadoresDoDia,
  textoDoResponsavel,
  type Conversa as DadosDaConversa,
  type Filtro,
  type Mensagem,
} from './regrasDoChamado.ts'
import { Avatar, BolinhaDaEquipe } from './Avatar'
import { CaixaDeResposta } from './CaixaDeResposta'
import { erroDaTela } from './erros.ts'
import { primeiroNome, type Eu } from './eu.ts'
import { FichaDoChamado } from './FichaDoChamado'
import { Icone } from './Icone'
import { JanelaDeDenuncia, JanelaDePassar, JanelaDoAssunto } from './JanelasDoChamado'
import { haQuantoFrase, horaCurta } from './tempo.ts'

type Props = { id: string; eu: Eu; filtro: Filtro; aoMudar: () => void }

type Janela = 'passar' | 'assunto' | 'denuncia'

/** A conversa do chamado, com as ações da equipe, o campo de resposta e a ficha de quem abriu. */
export function Conversa({ id, eu, filtro, aoMudar }: Props) {
  const [conversa, setConversa] = useState<DadosDaConversa | null>()
  const [erro, setErro] = useState<string>()
  const [versao, setVersao] = useState(0)
  const [janela, setJanela] = useState<Janela>()
  const [aviso, setAviso] = useState<string>()
  const [fichaAberta, setFichaAberta] = useState(false)
  const [resolvendo, setResolvendo] = useState(false)

  // Recarregar mantém a conversa velha na tela até a nova chegar: o campo de resposta não perde o texto.
  useEffect(() => {
    const controle = new AbortController()
    buscarChamado(id, controle.signal)
      .then((corpo) => {
        setConversa(lerConversa(corpo))
        setErro(undefined)
      })
      .catch((e: unknown) => {
        if (!controle.signal.aborted) setErro(erroDaTela(e))
      })
    return () => controle.abort()
  }, [id, versao])

  function recarregar() {
    setVersao((v) => v + 1)
    aoMudar()
  }

  function concluir(texto: string) {
    setJanela(undefined)
    setAviso(texto)
    recarregar()
  }

  async function resolver() {
    setResolvendo(true)
    setAviso(undefined)
    try {
      await resolverChamado(id)
      concluir('Chamado resolvido. A pessoa recebe a novidade no app.')
    } catch (e) {
      setErro(erroDaTela(e))
    } finally {
      setResolvendo(false)
    }
  }

  const voltar = enderecoDoAtendimento(filtro)
  if (conversa === undefined || conversa === null) {
    return (
      <section className="conv" aria-label="Conversa">
        <div className="hd"><Link para={voltar} classe="volta" rotulo="Voltar à lista"><Icone nome="volta" /></Link></div>
        {erro || conversa === null ? (
          <div className="estado" role="alert">
            <p>{erro ?? 'Não deu pra ler esse chamado. Tenta de novo.'}</p>
            <button type="button" className="bt" onClick={() => setVersao((v) => v + 1)}>Tentar de novo</button>
          </div>
        ) : (
          <p className="estado" role="status">Carregando o chamado…</p>
        )}
      </section>
    )
  }

  const { pessoa } = conversa
  const nome = pessoa.nome ?? 'Conta apagada'
  const dono = textoDoResponsavel(conversa.responsavel, eu.userId)
  return (
    <>
      <section className="conv" aria-label={`Chamado ${numeroDoChamado(conversa.numero)}`}>
        <div className="hd">
          <Link para={voltar} classe="volta" rotulo="Voltar à lista"><Icone nome="volta" /></Link>
          <Avatar fotoUrl={pessoa.fotoUrl} nome={pessoa.nome} />
          <div className="quem">
            <button type="button" className="nome" onClick={() => setFichaAberta(true)} aria-label={`${nome}: abrir a ficha`}>
              {nome}
            </button>
            <span>
              {[pessoa.arroba && `@${pessoa.arroba}`, `chamado ${numeroDoChamado(conversa.numero)}`, rotuloDoAssunto(conversa.assunto)]
                .filter(Boolean)
                .join(' · ')}
              {conversa.reaberto && <span className="tag az">REABERTO</span>}
              {conversa.encerrado && <span className="tag">ENCERRADO</span>}
            </span>
          </div>
          <div className="acs">
            <span className={dono?.eu ? 'dono eu grande' : 'dono grande'}>
              {dono ? <BolinhaDaEquipe fotoUrl={dono.fotoUrl} inicial={dono.inicial} /> : <i aria-hidden="true">–</i>}
              {dono?.texto ?? 'Sem responsável'}
              <button type="button" onClick={() => setJanela('passar')}>{dono ? 'Passar' : 'Pegar'}</button>
            </span>
            <button type="button" className="bt sm" onClick={() => setJanela('assunto')}>Mudar assunto</button>
            <button type="button" className="bt sm" onClick={() => setJanela('denuncia')}>
              <Icone nome="bandeira" />Virar denúncia
            </button>
            <button
              type="button"
              className="bt sm"
              onClick={() => void resolver()}
              disabled={resolvendo || conversa.situacao === 'RESOLVIDO'}
            >
              <Icone nome="ok" />{resolvendo ? 'Resolvendo…' : conversa.situacao === 'RESOLVIDO' ? 'Resolvido' : 'Resolver'}
            </button>
          </div>
        </div>
        {aviso && <p className="aviso-ok at-aviso" role="status">{aviso}</p>}
        {erro && <p className="erro at-aviso" role="alert">{erro}</p>}
        <Mensagens conversa={conversa} filtro={filtro} />
        <CaixaDeResposta
          conversa={conversa}
          aoEnviar={(texto) => {
            setAviso(texto)
            recarregar()
          }}
          aoMudar={recarregar}
        />
      </section>
      <FichaDoChamado conversa={conversa} filtro={filtro} aberta={fichaAberta} aoFechar={() => setFichaAberta(false)} />
      {janela === 'passar' && (
        <JanelaDePassar conversa={conversa} eu={eu} aoFechar={() => setJanela(undefined)} aoConcluir={concluir} />
      )}
      {janela === 'assunto' && <JanelaDoAssunto conversa={conversa} aoFechar={() => setJanela(undefined)} aoConcluir={concluir} />}
      {janela === 'denuncia' && (
        <JanelaDeDenuncia conversa={conversa} aoFechar={() => setJanela(undefined)} aoConcluir={concluir} />
      )}
    </>
  )
}

function quemEscreveu(m: Mensagem, nomeDaPessoa: string | null): string {
  const nome = m.de === 'PESSOA' ? primeiroNome(nomeDaPessoa) : primeiroNome(m.autor?.nome ?? null)
  return [horaCurta(m.criadaEm), nome?.toUpperCase()].filter(Boolean).join(' · ')
}

function situacaoNoFim(c: DadosDaConversa, agora: Date): string {
  if (c.encerrado) return 'Encerrado: resolvido há mais de 7 dias'
  if (c.situacao === 'RESOLVIDO') return 'Resolvido. Se a pessoa responder em até 7 dias, o chamado reabre'
  const ha = haQuantoFrase(c.esperandoDesde, agora)
  const quem = c.situacao === 'ESPERANDO_SQUAD' ? 'Esperando a Squad' : 'Esperando a pessoa'
  return ha ? `${quem} ${ha}` : quem
}

function Mensagens({ conversa, filtro }: { conversa: DadosDaConversa; filtro: Filtro }) {
  const caixa = useRef<HTMLDivElement>(null)
  const [agora] = useState(() => new Date())
  const ultima = conversa.mensagens[conversa.mensagens.length - 1]?.id
  const separadores = separadoresDoDia(conversa.mensagens, agora)

  // Abre (e recarrega com mensagem nova) mostrando a última mensagem, sem rolar a página inteira.
  useEffect(() => {
    if (caixa.current) caixa.current.scrollTop = caixa.current.scrollHeight
  }, [ultima])

  return (
    <div className="msgs" ref={caixa}>
      {conversa.anterior && (
        <Link para={enderecoDoAtendimento(filtro, conversa.anterior.id)} classe="nota">
          <Icone nome="volta" />Continua o chamado {numeroDoChamado(conversa.anterior.numero)}
        </Link>
      )}
      {conversa.mensagens.map((m, i) => {
        const separador = separadores[i]
        const classe = m.de === 'PESSOA' ? 'msg ela' : m.de === 'SQUAD' ? 'msg sq' : 'msg int'
        return (
          <div key={m.id} className="msg-g">
            {separador && <span className="dia">{separador}</span>}
            <div className={classe}>
              {m.de === 'NOTA' && <span className="int-t"><Icone nome="nota" />NOTA DA EQUIPE · SÓ A EQUIPE VÊ</span>}
              <p>{m.texto}</p>
              {m.fotoUrls.map((u, n) => (
                <a key={`${n}-${u}`} href={u} target="_blank" rel="noopener noreferrer" className="print">
                  <img src={u} alt={`Imagem ${n + 1} da mensagem`} loading="lazy" />
                </a>
              ))}
              <small>{quemEscreveu(m, conversa.pessoa.nome)}</small>
            </div>
          </div>
        )
      })}
      <p className="nota"><Icone nome="relogio" />{situacaoNoFim(conversa, agora)}</p>
    </div>
  )
}
