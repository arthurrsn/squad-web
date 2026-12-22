export type Aba = 'PARA_DECIDIR' | 'DECIDIDAS' | 'IMPEDIDOS'

const ABAS: { chave: Aba; rotulo: string }[] = [
  { chave: 'PARA_DECIDIR', rotulo: 'Para decidir' },
  { chave: 'DECIDIDAS', rotulo: 'Decididas' },
  { chave: 'IMPEDIDOS', rotulo: 'Impedidos' },
]

/** O título e as três filas do Placar contestado. */
export function CabecaDaFila({ aba, aoTrocar }: { aba: Aba; aoTrocar: (a: Aba) => void }) {
  return (
    <>
      <header>
        <h1>Placar contestado</h1>
        <p>Só campeonato oficial da Squad.</p>
      </header>
      <div className="ct-abas" role="tablist" aria-label="Filas">
        {ABAS.map((a) => (
          <button key={a.chave} type="button" role="tab" aria-selected={aba === a.chave} onClick={() => aoTrocar(a.chave)}>
            {a.rotulo}
          </button>
        ))}
      </div>
    </>
  )
}
