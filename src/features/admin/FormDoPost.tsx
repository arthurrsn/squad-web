import { useEffect, useId, useState, type Ref } from 'react'
import { criarPost, editarPost, excluirPost, pedirEnvioDaArte, subirArquivo, tirarPostDoAr } from './api.ts'
import { DestinoDoBotao } from './DestinoDoBotao'
import { erroDaTela } from './erros.ts'
import { Icone } from './Icone'
import { Janela } from './Janela'
import {
  CORES_DA_BORDA,
  CORES_DO_BOTAO,
  ESPORTES,
  erroDaArte,
  LIMITES,
  PUBLICOS,
  TIPOS_DA_ARTE,
  type PostNaLista,
} from './posts.ts'
import { errosDoServidor, formDoPost, formVazio, montarCorpo, type Erros, type Form } from './corpoDoPost.ts'
import { PreviaDoPost } from './PreviaDoPost'
import { lerEnvio } from './regrasDosKits.ts'
import { SeletorDeCor } from './SeletorDeCor'
import { guardarDegrade } from './coresRecentes.ts'
import { diaDoCampo } from './tempo.ts'

type Props = { post: PostNaLista | null; aoSalvo: (mensagem: string) => void; aoCancelar: () => void; ref?: Ref<HTMLElement> }

const FALHA_NO_ENVIO = 'Não deu pra enviar a imagem. Confere a conexão e tenta de novo.'

