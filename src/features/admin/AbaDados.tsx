import { useEffect, useId, useRef, useState } from 'react'
import { navegar } from '../../core/caminho.ts'
import { codigoDoErro, erroDoCampo } from '../../core/api/erros.ts'
import celular from '../../assets/celular-campeonato-oficial.webp'
import { criarCampeonato, salvarDados } from './api.ts'
import { ESPORTES, nomeDoEsporte } from './campeonatos.ts'
import type { Sujo } from './Campeonato'
import { Celular } from './Celular'
import { mensagemDoErro, perdeuOPainel } from './erros.ts'
import {
  contaDosGrupos,
  corpoDosDados,
  errosDasDatas,
  FORM_NOVO,
  formDosDados,
  FORMATOS,
  lerFicha,
  oQueMudou,
  REGULAMENTO_MAX,
  type Ficha,
  type FormDeDados,
} from './fichaDoCampeonato.ts'
import { Icone } from './Icone'
import { objeto, texto } from './ler.ts'
import { Chips, Secao } from './PartesDoForm'
import { LocalDoCampeonato } from './LocalDoCampeonato'
import { diaEMes } from './tempo.ts'

type Props = { ficha: Ficha | null; aoSalvo: (f: Ficha) => void; aoMudarSujo: (s: Sujo) => void }

type Campo = 'nome' | 'edicao' | 'subtitulo' | 'esporte' | 'local' | 'inscricoesAte' | 'comecaEm' | 'formato' | 'maxTimes' | 'elenco' | 'regulamento'

const CAMPOS_DO_SERVIDOR: [string, Campo][] = [
  ['nome', 'nome'], ['edicao', 'edicao'], ['subtitulo', 'subtitulo'], ['esporte', 'esporte'], ['localNome', 'local'],
  ['endereco', 'local'], ['latitude', 'local'], ['inscricoesAte', 'inscricoesAte'], ['comecaEm', 'comecaEm'],
  ['terminaEm', 'comecaEm'], ['formato', 'formato'], ['maxTimes', 'maxTimes'], ['grupos', 'maxTimes'],
  ['elencoMin', 'elenco'], ['elencoMax', 'elenco'], ['regulamento', 'regulamento'],
]

