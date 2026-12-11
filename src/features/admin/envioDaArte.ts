import { pedirEnvioDeArte, subirArquivo } from './api.ts'
import { problemaDaArte, recorteCentral, recorteDoUso, type UsoDaArte } from './arteDoCartaz.ts'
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

/** Corta o centro da foto na medida do uso e devolve um JPEG (a foto do local não precisa de transparência). */
async function recortar(arquivo: File, alvo: [number, number]): Promise<File> {
  let imagem: ImageBitmap
  try {
    imagem = await createImageBitmap(arquivo)
  } catch {
    throw new ArteRecusada('Não deu pra abrir essa foto. Tenta outra em JPG ou PNG.')
  }
  const r = recorteCentral(imagem.width, imagem.height, alvo)
  const tela = document.createElement('canvas')
  tela.width = alvo[0]
  tela.height = alvo[1]
  const ctx = tela.getContext('2d')
  if (!ctx) throw new ArteRecusada('Não deu pra preparar a foto. Tenta de novo.')
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(imagem, r.x, r.y, r.l, r.a, 0, 0, alvo[0], alvo[1])
  imagem.close()
  const blob = await new Promise<Blob | null>((ok) => tela.toBlob(ok, 'image/jpeg', 0.88))
  if (!blob) throw new ArteRecusada('Não deu pra preparar a foto. Tenta de novo.')
  return new File([blob], arquivo.name.replace(/\.\w+$/, '') + '.jpg', { type: 'image/jpeg' })
}

/**
 * Confere o arquivo pela regra do uso, corta na medida quando o uso pede (a foto do local vira 1080 × 900 pelo
 * centro), sobe direto ao armazenamento pelo link assinado e devolve a prévia local.
 */
export async function enviarArte(uso: UsoDaArte, original: File): Promise<ArteEnviada> {
  const problema = problemaDaArte(uso, original.type, original.size, await medida(original))
  if (problema) throw new ArteRecusada(problema)
  const alvo = recorteDoUso(uso)
  const arquivo = alvo ? await recortar(original, alvo) : original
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
  return { chave: envio.chave, url: URL.createObjectURL(arquivo), nome: original.name }
}

/** A mensagem de qualquer falha do envio. */
export const erroDoEnvio = (e: unknown) => (e instanceof ArteRecusada ? e.message : 'O arquivo não subiu. Tenta de novo.')
