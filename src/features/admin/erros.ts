import { codigoDoErro } from '../../core/api/erros.ts'
import { ApiError } from '../../core/api/http.ts'
import { perderSessao } from '../../core/sessao.ts'
import { mensagemDoErro } from './fila.ts'
import { numero, objeto } from './ler.ts'

export { mensagemDoErro }

export const SENHA_ERRADA = 'E-mail ou senha não conferem. Depois de muitas tentativas, espera 15 minutos.'

/** O erro do login: senha ou e-mail errado vai junto ao campo da senha; o resto, no aviso do formulário. */
export function erroDoLogin(e: unknown): { campo: 'senha' | null; texto: string } {
  const codigo = codigoDoErro(e)
  if (codigo === 'CREDENCIAIS_INVALIDAS' || codigo === 'SENHA_INCORRETA') return { campo: 'senha', texto: SENHA_ERRADA }
  if (codigo === 'EMAIL_NAO_VERIFICADO') {
    return { campo: null, texto: 'Confirme seu e-mail pelo app antes de entrar no painel.' }
  }
  return { campo: null, texto: mensagemDoErro(e) }
}

/** O erro do código de 6 dígitos (entrada no painel ou ação de equipe). */
export function erroDoCodigo(e: unknown): string {
  const codigo = codigoDoErro(e)
  if (codigo === 'CODIGO_VENCIDO') return 'Esse código venceu. Peça um novo.'
  if (codigo === 'CODIGO_INVALIDO') {
    const restam = e instanceof ApiError ? numero(objeto(e.body)?.tentativasRestantes) : null
    if (restam === 0) return 'Acabaram as tentativas deste código. Peça um novo.'
    if (restam === 1) return 'Código errado. Resta 1 tentativa.'
    if (restam !== null) return `Código errado. Restam ${restam} tentativas.`
    return 'Código errado ou vencido. Confira os números ou peça um novo.'
  }
  return mensagemDoErro(e)
}

/** Segundos que o backend mandou esperar para reenviar (429 AGUARDE). */
export function aguardar(e: unknown): number | null {
  return codigoDoErro(e) === 'AGUARDE' && e instanceof ApiError ? numero(objeto(e.body)?.aguardeSegundos) : null
}

/**
 * Código pendente (a sessão nunca confirmou o painel) ou a conta saiu da equipe: a sessão do painel acabou e a tela
 * volta para a entrada.
 */
export function perdeuOPainel(e: unknown): boolean {
  const codigo = codigoDoErro(e)
  if (codigo !== 'CODIGO_PENDENTE' && codigo !== 'SO_EQUIPE') return false
  perderSessao()
  return true
}

/** A mensagem do erro de uma tela do painel; se a sessão do painel acabou, volta para a entrada. */
export function erroDaTela(e: unknown): string {
  perdeuOPainel(e)
  return mensagemDoErro(e)
}
