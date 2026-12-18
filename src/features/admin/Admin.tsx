import { lazy, Suspense, useEffect, useState } from 'react'
import { navegar, useCaminho } from '../../core/caminho.ts'
import { Link } from '../../core/Link'
import { limparSessao, quandoPerderSessao, tokenDaSessao } from '../../core/sessao.ts'
import { buscarResumo, meuPerfil, sair } from './api.ts'
import { Atendimento } from './Atendimento'
import { ConfiguracaoDaLiga } from './ConfiguracaoDaLiga'
import { ContasSuspeitas } from './ContasSuspeitas'
import { Temporadas } from './Temporadas'
import { PlacarContestado } from './PlacarContestado'
import { Contas } from './Contas'
import { Denuncias } from './Denuncias'
import { Entrar } from './Entrar'
import { erroDaTela } from './erros.ts'
import { esquecerEu, euGuardado, guardarEu, type Eu } from './eu.ts'
import { url } from './ler.ts'
import { Kit } from './Kit'
import { Kits } from './Kits'
import { Lateral } from './Lateral'
import { PostsDaSquad } from './PostsDaSquad'
import { contagemDoMenu, lerResumo, type Resumo } from './resumo.ts'
import { destinoDaVolta, nomeDaTela, rotaDoAdmin, type Rota } from './rotas.ts'
import { VisaoGeral } from './VisaoGeral'
import './admin.css'
import './atendimento.css'

// Os campeonatos são a maior parte do painel e só a equipe abre: vêm sob demanda, fora do pacote da landing.
const Campeonatos = lazy(() => import('./ListaDeCampeonatos').then((m) => ({ default: m.Campeonatos })))
const Campeonato = lazy(() => import('./Campeonato').then((m) => ({ default: m.Campeonato })))

/** A sessão só vale no painel depois do código; sem a marca de que entrou, começa pela entrada. */
function euNaSessao(): Eu | null {
  return tokenDaSessao() !== null ? euGuardado() : null
}

export function Admin() {
  const endereco = useCaminho()
  const rota = rotaDoAdmin(endereco)
  const [eu, setEu] = useState<Eu | null>(euNaSessao)
  const [volta, setVolta] = useState<string | null>(null)
  const [resumo, setResumo] = useState<Resumo>()
  const [erroDoResumo, setErroDoResumo] = useState<string>()
  const [versao, setVersao] = useState(0)
  const [saindo, setSaindo] = useState(false)

  useEffect(
    () =>
      quandoPerderSessao(() => {
        esquecerEu()
        setEu(null)
        setResumo(undefined)
        // A tela onde estava, para voltar depois de entrar de novo.
        const onde = location.pathname + location.search
        setVolta(rotaDoAdmin(onde).tela === 'entrar' ? null : onde)
      }),
    [],
  )

  // Token do app sem a entrada no painel (fechou na hora do código): a sessão não serve aqui.
  useEffect(() => {
    if (!eu && tokenDaSessao() !== null) {
      void sair().catch(() => undefined)
      limparSessao()
    }
  }, [eu])

  useEffect(() => {
    if (eu && rota.tela === 'entrar') navegar(destinoDaVolta(volta), true)
    if (!eu && rota.tela !== 'entrar') navegar('/admin/entrar', true)
  }, [eu, rota.tela, volta])

  // Sessão guardada antes da foto vir no Eu: busca o perfil uma vez e guarda junto (sem foto, fica a inicial).
  const semFotoGuardada = eu !== null && eu.fotoUrl === undefined
  useEffect(() => {
    if (!semFotoGuardada) return
    let vivo = true
    void meuPerfil()
      .then((p) => {
        if (!vivo) return
        setEu((atual) => {
          if (!atual) return atual
          const novo = { ...atual, fotoUrl: url((p as { fotoUrl?: unknown } | null)?.fotoUrl) }
          guardarEu(novo)
          return novo
        })
      })
      .catch(() => undefined)
    return () => {
      vivo = false
    }
  }, [semFotoGuardada])

  // O resumo alimenta os números do menu e a Visão geral: vem uma vez por entrada e de novo depois de cada decisão.
  useEffect(() => {
    if (!eu) return
    const controle = new AbortController()
    buscarResumo(controle.signal)
      .then((corpo) => {
        setResumo(lerResumo(corpo))
        setErroDoResumo(undefined)
      })
      .catch((e: unknown) => {
        if (!controle.signal.aborted) setErroDoResumo(erroDaTela(e))
      })
    return () => controle.abort()
  }, [eu, versao])

  async function encerrar() {
    setSaindo(true)
    await sair().catch(() => undefined)
    limparSessao()
    esquecerEu()
    setVolta(null)
    setResumo(undefined)
    setEu(null)
    setSaindo(false)
  }

  function aoEntrar(novo: Eu) {
    setResumo(undefined)
    setEu(novo)
  }

  if (!eu) return <Entrar voltaPara={volta ? nomeDaTela(volta) : null} aoEntrar={aoEntrar} />

  const ativo = rota.tela === 'outra' ? rota.menu : rota.tela === 'kit' ? 'kits' : rota.tela === 'campeonato' ? 'campeonatos' : rota.tela
  return (
    <div className="adm">
      <Lateral
        ativo={ativo}
        chamados={contagemDoMenu(resumo?.contadores.chamadosEsperando)}
        denuncias={contagemDoMenu(resumo?.contadores.denunciasAbertas)}
        eu={eu}
        saindo={saindo}
        aoSair={() => void encerrar()}
      />
      <main className={rota.tela === 'atendimento' ? 'mn mn-at' : 'mn'}>
        <Suspense fallback={<p className="cx estado" role="status">Carregando…</p>}>
          <Tela
            rota={rota}
            eu={eu}
            resumo={resumo}
            erroDoResumo={erroDoResumo}
            recarregar={() => setVersao((v) => v + 1)}
          />
        </Suspense>
      </main>
    </div>
  )
}

