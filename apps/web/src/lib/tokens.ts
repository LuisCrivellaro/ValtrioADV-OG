import 'server-only';
import { createHash, randomBytes, randomInt } from 'node:crypto';
import {
  ALFABETO_CODIGO,
  QUANTIDADE_CODIGOS_RECUPERACAO,
  formatarCodigoRecuperacao,
  normalizarCodigoRecuperacao,
} from '@valtrio/dominio';

export function resumo(texto: string): string {
  return createHash('sha256').update(texto, 'utf8').digest('hex');
}

/** Token de convite: 256 bits aleatórios. Só o resumo vai para o banco (R-CON-2). */
export function novoTokenDeConvite(): { token: string; hash: string } {
  const token = randomBytes(32).toString('base64url');
  return { token, hash: resumo(token) };
}

/** 10 códigos de 10 caracteres (cerca de 49 bits cada). */
export function novosCodigosDeRecuperacao(): { codigos: string[]; hashes: string[] } {
  const codigos = new Set<string>();
  while (codigos.size < QUANTIDADE_CODIGOS_RECUPERACAO) {
    let c = '';
    for (let i = 0; i < 10; i++) c += ALFABETO_CODIGO[randomInt(ALFABETO_CODIGO.length)];
    codigos.add(c);
  }
  const lista = [...codigos];
  return {
    codigos: lista.map(formatarCodigoRecuperacao),
    hashes: lista.map((c) => resumo(normalizarCodigoRecuperacao(c))),
  };
}
