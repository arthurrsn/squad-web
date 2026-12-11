import { useId, useState, type FormEvent } from 'react'
import { moverKitParaPasta } from './api.ts'
import { erroDaTela } from './erros.ts'
import { Janela } from './Janela'
import { PASTA_MAX, type ItemDoKit } from './regrasDosKits.ts'

type Props = { kit: ItemDoKit; pastas: string[]; aoFechar: () => void; aoMover: (pasta: string | null) => void }

/** Põe o kit numa pasta que já existe ou numa nova (é só escrever o nome); vazio tira da pasta. */
export function JanelaDePasta({ kit, pastas, aoFechar, aoMover }: Props) {
  const id = useId()
  const [nome, setNome] = useState(kit.pasta ?? '')
  const [erro, setErro] = useState<string>()
  const [enviando, setEnviando] = useState(false)

  async function mover(e: FormEvent, escolhida = nome) {
    e.preventDefault()
    const pasta = escolhida.trim() || null
    setErro(undefined)
    setEnviando(true)
    try {
      await moverKitParaPasta(kit.id, pasta)
      aoMover(pasta)
    } catch (err) {
      setErro(erroDaTela(err))
      setEnviando(false)
    }
  }

  return (
    <Janela titulo={`Pasta de ${kit.nome}`} aoFechar={aoFechar} ocupado={enviando}>
      <form onSubmit={(e) => void mover(e)} className="jan-form">
        {pastas.length > 0 && (
          <div className="kchs" role="group" aria-label="Pastas que já existem">
            {pastas.map((p) => (
              <button key={p} type="button" className="kch" aria-pressed={nome.trim() === p} disabled={enviando} onClick={() => setNome(p)}>
                {p}
              </button>
            ))}
          </div>
        )}
        <label className="rotulo" htmlFor={`${id}-nome`}>NOME DA PASTA</label>
        <input id={`${id}-nome`} value={nome} maxLength={PASTA_MAX} placeholder="Fuligem" onChange={(e) => setNome(e.target.value)} />
        <p className="aj">Escreva um nome novo para criar a pasta. Uma pasta some sozinha quando o último kit sai dela.</p>
        {erro && <p className="erro" role="alert">{erro}</p>}
        <div className="mb">
          {kit.pasta && (
            <button type="button" className="bt" disabled={enviando} onClick={(e) => void mover(e, '')}>Tirar da pasta</button>
          )}
          <button type="button" className="bt" onClick={aoFechar} disabled={enviando}>Cancelar</button>
          <button type="submit" className="bt pri" disabled={enviando || nome.trim() === (kit.pasta ?? '')}>
            {enviando ? 'Salvando…' : 'Salvar'}
          </button>
        </div>
      </form>
    </Janela>
  )
}
