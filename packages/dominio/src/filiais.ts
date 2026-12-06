/** Visibilidade por filial (docs/modulos/fundacao.md, seção 4, R-FIL-1 e R-FIL-2). */

export interface EscopoDeFilial {
  restritoAFiliais: boolean;
  filiais: readonly string[];
}

/**
 * Diz se um dado ligado a uma filial (ou a nenhuma) passa pelo filtro de filial.
 * Isso só restringe: o papel continua decidindo se a pessoa pode ver o dado.
 */
export function visivelPelaFilial(escopo: EscopoDeFilial, filialDoDado: string | null): boolean {
  if (filialDoDado === null) return true;
  if (!escopo.restritoAFiliais) return true;
  return escopo.filiais.includes(filialDoDado);
}
