import { useEffect, useState } from 'react'
import { navegar } from '../../core/caminho.ts'
import { codigoDoErro } from '../../core/api/erros.ts'
import { buscarCampeonato, buscarDetalhe, cancelarCampeonato, duplicarCampeonato, publicarCampeonato } from './api.ts'
import {
  erroDaMensagemDoCancelamento,
  faltaDoErro,
  MENSAGEM_DO_CANCELAMENTO,
  MOTIVOS_DO_CANCELAMENTO,
  nomeDaProximaEdicao,
  nomeDoEsporte,
  textoDaFalta,
  tituloDaProximaEdicao,
  type ItemDaLista,
  type MotivoDoCancelamento,
} from './campeonatos.ts'
import { erroDaTela, mensagemDoErro, perdeuOPainel } from './erros.ts'
import { conferenciaDaPublicacao, lerFicha, type Ficha } from './fichaDoCampeonato.ts'
import { Icone } from './Icone'
import { Janela } from './Janela'
import { objeto, texto } from './ler.ts'
import { MOMENTOS } from './momentos.ts'
import { lerDetalhe } from './organizar.ts'

const NOMES_DOS_MOMENTOS = Object.fromEntries(MOMENTOS.map((m) => [m.tipo, m.titulo]))

type Item = { ok: boolean; titulo: string; detalhe?: string }

function Itens({ itens }: { itens: Item[] }) {
  return (
    <ul className="cf-l">
      {itens.map((i) => (
        <li key={i.titulo} className={i.ok ? 'ok' : 'nao'}>
          <Icone nome={i.ok ? 'ok' : 'x'} />
          <div>
            <b>{i.titulo}</b>
            {i.detalhe && <span>{i.detalhe}</span>}
          </div>
        </li>
      ))}
    </ul>
  )
}

/** Confere o que vai para o app e publica (w02-campeonatos-publicar). Sem a ficha, busca antes de mostrar. */
export function JanelaPublicar({ id, ficha, aoFechar, aoPublicado }: { id: string; ficha?: Ficha; aoFechar: () => void; aoPublicado: () => void }) {
  const [lida, setLida] = useState<Ficha | null | undefined>(ficha)
  const [erro, setErro] = useState<string>()
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    if (ficha) return
    const controle = new AbortController()
    buscarCampeonato(id, controle.signal)
      .then((corpo) => setLida(lerFicha(corpo)))
      .catch((e: unknown) => {
        if (!controle.signal.aborted) setErro(erroDaTela(e))
      })
    return () => controle.abort()
  }, [id, ficha])

  async function publicar() {
    setEnviando(true)
    setErro(undefined)
    try {
      await publicarCampeonato(id)
      aoPublicado()
    } catch (e: unknown) {
      perdeuOPainel(e)
      const falta = codigoDoErro(e) === 'FALTA_PARA_PUBLICAR' ? faltaDoErro(e) : []
      setErro(falta.length > 0 ? `Ainda falta: ${textoDaFalta(falta)}.` : mensagemDoErro(e))
      setEnviando(false)
    }
  }

  const conferencia = lida ? conferenciaDaPublicacao(lida, NOMES_DOS_MOMENTOS) : []
  const pronto = conferencia.length > 0 && conferencia.every((c) => c.ok)
  const nome = lida?.dados.nome ?? ''
  return (
    <Janela titulo={`Publicar ${nome}`} aoFechar={aoFechar} ocupado={enviando}>
      {lida === undefined && !erro && <p className="mt" role="status">Conferindo o campeonato…</p>}
      {lida === null && <p className="erro" role="alert">Não deu para ler este campeonato. Tenta de novo.</p>}
      {lida && (
        <>
          <p className="mt">Confere o que vai para o app:</p>
          <Itens itens={conferencia} />
          <p className="mt">
            Aparece no Explorar para quem joga {nomeDoEsporte(lida.dados.esporte).toLowerCase()} perto
            {lida.dados.localNome ? ` de ${lida.dados.localNome}` : ''}. Depois de publicado, formato e número de times só
            mudam até o sorteio.
          </p>
        </>
      )}
      {erro && <p className="erro" role="alert">{erro}</p>}
      <div className="mb">
        <button type="button" className="bt" onClick={aoFechar} disabled={enviando}>Voltar</button>
        <button type="button" className="bt pri" onClick={() => void publicar()} disabled={!pronto || enviando}>
          {enviando ? 'Publicando…' : 'Publicar'}
        </button>
      </div>
    </Janela>
  )
}

