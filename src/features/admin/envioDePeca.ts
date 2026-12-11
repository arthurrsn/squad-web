import { pedirEnvioDeArte, subirArquivo } from './api.ts'
import { mensagemDoErro, perdeuOPainel } from './erros.ts'
import { contrasteDoNome, lerEnvio, problemaDoArquivo, tipoDoArquivo, type Arquivo, type Uso } from './regrasDosKits.ts'

/** Recusa com a mensagem que vai embaixo da peça. */
export class PecaRecusada extends Error {}

type Medida = { largura: number; altura: number; contraste: number | null }

/** Lê as medidas da imagem no navegador e, na capa, mede o nome como o servidor mede ao salvar. */
async function medir(arquivo: File, capa: boolean): Promise<Medida | null> {
  try {
    const imagem = await createImageBitmap(arquivo)
    const { width: largura, height: altura } = imagem
    let contraste: number | null = null
    if (capa) {
      const tela = new OffscreenCanvas(largura, altura)
      const ctx = tela.getContext('2d')
      if (ctx) {
        ctx.drawImage(imagem, 0, 0)
        contraste = contrasteDoNome(ctx.getImageData(0, 0, largura, altura).data, largura, altura)
      }
    }
    imagem.close()
    return { largura, altura, contraste }
  } catch {
    // Sem decodificar aqui, o servidor confere ao salvar.
    return null
  }
}

/** Confere, sobe direto ao armazenamento e devolve a peça com a prévia local. */
export async function enviarPeca(uso: Uso, arquivo: File): Promise<Arquivo> {
  const tipo = tipoDoArquivo(arquivo.name)
  const imagem = tipo === 'image/png' || tipo === 'image/jpeg'
  const medida = imagem ? await medir(arquivo, uso === 'KIT_CAPA') : null
  const problema = problemaDoArquivo(uso, tipo, arquivo.size, medida ? [medida.largura, medida.altura] : null)
  if (problema || !tipo) throw new PecaRecusada(problema ?? 'Arquivo inválido.')
  let envio
  try {
    envio = lerEnvio(await pedirEnvioDeArte(uso, tipo, arquivo.size))
  } catch (e: unknown) {
    perdeuOPainel(e)
    throw new PecaRecusada(mensagemDoErro(e))
  }
  if (!envio) throw new PecaRecusada('Não deu pra subir agora. Tenta de novo.')
  await subirArquivo(envio, arquivo).catch(() => {
    throw new PecaRecusada('O arquivo não subiu. Confere a conexão e tenta de novo.')
  })
  return {
    chave: envio.chave,
    // O Lottie também ganha endereço local: a prévia toca o efeito antes de salvar.
    url: URL.createObjectURL(arquivo),
    animada: !imagem,
    nome: arquivo.name,
    contraste: medida?.contraste ?? null,
  }
}