/** Dados (w03): nome, edição, onde, quando, formato e regulamento. No campeonato novo, salvar cria o rascunho. */
export function AbaDados({ ficha, aoSalvo, aoMudarSujo }: Props) {
  const id = useId()
  const [inicial, setInicial] = useState<FormDeDados>(() => (ficha ? formDosDados(ficha.dados) : FORM_NOVO))
  const [f, setF] = useState<FormDeDados>(inicial)
  const [doServidor, setDoServidor] = useState<Partial<Record<Campo, string>>>({})
  const [geral, setGeral] = useState<string>()
  const [salvando, setSalvando] = useState(false)
  const [salvo, setSalvo] = useState(false)
  const rascunho = !ficha || ficha.situacao === 'RASCUNHO'
  const travado = !!ficha?.dados.sorteadoEm
  const mudou = oQueMudou(inicial, f)

  const mudar = (parte: Partial<FormDeDados>) => {
    setF((x) => ({ ...x, ...parte }))
    setSalvo(false)
    setDoServidor((e) => {
      const limpo = { ...e }
      for (const k of Object.keys(parte)) delete limpo[(k === 'endereco' || k === 'latitude' ? 'local' : k) as Campo]
      return limpo
    })
  }

  // Erros que travam o Salvar (conferidos de novo no servidor) e o que falta para publicar (só aviso no rascunho).
  const datas = errosDasDatas(f, rascunho)
  const faltaDatas = rascunho && ficha ? errosDasDatas(f, false) : {}
  const grupos = f.formato === 'GRUPOS_E_MATA_MATA' ? contaDosGrupos(f.maxTimes, f.tamanhoDoGrupo, f.passam) : { erro: null, texto: '' }
  const locais: Partial<Record<Campo, string>> = {
    nome: f.nome.trim() ? undefined : 'Dê um nome ao campeonato.',
    local: f.endereco.trim() ? undefined : 'Escolha o local.',
    inscricoesAte: datas.inscricoesAte,
    comecaEm: datas.comecaEm,
    maxTimes: grupos.erro ?? (/^\d{1,3}$/.test(f.maxTimes.trim()) ? undefined : 'Informe quantos times.'),
    regulamento: [...f.regulamento].length > REGULAMENTO_MAX ? `Use até ${REGULAMENTO_MAX} letras.` : undefined,
  }
  const erros: Partial<Record<Campo, string>> = { ...faltaDatas, ...Object.fromEntries(Object.entries(locais).filter(([, v]) => v)), ...doServidor }
  const travam = Object.values(locais).filter(Boolean).length + Object.keys(doServidor).length
  const quantosErros = Object.values(erros).filter(Boolean).length

  const salvarRef = useRef<(ficar: boolean) => Promise<boolean>>(async () => false)
  async function salvar(ficar: boolean) {
    if (Object.values(locais).some(Boolean)) {
      setGeral('Arrume os campos em vermelho antes de salvar.')
      return false
    }
    setSalvando(true)
    setGeral(undefined)
    const corpo = corpoDosDados(f, ficha?.dados ?? null)
    try {
      if (!ficha) {
        const novo = texto(objeto(await criarCampeonato(corpo))?.id)
        if (!novo) throw new Error('sem id')
        aoMudarSujo(null)
        if (ficar) navegar(`/admin/campeonatos/${encodeURIComponent(novo)}`, true, true)
        return true
      }
      const nova = lerFicha(await salvarDados(ficha.id, corpo))
      if (nova) {
        const form = formDosDados(nova.dados)
        setInicial(form)
        setF(form)
        aoSalvo(nova)
      }
      setSalvo(true)
      return true
    } catch (e: unknown) {
      perdeuOPainel(e)
      const porCampo: Partial<Record<Campo, string>> = {}
      for (const [campo, nosso] of CAMPOS_DO_SERVIDOR) {
        const m = erroDoCampo(e, campo)
        if (m && !porCampo[nosso]) porCampo[nosso] = m
      }
      setDoServidor(porCampo)
      const codigo = codigoDoErro(e)
      setGeral(codigo === 'JA_SORTEADO' ? 'Depois do sorteio, esporte, formato, times e grupos não mudam.' : Object.keys(porCampo).length > 0 ? undefined : mensagemDoErro(e))
      return false
    } finally {
      setSalvando(false)
    }
  }
  useEffect(() => {
    salvarRef.current = salvar
  })

  const textoDoSujo = mudou.length > 0 ? mudou.join(', ').replace(/, ([^,]*)$/, ' e $1') : null
  useEffect(() => {
    aoMudarSujo(textoDoSujo ? { oQue: textoDoSujo, salvar: () => salvarRef.current(false) } : null)
  }, [textoDoSujo, aoMudarSujo])
  useEffect(() => () => aoMudarSujo(null), [aoMudarSujo])

  const trava = travado && ficha?.dados.sorteadoEm ? <em className="cp-trava"><Icone nome="cadeado" /> TRAVADO DEPOIS DO SORTEIO</em> : null
  const esporteDoTexto = nomeDoEsporte(f.esporte)
  return (
    <div className="cp-corpo">
      <form className="pds-form cfm" noValidate onSubmit={(e) => { e.preventDefault(); void salvar(true) }}>
        <div className="duas-c">
          <Texto id={`${id}-nome`} rotulo="NOME" valor={f.nome} max={60} erro={erros.nome} aoMudar={(v) => mudar({ nome: v })} />
          <Texto
            id={`${id}-ed`}
            rotulo="EDIÇÃO"
            valor={f.edicao}
            max={30}
            erro={erros.edicao}
            ajuda="Preenchida sozinha quando o campeonato vem de Duplicar. Aparece no cartaz."
            placeholder="2ª edição"
            aoMudar={(v) => mudar({ edicao: v })}
          />
        </div>
        <Texto id={`${id}-sub`} rotulo="SUBTÍTULO" valor={f.subtitulo} max={80} erro={erros.subtitulo} ajuda="Aparece embaixo do nome, no cartaz." placeholder="Campeonato · Out 26" aoMudar={(v) => mudar({ subtitulo: v })} />
        <Chips
          rotulo={<>ESPORTE {trava}</>}
          opcoes={ESPORTES.map((e) => ({ valor: e.esporte, rotulo: e.rotulo, cor: e.cor }))}
          valor={f.esporte}
          travado={travado}
          aoMudar={(v) => mudar({ esporte: v })}
          erro={erros.esporte}
        />

        <Secao n={1} titulo="Onde" lado="Define quem vê no Explorar" />
        <LocalDoCampeonato
          valor={{ localNome: f.localNome, endereco: f.endereco, latitude: f.latitude, longitude: f.longitude, quadraId: f.quadraId }}
          esporte={esporteDoTexto}
          raioKm={ficha?.dados.raioKm ?? 15}
          erro={erros.local}
          aoMudar={(l) => mudar(l)}
        />

        <Secao n={2} titulo="Quando" />
        <div className="duas-c">
          <div className="cmp">
            <label className="rot" htmlFor={`${id}-ins`}>INSCRIÇÕES ATÉ</label>
            <input id={`${id}-ins`} type="datetime-local" value={f.inscricoesAte} aria-invalid={erros.inscricoesAte ? true : undefined} onChange={(e) => mudar({ inscricoesAte: e.target.value })} />
            {erros.inscricoesAte ? <p className="erro">{erros.inscricoesAte}</p> : <p className="aj">Fecha nesse dia mesmo sem encher.</p>}
          </div>
          <fieldset className="cmp">
            <legend className="rot">COMEÇA E TERMINA</legend>
            <div className="datas">
              <label><span className="so-leitor">Começa</span><input type="date" value={f.comecaEm} aria-invalid={erros.comecaEm ? true : undefined} onChange={(e) => mudar({ comecaEm: e.target.value })} /></label>
              <label><span className="so-leitor">Termina</span><input type="date" value={f.terminaEm} aria-invalid={erros.comecaEm ? true : undefined} onChange={(e) => mudar({ terminaEm: e.target.value })} /></label>
            </div>
            {erros.comecaEm ? <p className="erro">{erros.comecaEm}</p> : <p className="aj">Tem que ser depois do fim das inscrições.</p>}
          </fieldset>
        </div>

        <Secao n={3} titulo="Formato" lado={travado && ficha?.dados.sorteadoEm ? `O sorteio já foi feito em ${diaEMes(ficha.dados.sorteadoEm)}` : undefined} />
        <Chips
          rotulo={<>FORMATO {trava}</>}
          opcoes={FORMATOS.map((x) => ({ valor: x.formato, rotulo: x.rotulo }))}
          valor={f.formato}
          travado={travado}
          aoMudar={(v) => mudar({ formato: v })}
          erro={erros.formato}
        />
        <div className="duas-c">
          <div className="cmp">
            <label className="rot" htmlFor={`${id}-times`}>TIMES {trava}</label>
            <input id={`${id}-times`} inputMode="numeric" value={f.maxTimes} disabled={travado} aria-invalid={erros.maxTimes ? true : undefined} onChange={(e) => mudar({ maxTimes: e.target.value })} />
            {erros.maxTimes ? <p className="erro" role="status">{erros.maxTimes}</p> : <p className="aj">A inscrição fecha quando enche.</p>}
          </div>
          {f.formato === 'GRUPOS_E_MATA_MATA' && (
            <fieldset className="cmp">
              <legend className="rot">GRUPOS {trava}</legend>
              <div className="datas">
                <label className="cp-pre-in"><span>De</span><input inputMode="numeric" aria-label="Times por grupo" value={f.tamanhoDoGrupo} disabled={travado} onChange={(e) => mudar({ tamanhoDoGrupo: e.target.value })} /><span>times</span></label>
                <label className="cp-pre-in"><span>Passam</span><input inputMode="numeric" aria-label="Quantos passam de cada grupo" value={f.passam} disabled={travado} onChange={(e) => mudar({ passam: e.target.value })} /></label>
              </div>
              {grupos.texto && <p className="aj">{grupos.texto}</p>}
            </fieldset>
          )}
        </div>
        <div className="duas-c">
          <fieldset className="cmp">
            <legend className="rot">ELENCO POR TIME</legend>
            <div className="datas">
              <label className="cp-pre-in"><span>De</span><input inputMode="numeric" aria-label="Mínimo de pessoas" value={f.elencoMin} placeholder="7" onChange={(e) => mudar({ elencoMin: e.target.value })} /></label>
              <label className="cp-pre-in"><span>a</span><input inputMode="numeric" aria-label="Máximo de pessoas" value={f.elencoMax} placeholder="12" onChange={(e) => mudar({ elencoMax: e.target.value })} /><span>pessoas</span></label>
            </div>
            {erros.elenco ? <p className="erro">{erros.elenco}</p> : <p className="aj">Mudar depois do sorteio vale só para quem entrar dali em diante.</p>}
          </fieldset>
          <Chips
            rotulo="INSCRIÇÃO"
            opcoes={[{ valor: 'APROVACAO' as const, rotulo: 'A Squad aprova cada time' }, { valor: 'DIRETA' as const, rotulo: 'Entra direto até encher' }]}
            valor={f.inscricao}
            aoMudar={(v) => mudar({ inscricao: v })}
          />
        </div>
        <div className="cmp">
          <label className="rot" htmlFor={`${id}-reg`}>REGULAMENTO <em>ATÉ {REGULAMENTO_MAX} LETRAS</em></label>
          <textarea id={`${id}-reg`} rows={4} value={f.regulamento} aria-invalid={erros.regulamento ? true : undefined} onChange={(e) => mudar({ regulamento: e.target.value })} />
          <p className={erros.regulamento ? 'erro' : 'aj'}>{erros.regulamento ?? `${[...f.regulamento].length} de ${REGULAMENTO_MAX}`}</p>
        </div>

        <div className="pf-pe cp-pe">
          {geral && <p className="erro" role="alert">{geral}</p>}
          <div className="cp-pe-l">
            <span className={mudou.length > 0 ? 'cp-sujo' : 'aj'} role="status">
              {quantosErros > 0 ? `${quantosErros} ${quantosErros === 1 ? 'campo para arrumar' : 'campos para arrumar'}` : mudou.length > 0 ? 'Alterações não salvas' : salvo ? 'Salvo.' : ''}
            </span>
            <div className="pf-b">
              <button type="button" className="bt" disabled={salvando || mudou.length === 0} onClick={() => { setF(inicial); setDoServidor({}); setGeral(undefined) }}>Descartar</button>
              <button type="submit" className="bt pri" disabled={salvando || travam > 0}>{salvando ? 'Salvando…' : ficha ? 'Salvar' : 'Criar rascunho'}</button>
            </div>
          </div>
        </div>
      </form>
      <Celular
        rotulo="Assim aparece no app"
        imagem={celular}
        alt="A tela do campeonato oficial no app"
        legenda={`A tela do campeonato oficial aprovada (campeonato-app).${rascunho ? ' Rascunho: só a equipe vê.' : ''}`}
      />
    </div>
  )
}

type TextoProps = { id: string; rotulo: string; valor: string; max: number; erro?: string; ajuda?: string; placeholder?: string; aoMudar: (v: string) => void }

function Texto({ id, rotulo, valor, max, erro, ajuda, placeholder, aoMudar }: TextoProps) {
  return (
    <div className="cmp">
      <label className="rot" htmlFor={id}>{rotulo}</label>
      <input id={id} value={valor} maxLength={max} placeholder={placeholder} aria-invalid={erro ? true : undefined} onChange={(e) => aoMudar(e.target.value)} />
      {erro ? <p className="erro">{erro}</p> : ajuda && <p className="aj">{ajuda}</p>}
    </div>
  )
}