/** Rascunho da próxima edição (w02-campeonatos-duplicar); termina abrindo o rascunho novo. */
export function JanelaDuplicar({ item, aoFechar }: { item: Pick<ItemDaLista, 'id' | 'nome'>; aoFechar: () => void }) {
  const [nome, setNome] = useState(() => nomeDaProximaEdicao(item.nome, new Date()))
  const [duplicarKits, setDuplicarKits] = useState(true)
  const [erro, setErro] = useState<string>()
  const [enviando, setEnviando] = useState(false)
  const anoNovo = /\d{4}$/.exec(nome.trim())?.[0]
  const anoVelho = /\d{4}$/.exec(item.nome.trim())?.[0]

  async function criar() {
    if (!nome.trim()) {
      setErro('Dê um nome para a nova edição.')
      return
    }
    setEnviando(true)
    setErro(undefined)
    try {
      const id = texto(objeto(await duplicarCampeonato(item.id, nome.trim(), duplicarKits))?.id)
      if (!id) throw new Error('sem id')
      aoFechar()
      navegar(`/admin/campeonatos/${encodeURIComponent(id)}`)
    } catch (e: unknown) {
      perdeuOPainel(e)
      setErro(mensagemDoErro(e))
      setEnviando(false)
    }
  }

  return (
    <Janela titulo="Duplicar para a próxima edição" aoFechar={aoFechar} ocupado={enviando}>
      <form className="jan-form" onSubmit={(e) => { e.preventDefault(); void criar() }}>
        <p className="mt">{item.nome} vira a base de um rascunho novo. Nada aparece no app até você publicar.</p>
        <label className="rotulo" htmlFor="dup-nome">NOME DA NOVA EDIÇÃO</label>
        <input id="dup-nome" value={nome} maxLength={80} required aria-invalid={erro ? true : undefined} onChange={(e) => setNome(e.target.value)} />
        <span className="rotulo">VEM JUNTO</span>
        <Itens
          itens={[
            { ok: true, titulo: 'Dados', detalhe: 'Esporte, local, formato, número de times e regulamento. As datas ficam em branco.' },
            { ok: true, titulo: 'Arte e cores' },
            { ok: true, titulo: 'Momentos do feed', detalhe: 'Desligados até você publicar.' },
            { ok: true, titulo: 'Prêmio de perfil', detalhe: `O título muda para ${tituloDaProximaEdicao(nome)}.` },
          ]}
        />
        <fieldset>
          <legend>OS KITS DO PRÊMIO</legend>
          <div className="chs">
            {[true, false].map((v) => (
              <label key={String(v)} className={duplicarKits === v ? 'on' : undefined}>
                <input type="radio" name="dup-kits" checked={duplicarKits === v} onChange={() => setDuplicarKits(v)} />
                {v ? 'Duplicar os kits também' : 'Usar os mesmos kits'}
              </label>
            ))}
          </div>
          <p className="mt">
            {duplicarKits
              ? `Duplicando, quem ganhar${anoNovo ? ` em ${anoNovo}` : ''} recebe peças novas (dá para mudar a cor ou a capa) e o kit${anoVelho ? ` de ${anoVelho}` : ' anterior'} continua sendo de quem já ganhou.`
              : 'Usando os mesmos, quem ganhar a nova edição recebe as mesmas peças; editar o kit muda o perfil de quem ganhou as duas.'}
          </p>
        </fieldset>
        <span className="rotulo">NÃO VEM</span>
        <Itens itens={[{ ok: false, titulo: 'Times, inscrições, jogos e resultados' }]} />
        {erro && <p className="erro" role="alert">{erro}</p>}
        <div className="mb">
          <button type="button" className="bt" onClick={aoFechar} disabled={enviando}>Voltar</button>
          <button type="submit" className="bt pri" disabled={enviando}>{enviando ? 'Criando…' : 'Criar rascunho'}</button>
        </div>
      </form>
    </Janela>
  )
}