type TelaProps = { rota: Rota; eu: Eu; resumo?: Resumo; erroDoResumo?: string; recarregar: () => void }

function Tela({ rota, eu, resumo, erroDoResumo, recarregar }: TelaProps) {
  switch (rota.tela) {
    case 'inicio':
      return <VisaoGeral eu={eu} resumo={resumo} erro={erroDoResumo} aoTentar={recarregar} />
    case 'denuncias':
      return <Denuncias key={rota.conta ?? ''} conta={rota.conta} pune={eu.podeMexerNaEquipe} aoMudar={recarregar} />
    case 'contas':
      return <Contas key={rota.busca ?? ''} eu={eu} userId={rota.userId} buscaInicial={rota.busca} />
    case 'kits':
      return <Kits />
    case 'kit':
      return <Kit key={rota.id ?? 'novo'} id={rota.id} />
    case 'campeonatos':
      return <Campeonatos key={rota.busca ?? ''} eu={eu} buscaInicial={rota.busca} />
    case 'campeonato':
      return <Campeonato key={rota.id ?? 'novo'} eu={eu} id={rota.id} aba={rota.aba} sub={rota.sub} jogo={rota.jogo} />
    case 'posts-da-squad':
      return <PostsDaSquad aoMudar={recarregar} />
    case 'atendimento':
      return (
        <Atendimento
          eu={eu}
          id={rota.id}
          filtro={{ situacao: rota.situacao, busca: rota.busca, pagina: rota.pagina, responsavel: rota.responsavel, ordem: rota.ordem }}
          aoMudar={recarregar}
        />
      )
    case 'liga-configuracao':
      return <ConfiguracaoDaLiga pode={eu.podeMexerNaEquipe} esporteInicial={rota.esporte} />
    case 'liga-temporadas':
      return <Temporadas key={`${rota.sub}${rota.id ?? ''}`} sub={rota.sub} id={rota.id} pode={eu.podeMexerNaEquipe} />
    case 'liga-suspeitas':
      return <ContasSuspeitas pode={eu.podeMexerNaEquipe} />
    case 'liga-contestacoes':
      return <PlacarContestado pode={eu.podeMexerNaEquipe} />
    case 'entrar':
      return null
    default:
      return (
        <div className="cx vazio-vg">
          <h2>Não encontramos essa página</h2>
          <p>Ela ainda não existe no painel ou o endereço está errado.</p>
          <Link para="/admin" classe="bt">Voltar à Visão geral</Link>
        </div>
      )
  }
}
