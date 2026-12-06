/**
 * Revelações no scroll e contadores.
 * - [data-reveal]: entra com fade, subida curta e desfoque (classe .is-in).
 * - [data-inview]: recebe .is-in ao entrar na tela (gatilho para animações em CSS).
 * - [data-count="128"]: conta de 0 até o valor; [data-decimals] e [data-suffix] opcionais.
 * Com movimento reduzido, tudo aparece no estado final.
 */
import { reducedMotion } from './motion-prefs';

const reduce = reducedMotion();

export function countUp(el: HTMLElement) {
  const target = Number(el.dataset.count ?? 0);
  const decimals = Number(el.dataset.decimals ?? 0);
  const fmt = (v: number) => v.toLocaleString('pt-BR', { minimumFractionDigits: decimals, maximumFractionDigits: decimals });
  if (reduce || target === 0) {
    el.textContent = fmt(target);
    return;
  }
  const duration = 1400;
  const start = performance.now();
  const tick = (now: number) => {
    const t = Math.min(1, (now - start) / duration);
    const eased = 1 - Math.pow(1 - t, 4);
    el.textContent = fmt(target * eased);
    if (t < 1) requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}

function init() {
  const targets = document.querySelectorAll<HTMLElement>('[data-reveal], [data-inview], [data-count]');
  if (reduce || !('IntersectionObserver' in window)) {
    targets.forEach((el) => {
      el.classList.add('is-in');
      if (el.dataset.count !== undefined) countUp(el);
    });
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        const el = entry.target as HTMLElement;
        el.classList.add('is-in');
        if (el.dataset.count !== undefined) countUp(el);
        io.unobserve(el);
      }
    },
    { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
  );
  targets.forEach((el) => io.observe(el));
}

init();
