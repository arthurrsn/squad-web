import { pedirEnvioDeArte, subirArquivo } from './api.ts'
import { problemaDaArte, type UsoDaArte } from './arteDoCartaz.ts'
import { mensagemDoErro, perdeuOPainel } from './erros.ts'
import { lerEnvio } from './regrasDosKits.ts'

/** Recusa com a mensagem que vai embaixo do arquivo. */
export class ArteRecusada extends Error {}

export type ArteEnviada = { chave: string; url: string; nome: string }

async function medida(arquivo: File): Promise<[number, number] | null> {
  try {
    const imagem = await createImageBitmap(arquivo)
    const m: [number, number] = [imagem.width, imagem.height]
    imagem.close()
    return m
  } catch {
    // Sem decodificar aqui, o servidor confere ao salvar.
    return null
  }
}

/** Confere o arquivo pela regra do uso, sobe direto ao armazenamento pelo link assinado e devolve a prévia local. */
export async function enviarArte(uso: UsoDaArte, arquivo: File): Promise<ArteEnviada> {
  const problema = problemaDaArte(uso, arquivo.type, arquivo.size, await medida(arquivo))
  if (problema) throw new ArteRecusada(problema)
  let envio
  try {
    envio = lerEnvio(await pedirEnvioDeArte(uso, arquivo.type, arquivo.size))
  } catch (e: unknown) {
    perdeuOPainel(e)
    throw new ArteRecusada(mensagemDoErro(e))
  }
  if (!envio) throw new ArteRecusada('Não deu pra subir agora. Tenta de novo.')
  await subirArquivo(envio, arquivo).catch(() => {
    throw new ArteRecusada('O arquivo não subiu. Confere a conexão e tenta de novo.')
  })
  return { chave: envio.chave, url: URL.createObjectURL(arquivo), nome: arquivo.name }
}

/** A mensagem de qualquer falha do envio. */
export const erroDoEnvio = (e: unknown) => (e instanceof ArteRecusada ? e.message : 'O arquivo não subiu. Tenta de novo.')
