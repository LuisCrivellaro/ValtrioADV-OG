/**
 * Interação da demonstração do sistema (/sistema).
 * Tudo roda no navegador, com dados fictícios: nada é enviado, salvo ou aprovado de verdade.
 * A IA só coloca itens em "Preparado pela IA"; avançar para "Concluído" exige o clique em Aprovar.
 *
 * Cada módulo é uma seção [data-view]. O endereço (#atendimento, #producao…) escolhe qual aparece,
 * para o link poder ser compartilhado e o botão voltar do navegador funcionar.
 */
import { countUp } from './reveal';
import { $, $$, audit, clock, easing, navCount, placeX, reduce, refreshEmpties, toast } from './sx/ui';
import { initModules } from './sx/modulos';

type Kpi = { label: string; value: number; note: string; tone?: string };
type Incoming = { title: string; tag: string; code: string; who: string; feed: string; icon: string };

const app = document.querySelector<HTMLElement>('[data-app]');
const raw = document.getElementById('sx-data')?.textContent;

if (app && raw) {
  const data = JSON.parse(raw) as { kpis: Record<string, Kpi[]>; incoming: Incoming[] };

  /* Telas ------------------------------------------------------------------- */
  const views = $$('[data-view]');
  const viewIds = new Set(views.map((v) => v.dataset.view!));
  const viewEl = (id: string) => views.find((v) => v.dataset.view === id) ?? null;
  let current = 'assessor';
  const isAssessor = () => current === 'assessor';

  /* Menu lateral ------------------------------------------------------------ */
  const navPill = $('[data-nav-pill]');
  const navActive = () => $<HTMLElement>('.sx-nav-item[aria-current="page"]');
  /** Posiciona a pílula do menu em relação ao <nav>, que contém os dois grupos (Operação e Ajustes). */
  function placeNav(instant = false) {
    const nav = navPill?.parentElement;
    const target = navActive();
    if (!navPill || !nav || !target || !target.offsetHeight) return;
    const top = target.getBoundingClientRect().top - nav.getBoundingClientRect().top;
    if (instant) navPill.style.transition = 'none';
    navPill.style.height = `${target.offsetHeight}px`;
    navPill.style.transform = `translateY(${top}px)`;
    if (instant) {
      void navPill.offsetWidth;
      navPill.style.transition = '';
    }
  }

  const openBtn = $<HTMLButtonElement>('[data-sidebar-open]');
  const setMenu = (open: boolean) => {
    const wasOpen = app.classList.contains('is-menu');
    app.classList.toggle('is-menu', open);
    openBtn?.setAttribute('aria-expanded', String(open));
    if (open) {
      window.setTimeout(() => {
        placeNav(true);
        navActive()?.focus();
      }, 60);
    } else if (wasOpen && document.activeElement && $('[data-sidebar]')?.contains(document.activeElement)) {
      openBtn?.focus();
    }
  };
  openBtn?.addEventListener('click', () => setMenu(true));
  $('[data-sidebar-close]')?.addEventListener('click', () => setMenu(false));
  $('[data-scrim]')?.addEventListener('click', () => setMenu(false));
  $$<HTMLAnchorElement>('[data-module]').forEach((a) => a.addEventListener('click', () => setMenu(false)));

  $$<HTMLElement>('[data-demo-action]').forEach((b) =>
    b.addEventListener('click', () => toast(`${b.dataset.demoAction}: disponível no produto. Aqui é só uma demonstração com dados fictícios.`)),
  );

  /* Data, saudação e agenda ------------------------------------------------- */
  const now = new Date();
  const today = $('[data-today]');
  if (today) {
    const t = new Intl.DateTimeFormat('pt-BR', { weekday: 'long', day: 'numeric', month: 'long' }).format(now);
    today.textContent = t.charAt(0).toUpperCase() + t.slice(1);
  }
  const greeting = $('[data-greeting]');
  if (greeting) {
    const h = now.getHours();
    greeting.textContent = h < 12 ? 'Bom dia' : h < 18 ? 'Boa tarde' : 'Boa noite';
  }

  const toMin = (hhmm: string) => {
    const [h = 0, m = 0] = hhmm.split(':').map(Number);
    return h * 60 + m;
  };
  function placeNow() {
    const line = $('[data-now]');
    const items = $$('[data-agenda-item]');
    if (!line || !items.length || !items[0]!.offsetHeight) return;
    const d = new Date();
    let min = d.getHours() * 60 + d.getMinutes();
    // Fora do expediente, a demonstração usa um horário fictício para mostrar a linha do "agora".
    if (min < 8 * 60 || min > 18 * 60) min = 10 * 60 + 15;
    let top = (items.at(-1)!.offsetTop + items.at(-1)!.offsetHeight) - 1;
    for (const it of items) {
      const s = toMin(it.dataset.start ?? '0:0');
      const e = toMin(it.dataset.end ?? '0:0');
      it.classList.toggle('is-past', min >= e);
      it.classList.toggle('is-current', min >= s && min < e);
      if (min < s) {
        top = Math.min(top, it.offsetTop - 3);
      } else if (min < e) {
        top = it.offsetTop + ((min - s) / (e - s)) * it.offsetHeight;
      }
    }
    const firstAfter = items.find((it) => min < toMin(it.dataset.start ?? '0:0'));
    if (firstAfter) top = Math.min(top, firstAfter.offsetTop - 3);
    line.style.top = `${top}px`;
    line.classList.add('is-on');
  }
  window.setInterval(placeNow, 60_000);

  /* Filtro por etapa -------------------------------------------------------- */
  const chipsPill = $('[data-chips-pill]');
  const chipBtns = $$<HTMLButtonElement>('[data-view-btn]');
  let stage = chipBtns[0]?.dataset.viewBtn ?? 'todos';
  const boardOf = (id = stage) => $<HTMLElement>(`[data-board="${id}"]`);

  function setKpis(id: string, animate = true) {
    const list = data.kpis[id] ?? [];
    $$('[data-kpi]').forEach((card, i) => {
      const k = list[i];
      if (!k) return;
      const value = $('[data-kpi-value]', card)!;
      value.dataset.count = String(k.value);
      $('[data-kpi-note]', card)!.textContent = k.note;
      if (animate) {
        countUp(value);
        card.classList.remove('is-bump');
        void card.offsetWidth;
        card.classList.add('is-bump');
      } else value.textContent = String(k.value);
    });
  }
  function adjustKpi(key: string, delta: number) {
    const card = $(`[data-kpi="${key}"]`);
    const value = card && $('[data-kpi-value]', card);
    if (!card || !value) return;
    const next = Math.max(0, Number(value.dataset.count ?? value.textContent) + delta);
    value.dataset.count = String(next);
    value.textContent = String(next);
    card.classList.remove('is-bump');
    void card.offsetWidth;
    card.classList.add('is-bump');
    const list = data.kpis[stage];
    const k = list?.find((_, i) => $$('[data-kpi]')[i] === card);
    if (k) k.value = next;
  }

  chipBtns.forEach((b) =>
    b.addEventListener('click', () => {
      stage = b.dataset.viewBtn ?? 'todos';
      chipBtns.forEach((c) => c.setAttribute('aria-pressed', String(c === b)));
      placeX(chipsPill, b);
      b.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: reduce ? 'auto' : 'smooth' });
      $$('[data-board]').forEach((el) => (el.hidden = el.dataset.board !== stage));
      setKpis(stage);
      applySearch();
    }),
  );

  /* Abas ---------------------------------------------------------------------- */
  const tabsPill = $('[data-tabs-pill]');
  const tabs = $$<HTMLButtonElement>('[data-tab]');
  function selectTab(id: string, focus = false) {
    tabs.forEach((t) => {
      const on = t.dataset.tab === id;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      if (on) {
        placeX(tabsPill, t);
        if (focus) t.focus();
      }
    });
    $$('[data-panel]').forEach((p) => (p.hidden = p.dataset.panel !== id));
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => selectTab(t.dataset.tab!));
    t.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      const next = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length]!;
      selectTab(next.dataset.tab!, true);
    });
  });

  const scrollTo = (el: Element | null) => el?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
  $('[data-goto-approvals]')?.addEventListener('click', () => {
    selectTab('quadro');
    const col = $<HTMLElement>('[data-col="adv"]', boardOf()!);
    scrollTo(col);
    col?.animate(
      [{ boxShadow: '0 0 0 0 rgb(25 81 252 / 0.5)' }, { boxShadow: '0 0 0 12px rgb(25 81 252 / 0)' }],
      { duration: reduce ? 1 : 1200, easing: 'ease-out', iterations: reduce ? 1 : 2 },
    );
  });
  $$<HTMLElement>('[data-goto-tab]').forEach((b) =>
    b.addEventListener('click', () => {
      selectTab(b.dataset.gotoTab!);
      scrollTo($(`[data-panel="${b.dataset.gotoTab}"]`));
    }),
  );

  /* Busca --------------------------------------------------------------------- */
  const search = $<HTMLInputElement>('[data-search]');
  const searchLabel = $('.sx-search .sr-only');
  function refreshColumns(board: HTMLElement, bump?: HTMLElement) {
    $$('[data-col]', board).forEach((col) => {
      const cards = $$('[data-card]', col);
      const visible = cards.filter((c) => !c.hasAttribute('data-hidden'));
      col.classList.toggle('is-empty', visible.length === 0);
      const count = $('[data-col-count]', col)!;
      count.textContent = String(cards.length);
      if (bump === col) {
        count.classList.remove('is-bump');
        void count.offsetWidth;
        count.classList.add('is-bump');
      }
    });
  }
  /** Fora do Assessor: esconde os itens [data-q] da tela ativa que não contêm o texto. */
  function searchView(root: HTMLElement, q: string) {
    $$('[data-q]', root).forEach((el) => el.toggleAttribute('data-hidden', !!q && !(el.dataset.q ?? '').includes(q)));
    refreshEmpties(root);
  }
  function applySearch() {
    const q = (search?.value ?? '').trim().toLowerCase();
    if (!isAssessor()) {
      const root = viewEl(current);
      if (root) searchView(root, q);
      return;
    }
    $$('[data-card]').forEach((c) => c.toggleAttribute('data-hidden', !!q && !(c.dataset.search ?? '').includes(q)));
    let shown = 0;
    $$('[data-row]').forEach((r) => {
      const hide = (stage !== 'todos' && r.dataset.stage !== stage) || (!!q && !(r.dataset.search ?? '').includes(q));
      r.toggleAttribute('data-hidden', hide);
      if (!hide) shown++;
    });
    const empty = $('[data-table-empty]');
    if (empty) empty.hidden = shown > 0;
    $$('[data-board]').forEach((b) => refreshColumns(b));
  }
  search?.addEventListener('input', applySearch);
  search?.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      search.value = '';
      applySearch();
    }
  });
  document.addEventListener('keydown', (e) => {
    const typing = e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement;
    if (e.key === '/' && !typing) {
      e.preventDefault();
      search?.focus();
    }
    if (e.key === 'Escape' && app.classList.contains('is-menu')) setMenu(false);
  });

  /* Quadro: mover cartões com animação FLIP ----------------------------------- */
  function flip(board: HTMLElement, mutate: () => void) {
    const cards = $$('[data-card]', board);
    const before = new Map(cards.map((c) => [c, c.getBoundingClientRect()]));
    mutate();
    if (reduce) return;
    cards.forEach((c) => {
      const a = before.get(c);
      const b = c.getBoundingClientRect();
      if (!a || !a.width || !b.width) return;
      const dx = a.left - b.left;
      const dy = a.top - b.top;
      if (dx || dy) c.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 700, easing });
    });
  }

  const waitingEl = $('[data-waiting]');
  const setWaiting = (delta: number) => {
    if (waitingEl) waitingEl.textContent = String(Math.max(0, Number(waitingEl.textContent) + delta));
  };
  const feed = $('[data-feed]');
  const feedTpl = $<HTMLTemplateElement>('#tpl-feed');
  const iconTpl = $<HTMLTemplateElement>('#tpl-icons');
  function pushFeed(text: string, icon?: string) {
    if (!feed || !feedTpl) return;
    const item = feedTpl.content.firstElementChild!.cloneNode(true) as HTMLElement;
    $('[data-f="text"]', item)!.textContent = text;
    $('[data-f="when"]', item)!.textContent = clock.format(new Date());
    const svg = icon && iconTpl?.content.querySelector(`[data-icon="${icon}"] svg`);
    if (svg) $('.sx-feed-icon', item)?.replaceChildren(svg.cloneNode(true));
    feed.prepend(item);
    while (feed.children.length > 6) feed.lastElementChild?.remove();
  }

  $('[data-panel="quadro"]')?.addEventListener('click', (e) => {
    const btn = (e.target as Element).closest<HTMLButtonElement>('[data-act]');
    if (!btn) return;
    const card = btn.closest<HTMLElement>('[data-card]')!;
    const board = card.closest<HTMLElement>('[data-board]')!;
    const title = $('[data-f="title"]', card)?.textContent ?? '';
    const target = btn.dataset.act === 'review' ? 'adv' : 'done';
    const list = $(`[data-col="${target}"] [data-col-list]`, board)!;
    flip(board, () => {
      card.classList.remove('is-new');
      card.classList.add('is-moved');
      list.prepend(card);
    });
    refreshColumns(board, list.closest<HTMLElement>('[data-col]')!);

    if (target === 'adv') {
      adjustKpi('aprov', 1);
      setWaiting(1);
      navCount('aprovacoes', 1);
      toast('Enviado para a revisão de um advogado. Na demonstração, nada sai do navegador.');
      pushFeed(`Enviado para revisão: ${title}`, 'ListChecks');
      audit(`Enviou para revisão: ${title}`, 'Registrado');
    } else {
      const done = $('[data-f="done"]', card);
      if (done) done.textContent = 'Aprovado por você agora';
      card.classList.remove('is-approved');
      void card.offsetWidth;
      card.classList.add('is-approved');
      adjustKpi('aprov', -1);
      setWaiting(-1);
      navCount('aprovacoes', -1);
      toast('Aprovado (simulação). No sistema, a aprovação fica presa a esta versão: se o conteúdo mudar, volta para revisão.');
      pushFeed(`Você aprovou: ${title}`, 'ListChecks');
      audit(`Aprovou no Assessor: ${title}`, 'Concluído');
    }
    // Mantém o foco num lugar previsível depois que o botão some.
    card.tabIndex = -1;
    card.focus({ preventScroll: true });
  });

  // Decisões tomadas na tela de Aprovações refletem no resumo e no indicador do Assessor.
  document.addEventListener('sx:aprov', (e) => {
    const delta = Number((e as CustomEvent<number>).detail) || 0;
    setWaiting(delta);
    adjustKpi('aprov', delta);
  });

  /* Simulação ao vivo: a IA prepara trabalho novo --------------------------------- */
  const cardTpl = $<HTMLTemplateElement>('#tpl-card');
  const simBtn = $<HTMLButtonElement>('[data-sim-toggle]');
  const simLabel = $('[data-sim-label]');
  let running = !reduce;
  let next = 0;
  let hovering = false;
  const quadro = $('[data-panel="quadro"]');
  quadro?.addEventListener('pointerenter', () => (hovering = true));
  quadro?.addEventListener('pointerleave', () => (hovering = false));

  const syncSim = () => {
    simBtn?.setAttribute('aria-pressed', String(!running));
    if (simLabel) simLabel.textContent = running ? 'Pausar simulação' : 'Retomar simulação';
  };
  syncSim();
  simBtn?.addEventListener('click', () => {
    running = !running;
    syncSim();
    toast(running ? 'Simulação retomada: a IA volta a preparar itens de exemplo.' : 'Simulação pausada. Nada novo vai aparecer até você retomar.');
  });

  function arrive() {
    const board = boardOf();
    const item = data.incoming[next % data.incoming.length];
    if (!board || !cardTpl || !item) return;
    next++;
    const card = cardTpl.content.firstElementChild!.cloneNode(true) as HTMLElement;
    $('[data-f="title"]', card)!.textContent = item.title;
    $('[data-f="tag"]', card)!.textContent = item.tag;
    $('[data-f="code"]', card)!.textContent = item.code;
    $('[data-f="who"]', card)!.textContent = item.who;
    card.dataset.search = `${item.title} ${item.tag} ${item.code}`.toLowerCase();
    card.classList.add('is-new');
    const list = $('[data-col="ia"] [data-col-list]', board)!;
    flip(board, () => {
      list.prepend(card);
      const cards = $$('[data-card]', list);
      if (cards.length > 5) cards.at(-1)?.remove();
    });
    window.setTimeout(() => card.classList.remove('is-new'), 6000);
    applySearch();
    refreshColumns(board, list.closest<HTMLElement>('[data-col]')!);
    pushFeed(item.feed, item.icon);
  }
  window.setInterval(() => {
    // A simulação só roda com o Assessor na tela.
    if (running && !hovering && isAssessor() && document.visibilityState === 'visible') arrive();
  }, 7000);

  /* Roteador por endereço -------------------------------------------------------- */
  const shows = initModules();
  const crumb = $('[data-crumb]');
  const crumbIcons = $$('[data-crumb-icon]');
  const labelOf = (id: string) => $<HTMLElement>(`[data-module="${id}"]`)?.dataset.label ?? id;

  function showView(id: string, instant: boolean) {
    if (id === 'assessor') {
      placeX(chipsPill, $<HTMLElement>('[data-view-btn][aria-pressed="true"]'), instant);
      placeX(tabsPill, $<HTMLElement>('[data-tab][aria-selected="true"]'), instant);
      placeNow();
    } else shows[id]?.(instant);
  }

  function go(id: string, opts: { instant?: boolean; focus?: boolean } = {}) {
    const { instant = false, focus = true } = opts;
    const root = viewEl(id);
    if (!root) return;
    const changed = id !== current;
    current = id;

    views.forEach((v) => (v.hidden = v !== root));
    $$('[data-module]').forEach((a) => {
      if (a.dataset.module === id) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    placeNav(instant);

    const label = labelOf(id);
    if (crumb) crumb.textContent = label;
    crumbIcons.forEach((i) => (i.hidden = i.dataset.crumbIcon !== id));

    // A busca vale só para a tela ativa: limpa o que sobrou da anterior.
    const hint = root.dataset.searchHint ?? 'Buscar…';
    if (search) {
      search.placeholder = hint;
      search.value = '';
    }
    if (searchLabel) searchLabel.textContent = hint.replace(/…$/, '');
    $$('[data-q][data-hidden]').forEach((el) => el.removeAttribute('data-hidden'));
    views.forEach((v) => refreshEmpties(v));
    applySearch();

    document.title = id === 'assessor' ? 'Demonstração do sistema · Valtrio ADV' : `${label} · Demonstração · Valtrio ADV`;

    if (changed) window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    if (focus) {
      const heading = id === 'assessor' ? $('#sx-hello-title') : $(`#sx-${id}-title`);
      heading?.focus({ preventScroll: true });
    }
    showView(id, instant);
    setMenu(false);
  }

  const fromHash = () => decodeURIComponent(location.hash.slice(1));
  window.addEventListener('hashchange', () => {
    const id = fromHash();
    // O link de pular conteúdo usa #conteudo: endereços que não são telas ficam como estão.
    if (!id) go('assessor');
    else if (viewIds.has(id)) go(id);
  });

  /* Posições iniciais e redimensionamento --------------------------------------- */
  const layout = (instant: boolean) => {
    placeNav(instant);
    showView(current, instant);
  };
  const start = fromHash();
  go(viewIds.has(start) ? start : 'assessor', { instant: true, focus: false });
  document.fonts?.ready.then(() => layout(true));
  let rt = 0;
  window.addEventListener('resize', () => {
    window.clearTimeout(rt);
    rt = window.setTimeout(() => layout(true), 120);
  });
  $$('[data-board]').forEach((b) => refreshColumns(b));
}
