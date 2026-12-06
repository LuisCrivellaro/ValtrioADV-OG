/**
 * Papéis padrão e permissões da fundação (docs/modulos/fundacao.md, seções 4 e 5;
 * docs/decisoes/0004-papeis-e-permissoes.md).
 *
 * Esta matriz é a fonte de verdade. O banco guarda uma cópia (tabela papel_permissoes)
 * e um teste de contrato em packages/db garante que as duas são iguais.
 */

export const PAPEIS = [
  'administrador',
  'advogado_responsavel',
  'advogado',
  'atendente',
  'operacoes',
] as const;

export type Papel = (typeof PAPEIS)[number];

export const PAPEL_INFO: Readonly<Record<Papel, { nome: string; juridico: boolean }>> = {
  administrador: { nome: 'Administrador', juridico: false },
  advogado_responsavel: { nome: 'Advogado responsável', juridico: true },
  advogado: { nome: 'Advogado', juridico: true },
  atendente: { nome: 'Atendente', juridico: false },
  operacoes: { nome: 'Operações', juridico: false },
};

export const PERMISSOES = [
  'escritorio.dados.editar',
  'escritorio.preferencias.editar',
  'filiais.gerenciar',
  'equipe.ver',
  'equipe.convidar',
  'equipe.papeis.alterar',
  'equipe.filiais.alterar',
  'equipe.desativar',
  'equipe.segundo_fator.redefinir',
  'auditoria.ver',
  'aprovacao.juridica',
] as const;

export type Permissao = (typeof PERMISSOES)[number];

const TODOS_VEEM_A_EQUIPE: readonly Permissao[] = ['equipe.ver'];

export const MATRIZ: Readonly<Record<Papel, readonly Permissao[]>> = {
  administrador: [
    'escritorio.dados.editar',
    'escritorio.preferencias.editar',
    'filiais.gerenciar',
    'equipe.ver',
    'equipe.convidar',
    'equipe.papeis.alterar',
    'equipe.filiais.alterar',
    'equipe.desativar',
    'equipe.segundo_fator.redefinir',
    'auditoria.ver',
  ],
  advogado_responsavel: ['escritorio.dados.editar', 'equipe.ver', 'auditoria.ver', 'aprovacao.juridica'],
  advogado: ['equipe.ver', 'aprovacao.juridica'],
  atendente: TODOS_VEEM_A_EQUIPE,
  operacoes: TODOS_VEEM_A_EQUIPE,
};

export function ehPapel(valor: string): valor is Papel {
  return (PAPEIS as readonly string[]).includes(valor);
}

/** Permissões somadas de todos os papéis de um vínculo. */
export function permissoesDe(papeis: readonly Papel[]): ReadonlySet<Permissao> {
  return new Set(papeis.flatMap((p) => MATRIZ[p]));
}

export function temPermissao(papeis: readonly Papel[], permissao: Permissao): boolean {
  return papeis.some((p) => MATRIZ[p].includes(permissao));
}

/** Papel jurídico é atributo do papel; só ele aprova (R-PAP-4). */
export function ehJuridico(papeis: readonly Papel[]): boolean {
  return papeis.some((p) => PAPEL_INFO[p].juridico);
}