/** Novo post ou editar (w08): 1 O post, 2 Botão, 3 Quem vê e quando; Salvar rascunho e Publicar. */
export function FormDoPost({ post, aoSalvo, aoCancelar, ref }: Props) {
  const id = useId()
  // Post novo já começa hoje: um campo a menos na maioria das vezes.
  const [f, setF] = useState<Form>(() => (post ? formDoPost(post) : { ...formVazio(), inicio: diaDoCampo(new Date().toISOString()) }))
  const [erros, setErros] = useState<Erros>({})
  const [geral, setGeral] = useState<string>()
  const [salvando, setSalvando] = useState<'rascunho' | 'publicar' | 'tirar' | 'excluir' | null>(null)
  const [enviandoArte, setEnviandoArte] = useState(false)
  const [confirmarTirada, setConfirmarTirada] = useState(false)
  const [confirmarExclusao, setConfirmarExclusao] = useState(false)
  const muda = (p: Partial<Form>) => setF((x) => ({ ...x, ...p }))
  const publicado = post !== null && post.situacao !== 'RASCUNHO'
  // Terminado (tirado ou com o fim passado): salvar publicado coloca no ar de novo, se o período estiver certo.
  const terminado = post?.situacao === 'TERMINADO'
  const ocupado = salvando !== null || enviandoArte

  // A prévia da imagem escolhida é um blob local: some quando troca ou a tela fecha.
  useEffect(() => {
    const u = f.arteUrl
    return () => {
      if (u?.startsWith('blob:')) URL.revokeObjectURL(u)
    }
  }, [f.arteUrl])

  async function escolherArte(arquivo: File) {
    const invalida = erroDaArte(arquivo)
    setErros((e) => ({ ...e, arteChave: invalida ?? undefined }))
    if (invalida) return
    setEnviandoArte(true)
    const falhou = (mensagem: string) => {
      setErros((x) => ({ ...x, arteChave: mensagem }))
      setEnviandoArte(false)
    }
    let envio: ReturnType<typeof lerEnvio>
    try {
      envio = lerEnvio(await pedirEnvioDaArte(arquivo.type, arquivo.size))
    } catch (e) {
      falhou(erroDaTela(e))
      return
    }
    if (!envio) {
      falhou(FALHA_NO_ENVIO)
      return
    }
    try {
      await subirArquivo(envio, arquivo)
    } catch {
      falhou(FALHA_NO_ENVIO)
      return
    }
    muda({ arteChave: envio.chave, arteUrl: URL.createObjectURL(arquivo), arteNome: arquivo.name })
    setEnviandoArte(false)
  }

  async function salvar(publicar: boolean) {
    const montado = montarCorpo(f, publicar)
    if ('erros' in montado) {
      setErros(montado.erros)
      setGeral('Confira os campos marcados.')
      return
    }
    setSalvando(publicar ? 'publicar' : 'rascunho')
    setErros({})
    setGeral(undefined)
    try {
      if (post) await editarPost(post.id, montado.corpo)
      else await criarPost(montado.corpo)
      // O degradê entra nas recentes quando o post é salvo, não a cada ajuste no meio do caminho.
      if (f.botaoDegrade && f.comBotao) guardarDegrade(f.botaoDegrade)
      if (f.degradeDaBorda) guardarDegrade(f.degradeDaBorda)
      aoSalvo(!publicar ? 'Rascunho salvo.' : terminado ? 'Post de volta no ar.' : publicado ? 'Post salvo.' : 'Post publicado.')
    } catch (e) {
      setErros(errosDoServidor(e))
      setGeral(erroDaTela(e))
      setSalvando(null)
    }
  }

  async function tirar() {
    if (!post) return
    setSalvando('tirar')
    try {
      await tirarPostDoAr(post.id)
      aoSalvo(post.situacao === 'RASCUNHO' ? 'Rascunho apagado.' : 'Post tirado do ar.')
    } catch (e) {
      setGeral(erroDaTela(e))
      setSalvando(null)
      setConfirmarTirada(false)
    }
  }

  async function excluir() {
    if (!post) return
    setSalvando('excluir')
    try {
      await excluirPost(post.id)
      aoSalvo('Post excluído.')
    } catch (e) {
      setGeral(erroDaTela(e))
      setSalvando(null)
      setConfirmarExclusao(false)
    }
  }

  const campo = (nome: string) => ({
    'aria-invalid': erros[nome] ? true : undefined,
    'aria-describedby': `${id}-${nome}-aj`,
  })
  const erroDe = (nome: string) => erros[nome] && <p className="erro">{erros[nome]}</p>
  const podeTirar = post !== null && post.situacao !== 'TERMINADO'
  // O rascunho já tem o Apagar; o post de momento do campeonato só sai do ar (apagado, o momento sairia de novo).
  const podeExcluir = post !== null && post.situacao !== 'RASCUNHO' && post.origem !== 'CAMPEONATO'
  const tituloDaTirada = post?.situacao === 'RASCUNHO' ? 'Apagar o rascunho?' : 'Tirar do ar?'

  return (
    <>
      <section className="cx pds-form" ref={ref} aria-labelledby={`${id}-t`}>
        <div className="pf-cab">
          <h2 id={`${id}-t`}><Icone nome={post ? 'feed' : 'mais'} /> {post ? 'Editar post' : 'Novo post'}</h2>
          <span>Assinado por "Squad", com o S do app na foto</span>
        </div>
        {post?.origem === 'CAMPEONATO' ? (
          <p className="pf-nota">Este post saiu de um momento do campeonato. O texto e a imagem se mudam na aba No feed do campeonato; aqui dá para tirar do ar.</p>
        ) : (
          <form
            noValidate
            onSubmit={(e) => {
              e.preventDefault()
              void salvar(true)
            }}
          >
            <h3 className="pf-sec"><b>1</b> O post</h3>
            <div className="cmp">
              <label className="rot" htmlFor={`${id}-titulo`}>TÍTULO <em>SÓ NO PAINEL</em></label>
              <input id={`${id}-titulo`} value={f.titulo} maxLength={LIMITES.titulo} onChange={(e) => muda({ titulo: e.target.value })} {...campo('titulo')} />
              <p className="aj" id={`${id}-titulo-aj`}>É o nome do post na lista e na busca do painel. Não aparece no app. Até {LIMITES.titulo} letras.</p>
              {erroDe('titulo')}
            </div>
            <div className={erros.arteChave ? 'arte-cx inv' : 'arte-cx'}>
              {f.arteUrl ? <img src={f.arteUrl} alt="" /> : <span className="arte-v"><Icone nome="enviar" /></span>}
              <div>
                <b>{f.arteNome ?? (f.arteUrl ? 'Imagem do post' : 'Nenhuma imagem')}</b>
                <p className="aj" id={`${id}-arteChave-aj`}>A imagem do post. JPG ou PNG, 4:5, até 2 MB.</p>
                {f.arteUrl && !f.arteChave && <p className="aj">Para salvar, envie a imagem de novo.</p>}
                <div className="arte-b">
                  <label className={enviandoArte ? 'bt sm off' : 'bt sm'}>
                    <Icone nome="enviar" /> {enviandoArte ? 'Enviando…' : f.arteUrl ? 'Trocar' : 'Escolher imagem'}
                    <input
                      type="file"
                      className="so-leitor"
                      accept={TIPOS_DA_ARTE.join(',')}
                      disabled={ocupado}
                      {...campo('arteChave')}
                      onChange={(e) => {
                        const arquivo = e.target.files?.[0]
                        e.target.value = ''
                        if (arquivo) void escolherArte(arquivo)
                      }}
                    />
                  </label>
                  {f.arteUrl && (
                    <button type="button" className="bt sm vm" disabled={ocupado} onClick={() => muda({ arteChave: null, arteUrl: null, arteNome: null })}>
                      Remover
                    </button>
                  )}
                </div>
                {erroDe('arteChave')}
              </div>
            </div>
            <div className="cmp">
              <label className="rot" htmlFor={`${id}-texto`}>DESCRIÇÃO</label>
              <textarea id={`${id}-texto`} value={f.texto} maxLength={LIMITES.texto} rows={3} onChange={(e) => muda({ texto: e.target.value })} {...campo('texto')} />
              <p className="aj" id={`${id}-texto-aj`}>Aparece embaixo da imagem. {f.texto.length}/{LIMITES.texto}</p>
              {erroDe('texto')}
            </div>
            <SeletorDeCor
              rotulo="COR DA BORDA"
              atalhos={CORES_DA_BORDA}
              valor={f.corDaBorda}
              aoMudar={(c) => muda({ corDaBorda: c })}
              degrade={f.degradeDaBorda}
              aoMudarDegrade={(d) => muda({ degradeDaBorda: d })}
              ajuda="A moldura e o brilho em volta do post no app. Sem escolha, fica o roxo da Squad. No + vale qualquer cor; no Degradê, junte cores e gire a direção."
              erro={erros.corDaBorda ?? erros.degradeDaBorda}
            />

            <div className="pf-sec-l">
              <h3 className="pf-sec"><b>2</b> Botão</h3>
              <label className="tgl">
                Mostrar botão
                <input type="checkbox" role="switch" checked={f.comBotao} onChange={(e) => muda({ comBotao: e.target.checked })} />
                <i aria-hidden="true" />
              </label>
            </div>
            {f.comBotao ? (
              <>
                <div className="duas-c">
                  <div className="cmp">
                    <label className="rot" htmlFor={`${id}-bt`}>TEXTO DO BOTÃO</label>
                    <input id={`${id}-bt`} value={f.botaoTexto} maxLength={LIMITES.botao} onChange={(e) => muda({ botaoTexto: e.target.value })} {...campo('botao.texto')} />
                    <p className="aj" id={`${id}-botao.texto-aj`}>Até {LIMITES.botao} letras. Diz o que acontece no toque.</p>
                    {erroDe('botao.texto')}
                  </div>
                  <SeletorDeCor
                    rotulo="COR DO BOTÃO"
                    atalhos={CORES_DO_BOTAO}
                    valor={f.botaoCor}
                    aoMudar={(c) => muda({ botaoCor: c })}
                    degrade={f.botaoDegrade}
                    aoMudarDegrade={(d) => muda({ botaoDegrade: d })}
                    ajuda="O texto fica escuro ou claro sozinho, para dar leitura em todas as cores."
                    erro={erros['botao.cor'] ?? erros['botao.degrade']}
                  />
                </div>
                <DestinoDoBotao f={f} muda={muda} erro={erros['botao.destino']} />
              </>
            ) : (
              <p className="aj">Sem botão, o post é só a imagem e a descrição.</p>
            )}

            <h3 className="pf-sec"><b>3</b> Quem vê e quando</h3>
            <div className="duas-c">
              <fieldset className="cmp">
                <legend className="rot">PERÍODO</legend>
                <div className="datas">
                  <label>
                    <span className="aj">Início</span>
                    <input type="date" value={f.inicio} onChange={(e) => muda({ inicio: e.target.value })} {...campo('inicio')} />
                  </label>
                  <label>
                    <span className="aj">Fim</span>
                    <input type="date" value={f.fim} min={f.inicio || undefined} onChange={(e) => muda({ fim: e.target.value })} {...campo('fim')} />
                  </label>
                </div>
                <p className="aj" id={`${id}-inicio-aj`}>Sem fim, o post fica fixo.</p>
                <span id={`${id}-fim-aj`} hidden />
                {erroDe('inicio')}
                {erroDe('fim')}
              </fieldset>
              <fieldset className="cmp">
                <legend className="rot">QUEM VÊ</legend>
                <div className="chs">
                  {PUBLICOS.map((p) => (
                    <label key={p.tipo} className={f.publico === p.tipo ? 'on' : undefined}>
                      <input type="radio" name="publico" checked={f.publico === p.tipo} onChange={() => muda({ publico: p.tipo })} />
                      {p.rotulo}
                    </label>
                  ))}
                </div>
                {f.publico === 'ESPORTE' && (
                  <div className="chs sub" role="radiogroup" aria-label="Esporte">
                    {ESPORTES.map((e) => (
                      <label key={e.esporte} className={f.esporte === e.esporte ? 'on' : undefined}>
                        <input type="radio" name="esporte" checked={f.esporte === e.esporte} onChange={() => muda({ esporte: e.esporte })} />
                        {e.rotulo}
                      </label>
                    ))}
                  </div>
                )}
                {f.publico === 'CIDADE' && (
                  <div className="sub cidade">
                    <label className="rot" htmlFor={`${id}-cid`}>CIDADE</label>
                    <input id={`${id}-cid`} value={f.cidade} maxLength={80} placeholder="Curitiba" onChange={(e) => muda({ cidade: e.target.value })} {...campo('quemVe.cidade')} />
                    <label className="rot" htmlFor={`${id}-coord`}>PONTO NO MAPA</label>
                    <input id={`${id}-coord`} value={f.coordenada} placeholder="-25.4284, -49.2733" onChange={(e) => muda({ coordenada: e.target.value })} {...campo('quemVe.cidade')} />
                    <p className="aj" id={`${id}-quemVe.cidade-aj`}>No Google Maps, clique com o botão direito no centro da cidade e copie a coordenada. Vê quem está perto dela.</p>
                  </div>
                )}
                {f.publico === 'NOVAS_CONTAS' && <p className="aj">Contas criadas há até 7 dias.</p>}
                {erroDe('quemVe.esporte')}
                {erroDe('quemVe.cidade')}
              </fieldset>
            </div>

            <div className="pf-pe">
              <p className="aj">Entra no topo da Resenha, uma vez por pessoa.</p>
              {geral && <p className="erro" role="alert">{geral}</p>}
              <div className="pf-b">
                <button type="button" className="bt" disabled={ocupado} onClick={aoCancelar}>Cancelar</button>
                {podeTirar && (
                  <button type="button" className="bt vm" disabled={ocupado} onClick={() => setConfirmarTirada(true)}>
                    {post?.situacao === 'RASCUNHO' ? 'Apagar rascunho' : 'Tirar do ar'}
                  </button>
                )}
                {podeExcluir && (
                  <button type="button" className="bt vm" disabled={ocupado} onClick={() => setConfirmarExclusao(true)}>Excluir</button>
                )}
                {!publicado && (
                  <button type="button" className="bt" disabled={ocupado} onClick={() => void salvar(false)}>
                    {salvando === 'rascunho' ? 'Salvando…' : 'Salvar rascunho'}
                  </button>
                )}
                <button type="submit" className="bt pri" disabled={ocupado}>
                  {salvando === 'publicar' ? 'Salvando…' : terminado ? 'Colocar no ar' : publicado ? 'Salvar' : 'Publicar'}
                </button>
              </div>
            </div>
          </form>
        )}
        {post?.origem === 'CAMPEONATO' && (
          <div className="pf-b">
            <button type="button" className="bt" disabled={ocupado} onClick={aoCancelar}>Cancelar</button>
            {podeTirar && <button type="button" className="bt vm" disabled={ocupado} onClick={() => setConfirmarTirada(true)}>Tirar do ar</button>}
            {geral && <p className="erro" role="alert">{geral}</p>}
          </div>
        )}
      </section>
      <PreviaDoPost f={f} />
      {confirmarExclusao && post && (
        <Janela titulo="Excluir o post?" aoFechar={() => setConfirmarExclusao(false)} ocupado={salvando === 'excluir'}>
          <p className="mt">“{post.titulo}” some do painel e do app de vez, com os números de visto e toque. Não dá para desfazer.</p>
          <div className="mb">
            <button type="button" className="bt" disabled={salvando === 'excluir'} onClick={() => setConfirmarExclusao(false)}>Cancelar</button>
            <button type="button" className="bt vm pri" disabled={salvando === 'excluir'} onClick={() => void excluir()}>
              {salvando === 'excluir' ? 'Excluindo…' : 'Excluir'}
            </button>
          </div>
        </Janela>
      )}
      {confirmarTirada && post && (
        <Janela titulo={tituloDaTirada} aoFechar={() => setConfirmarTirada(false)} ocupado={salvando === 'tirar'}>
          <p className="mt">
            {post.situacao === 'RASCUNHO'
              ? `O rascunho “${post.titulo}” some de vez.`
              : `“${post.titulo}” sai do topo da Resenha agora. Quem já viu continua contado.`}
          </p>
          <div className="mb">
            <button type="button" className="bt" disabled={salvando === 'tirar'} onClick={() => setConfirmarTirada(false)}>Cancelar</button>
            <button type="button" className="bt vm pri" disabled={salvando === 'tirar'} onClick={() => void tirar()}>
              {salvando === 'tirar' ? 'Tirando…' : post.situacao === 'RASCUNHO' ? 'Apagar' : 'Tirar do ar'}
            </button>
          </div>
        </Janela>
      )}
    </>
  )
}
