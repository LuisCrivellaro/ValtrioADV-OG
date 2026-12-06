/**
 * Utilitários da demonstração do sistema (/sistema): seletores, avisos, pílulas deslizantes,
 * contadores do menu e o registro de ações que alimenta o log de auditoria da tela de Configurações.
 * Tudo acontece só no navegador, com dados fictícios.
 */
import { reducedMotion } from '../motion-prefs';

export const reduce = reducedMotion();
export const easing = 'cubic-bezier(0.16, 1, 0.3, 1)';

export const $ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) => root.querySelector<T>(sel);
export const $$ = <T extends Element = HTMLElement>(sel: string, root: ParentNode = document) =>
  Array.from(root.querySelectorAll<T>(sel));

/** Espera um pouco, ou nada com movimento reduzido. */
export const wait = (ms: number) => new Promise<void>((r) => window.setTimeout(r, reduce ? 0 : ms));

export const clock = new Intl.DateTimeFormat('pt-BR', { hour: '2-digit', minute: '2-digit' });

/** Reinicia uma animação de classe (ex.: "is-bump"). */
export function bump(el: Element | null | undefined, cls = 'is-bump') {
  if (!el) return;
  el.classList.remove(cls);
  void (el as HTMLElement).offsetWidth;
  el.classList.add(cls);
}

/* Avisos ------------------------------------------------------------------ */
const INFO =
  '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 16v-4"/><path d="M12 8h.01"/></svg>';

export function toast(message: string) {
  const box = $('[data-toasts]');
  if (!box) return;
  const el = document.createElement('div');
  el.className = 'sx-toast';
  el.innerHTML = `${INFO}<span></span>`;
  el.querySelector('span')!.textContent = message;
  box.append(el);
  while (box.children.length > 3) box.firstElementChild?.remove();
  window.setTimeout(() => {
    el.classList.add('is-out');
    window.setTimeout(() => el.remove(), reduce ? 0 : 300);
  }, 4600);
}

/* Pílula horizontal (abas, filtros) --------------------------------------- */
export function placeX(pill: HTMLElement | null, target: HTMLElement | null, instant = false) {
  if (!pill || !target || !target.offsetWidth) return;
  if (instant) pill.style.transition = 'none';
  pill.style.width = `${target.offsetWidth}px`;
  pill.style.transform = `translateX(${target.offsetLeft}px)`;
  if (instant) {
    void pill.offsetWidth;
    pill.style.transition = '';
  }
}

/* Contadores do menu ------------------------------------------------------ */
export function navCount(id: string, delta: number) {
  const el = $(`[data-nav-count="${id}"]`);
  if (!el) return;
  el.textContent = String(Math.max(0, Number(el.textContent) + delta));
  bump(el);
}

/* Log de auditoria -------------------------------------------------------- */
export type AuditEntry = { action: string; result: string };
/** Registra uma ação da visita. A tela de Configurações mostra no log de auditoria. */
export function audit(action: string, result = 'Simulado') {
  document.dispatchEvent(new CustomEvent<AuditEntry>('sx:audit', { detail: { action, result } }));
}

/* Busca e filtros --------------------------------------------------------- */
const isOut = (el: Element) => el.hasAttribute('data-hidden') || el.hasAttribute('data-filtered');

/** Mostra o aviso de "nada encontrado" de cada grupo quando todos os itens dele estão escondidos. */
export function refreshEmpties(root: ParentNode) {
  $$('[data-q-empty]', root).forEach((note) => {
    const items = $$('[data-q]', note.parentElement ?? root);
    note.hidden = !items.length || items.some((i) => !isOut(i));
  });
}

/* Animação FLIP para listas ------------------------------------------------- */
export function flipList(items: HTMLElement[], mutate: () => void, duration = 600) {
  const before = new Map(items.map((el) => [el, el.getBoundingClientRect()]));
  mutate();
  if (reduce) return;
  items.forEach((el) => {
    const a = before.get(el);
    if (!el.isConnected || !a) return;
    const b = el.getBoundingClientRect();
    const dy = a.top - b.top;
    const dx = a.left - b.left;
    if ((dx || dy) && b.width) el.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration, easing });
  });
}

/** Tira um item da lista com saída suave e reacomoda os vizinhos. */
export async function removeItem(el: HTMLElement) {
  const list = el.parentElement;
  if (!reduce) {
    await el.animate([{ opacity: 1, transform: 'none' }, { opacity: 0, transform: 'translateX(24px) scale(0.98)' }], { duration: 320, easing: 'ease-in', fill: 'forwards' }).finished;
  }
  const siblings = list ? (Array.from(list.children) as HTMLElement[]).filter((s) => s !== el) : [];
  flipList(siblings, () => el.remove(), 500);
}
