/**
 * Regras da equipe (docs/modulos/fundacao.md, seção 7: R-PAP-1, R-PAP-2, R-PAP-3).
 * O banco aplica as mesmas regras nas funções de alteração; aqui elas existem puras,
 * para a interface avisar antes e para teste.
 */
import { ehPapel, temPermissao, type Papel, type Permissao } from './papeis';
import { OK, recusa, type Resultado } from './resultado';

export type EstadoVinculo = 'ativo' | 'desativado';

export interface Vinculo {
  id: string;
  contaId: string;
  estado: EstadoVinculo;
  papeis: readonly Papel[];
}

export interface Ator {
  contaId: string;
  papeis: readonly Papel[];
}

export type MotivoEquipe =
  | 'sem_permissao'
  | 'proprio_vinculo'
  | 'sem_papel'
  | 'papel_invalido'
  | 'ultimo_administrador'
  | 'vinculo_desativado'
  | 'ja_desativado'
  | 'ja_ativo';

function podeMexer(ator: Ator, alvo: Vinculo, permissao: Permissao): Resultado<MotivoEquipe> {
  if (!temPermissao(ator.papeis, permissao)) {
    return recusa('sem_permissao', 'Você não tem permissão para esta ação.');
  }
  if (ator.contaId === alvo.contaId) {
    return recusa('proprio_vinculo', 'Ninguém altera o próprio vínculo. Peça a outro administrador.');
  }
  return OK;
}

function administradoresAtivos(vinculos: readonly Vinculo[]): number {
  return vinculos.filter((v) => v.estado === 'ativo' && v.papeis.includes('administrador')).length;
}

export function validarAlteracaoDePapeis(args: {
  ator: Ator;
  alvo: Vinculo;
  novosPapeis: readonly string[];
  vinculosDoEscritorio: readonly Vinculo[];
}): Resultado<MotivoEquipe> {
  const { ator, alvo, novosPapeis, vinculosDoEscritorio } = args;
  const base = podeMexer(ator, alvo, 'equipe.papeis.alterar');
  if (!base.ok) return base;
  if (alvo.estado !== 'ativo') {
    return recusa('vinculo_desativado', 'Reative o vínculo antes de alterar os papéis.');
  }
  if (novosPapeis.length === 0) {
    return recusa('sem_papel', 'Todo membro ativo precisa de pelo menos um papel.');
  }
  if (!novosPapeis.every(ehPapel)) {
    return recusa('papel_invalido', 'Papel desconhecido.');
  }
  const perdeAdmin = alvo.papeis.includes('administrador') && !novosPapeis.includes('administrador');
  if (perdeAdmin && administradoresAtivos(vinculosDoEscritorio) <= 1) {
    return recusa('ultimo_administrador', 'O escritório precisa ter pelo menos um administrador ativo.');
  }
  return OK;
}

export function validarDesativacao(args: {
  ator: Ator;
  alvo: Vinculo;
  vinculosDoEscritorio: readonly Vinculo[];
}): Resultado<MotivoEquipe> {
  const { ator, alvo, vinculosDoEscritorio } = args;
  const base = podeMexer(ator, alvo, 'equipe.desativar');
  if (!base.ok) return base;
  if (alvo.estado === 'desativado') return recusa('ja_desativado', 'Este vínculo já está desativado.');
  if (alvo.papeis.includes('administrador') && administradoresAtivos(vinculosDoEscritorio) <= 1) {
    return recusa('ultimo_administrador', 'O escritório precisa ter pelo menos um administrador ativo.');
  }
  return OK;
}

export function validarReativacao(args: { ator: Ator; alvo: Vinculo }): Resultado<MotivoEquipe> {
  const base = podeMexer(args.ator, args.alvo, 'equipe.desativar');
  if (!base.ok) return base;
  if (args.alvo.estado === 'ativo') return recusa('ja_ativo', 'Este vínculo já está ativo.');
  return OK;
}