/** Cancelar com motivo e a mensagem da novidade (w02-campeonatos-cancelar). Não dá para desfazer. */
export function JanelaCancelar({ item, aoFechar, aoCancelado }: { item: Pick<ItemDaLista, 'id' | 'nome' | 'situacao'>; aoFechar: () => void; aoCancelado: () => void }) {
  const [quantos, setQuantos] = useState<{ times: number; pessoas: number } | null>(null)
  const [motivo, setMotivo] = useState<MotivoDoCancelamento | null>(null)
  const [mensagem, setMensagem] = useState('')
  const [erros, setErros] = useState<{ motivo?: string; mensagem?: string; geral?: string }>({})
  const [enviando, setEnviando] = useState(false)

  useEffect(() => {
    const controle = new AbortController()
    buscarDetalhe(item.id, controle.signal)
      .then((corpo) => {
        const confirmados = lerDetalhe(corpo).times.filter((t) => t.confirmado)
        setQuantos({ times: confirmados.length, pessoas: confirmados.reduce((s, t) => s + t.jogadores, 0) })
      })
      .catch((e: unknown) => {
        // Sem a contagem a janela funciona igual: o aviso fica sem os números.
        if (!controle.signal.aborted) perdeuOPainel(e)
      })
    return () => controle.abort()
  }, [item.id])

  async function cancelar() {
    const erroDaMensagem = erroDaMensagemDoCancelamento(mensagem)
    if (!motivo || erroDaMensagem) {
      setErros({ motivo: motivo ? undefined : 'Escolha o motivo.', mensagem: erroDaMensagem ?? undefined })
      return
    }
    setEnviando(true)
    setErros({})
    try {
      await cancelarCampeonato(item.id, motivo, mensagem.trim())
      aoCancelado()
    } catch (e: unknown) {
      perdeuOPainel(e)
      setErros({ geral: mensagemDoErro(e) })
      setEnviando(false)
    }
  }

  const pessoas = quantos ? `As ${quantos.pessoas} pessoas` : 'As pessoas dos times'
  const comecou = item.situacao === 'EM_ANDAMENTO'
  return (
    <Janela titulo={`Cancelar ${item.nome}`} aoFechar={aoFechar} ocupado={enviando}>
      <form className="jan-form" onSubmit={(e) => { e.preventDefault(); void cancelar() }}>
        <p className="aviso2">
          <Icone nome="olho" />
          {quantos ? `${quantos.times} ${quantos.times === 1 ? 'time inscrito' : 'times inscritos'} · ${quantos.pessoas} pessoas. ` : ''}
          Não dá para desfazer.
        </p>
        <fieldset>
          <legend>POR QUÊ</legend>
          <div className="chs">
            {MOTIVOS_DO_CANCELAMENTO.map((m) => (
              <label key={m.motivo} className={motivo === m.motivo ? 'on' : undefined}>
                <input type="radio" name="canc-motivo" checked={motivo === m.motivo} onChange={() => setMotivo(m.motivo)} />
                {m.rotulo}
              </label>
            ))}
          </div>
          {erros.motivo && <p className="erro">{erros.motivo}</p>}
        </fieldset>
        <label className="rotulo" htmlFor="canc-msg">O QUE DIZER PARA OS TIMES VAI NA NOVIDADE</label>
        <textarea
          id="canc-msg"
          value={mensagem}
          maxLength={MENSAGEM_DO_CANCELAMENTO.max}
          aria-invalid={erros.mensagem ? true : undefined}
          placeholder="Ex.: não fechamos os times a tempo. O campeonato volta no próximo verão."
          onChange={(e) => setMensagem(e.target.value)}
        />
        {erros.mensagem && <p className="erro">{erros.mensagem}</p>}
        <span className="rotulo">O QUE ACONTECE</span>
        <Itens
          itens={[
            { ok: true, titulo: `${pessoas} recebem uma novidade com o seu texto` },
            { ok: true, titulo: 'Sai do Explorar e dos Posts da Squad', detalhe: 'Quem estava inscrito ainda vê, marcado como cancelado.' },
            {
              ok: false,
              titulo: 'Ninguém ganha kit',
              detalhe: comecou ? 'O campeonato já começou: quem jogou fica com as peças de participante.' : 'Em campeonato que já começou, quem jogou fica com as peças de participante.',
            },
          ]}
        />
        {erros.geral && <p className="erro" role="alert">{erros.geral}</p>}
        <div className="mb">
          <button type="button" className="bt" onClick={aoFechar} disabled={enviando}>Voltar</button>
          <button type="submit" className="bt vm pri" disabled={enviando}>{enviando ? 'Cancelando…' : 'Cancelar campeonato'}</button>
        </div>
      </form>
    </Janela>
  )
}
