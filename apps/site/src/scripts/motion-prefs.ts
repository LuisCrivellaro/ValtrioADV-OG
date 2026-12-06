/** Preferência de movimento reduzido, consultada por todos os scripts de animação. */
export const reducedMotion = (): boolean =>
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;
