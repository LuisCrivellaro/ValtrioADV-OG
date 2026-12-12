/**
 * Interações das telas de módulo da demonstração (/sistema).
 * Cada função liga uma tela e devolve o que fazer quando ela aparece (posicionar pílulas, rolar a conversa).
 * Regras respeitadas: a IA só prepara; quem aprova é uma pessoa; nada é enviado, assinado ou protocolado de verdade.
 */
import { $, $$, audit, bump, clock, navCount, placeX, reduce, refreshEmpties, removeItem, toast, wait } from './ui';

type Show = (instant: boolean) => void;
type Init = (root: HTMLElement) => Show | void;

const USER = 'Dra. Marina';

/* Atendimento ---------------------------------------------------------------- */
const atendimento: Init = (root) => {
  const convBtns = $$<HTMLButtonElement>('[data-conv]', root);
  const composer = $<HTMLTextAreaElement>('[data-composer]', root)!;
  const send = $<HTMLButtonElement>('[data-send]', root)!;
  const hint = $('[data-composer-hint]', root)!;
  const defaultHint = hint.textContent ?? '';
  let active = convBtns[0]?.dataset.conv ?? '';
  const thread = (id = active) => $<HTMLElement>(`[data-thread="${id}"]`, root)!;
  const nameOf = (id = active) => $('.text-\\[15px\\]', thread(id))?.textContent ?? '';

  const scrollMsgs = (smooth = false) => {
    const list = $('[data-msgs]', thread());
    list?.scrollTo({ top: list.scrollHeight, behavior: smooth && !reduce ? 'smooth' : 'auto' });
  };

  function addMsg(id: string, from: 'equipe' | 'assistente' | 'sistema', text: string, note?: string) {
    const list = $('[data-msgs]', thread(id))!;
    const li = document.createElement('li');
    li.className = `sx-msg sx-msg--${from} is-live`;
    if (from === 'sistema') {
      li.innerHTML = '<p class="sx-msg-system"></p>';
      li.querySelector('p')!.textContent = text;
    } else {
      li.innerHTML = '<div class="sx-bubble"><span class="sx-bubble-who"></span><p></p><span class="sx-bubble-at tabular"></span></div>';
      li.querySelector('.sx-bubble-who')!.textContent = from === 'equipe' ? USER : 'Assistente virtual';
      li.querySelector('p')!.textContent = text;
      li.querySelector('.sx-bubble-at')!.textContent = note ? `${clock.format(new Date())} · ${note}` : clock.format(new Date());
    }
    list.append(li);
    if (id === active) scrollMsgs(true);
    const preview = $('[data-conv-preview]', convBtns.find((b) => b.dataset.conv === id));
    if (preview && from !== 'sistema') preview.textContent = text;
  }

  function select(id: string) {
    active = id;
    convBtns.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.conv === id)));
    $$('[data-thread]', root).forEach((t) => (t.hidden = t.dataset.thread !== id));
    $$('[data-info]', root).forEach((t) => (t.hidden = t.dataset.info !== id));
    const btn = convBtns.find((b) => b.dataset.conv === id);
    $('[data-unread-badge]', btn)?.remove();
    btn?.closest('li')?.removeAttribute('data-unread');
    composer.value = '';
    validate();
    scrollMsgs();
  }
  convBtns.forEach((b) => b.addEventListener('click', () => select(b.dataset.conv!)));

  // Filtros da fila
  const filters = $$<HTMLButtonElement>('[data-conv-filter]', root);
  filters.forEach((f) =>
    f.addEventListener('click', () => {
      filters.forEach((x) => x.setAttribute('aria-pressed', String(x === f)));
      const kind = f.dataset.convFilter;
      $$('.sx-convs > li', root).forEach((li) => {
        const out = (kind === 'unread' && !li.hasAttribute('data-unread')) || (kind === 'alta' && li.dataset.urgency !== 'alta');
        li.toggleAttribute('data-filtered', out);
      });
      refreshEmpties(root);
    }),
  );

  // Modo da assistente e "assumir conversa"
  const modeText: Record<string, string> = {
    off: 'Assistente desligada nesta conversa: só a equipe responde.',
    suggest: 'Modo sugerir: a assistente prepara a resposta e alguém da equipe decide se envia.',
    auto: 'Modo automático: a assistente responde dentro das regras. Pergunta jurídica continua indo para a equipe.',
  };
  function setMode(seg: HTMLElement, mode: string) {
    const btns = $$<HTMLButtonElement>('[data-mode-btn]', seg);
    btns.forEach((b) => b.setAttribute('aria-checked', String(b.dataset.modeBtn === mode)));
    const i = btns.findIndex((b) => b.dataset.modeBtn === mode);
    seg.style.setProperty('--i', String(Math.max(0, i)));
  }
  // Pausa geral: nenhuma conversa recebe resposta automática. Os modos de cada conversa ficam
  // guardados como estão e voltam ao retomar. Os botões estão no cabeçalho, na faixa e no menu lateral.
  const html = document.documentElement;
  const paused = () => html.hasAttribute('data-assist-paused');
  const toggles = $$<HTMLButtonElement>('[data-assist-toggle]');
  function setPaused(on: boolean) {
    html.toggleAttribute('data-assist-paused', on);
    toggles.forEach((b) => b.hasAttribute('aria-pressed') && b.setAttribute('aria-pressed', String(on)));
    $$('[data-msgs] .sx-bubble--typing', root).forEach((el) => el.closest('li')?.remove());
    if (on) {
      toast('Assistente pausada em todas as conversas. Nada é respondido automaticamente até alguém retomar.');
      audit('Pausou a assistente de atendimento em todas as conversas');
    } else {
      toast('Assistente retomada. Cada conversa volta ao modo que tinha antes da pausa.');
      audit('Retomou a assistente de atendimento');
    }
  }
  toggles.forEach((b) => b.addEventListener('click', () => setPaused(!paused())));

  root.addEventListener('click', (e) => {
    const t = e.target as Element;
    const modeBtn = t.closest<HTMLButtonElement>('[data-mode-btn]');
    if (modeBtn) {
      const seg = modeBtn.closest<HTMLElement>('[data-mode]')!;
      if (paused()) {
        toast('A assistente está pausada em todas as conversas. Retome para mudar o modo.');
        return;
      }
      if (seg.hasAttribute('data-taken')) {
        toast('A equipe assumiu esta conversa. Devolva à assistente para mudar o modo.');
        return;
      }
      setMode(seg, modeBtn.dataset.modeBtn!);
      toast(modeText[modeBtn.dataset.modeBtn!] ?? '');
      audit(`Mudou o modo da assistente para "${modeBtn.textContent?.trim()}" na conversa de ${nameOf()}`);
      return;
    }
    const take = t.closest<HTMLButtonElement>('[data-takeover]');
    if (take) {
      const th = take.closest<HTMLElement>('[data-thread]')!;
      const seg = $<HTMLElement>('[data-mode]', th)!;
      const taken = seg.hasAttribute('data-taken');
      seg.toggleAttribute('data-taken', !taken);
      take.setAttribute('aria-pressed', String(!taken));
      $('[data-takeover-label]', take)!.textContent = taken ? 'Assumir conversa' : 'Devolver à assistente';
      if (taken) {
        setMode(seg, 'suggest');
        addMsg(
          th.dataset.thread!,
          'sistema',
          paused()
            ? 'Conversa devolvida à assistente, no modo sugerir. Ela só volta a atender quando a pausa geral terminar.'
            : 'A assistente voltou a atender, no modo sugerir.',
        );
        audit(`Devolveu a conversa de ${nameOf()} à assistente`);
      } else {
        setMode(seg, 'off');
        addMsg(th.dataset.thread!, 'sistema', `${USER} assumiu a conversa. A assistente fica pausada até alguém retomar.`);
        audit(`Assumiu a conversa de ${nameOf()}`);
      }
    }
  });

  // Mensagens prontas e envio simulado
  function validate() {
    const fields = composer.value.match(/\{[^}]+\}/g);
    send.disabled = !composer.value.trim() || !!fields;
    hint.textContent = fields ? `Preencha ${fields.join(', ')} para liberar o envio.` : defaultHint;
    hint.classList.toggle('is-warn', !!fields);
  }
  $$<HTMLButtonElement>('[data-template]', root).forEach((b) =>
    b.addEventListener('click', () => {
      const missing = $$('.sx-check.is-missing .flex-1', $(`[data-info="${active}"]`, root)!).map((s) => s.textContent?.toLowerCase());
      composer.value = (b.dataset.text ?? '')
        .replaceAll('{nome}', thread().dataset.first ?? '')
        .replaceAll('{documentos_faltantes}', missing.length ? missing.join(', ') : 'nenhum documento pendente');
      validate();
      composer.focus();
      bump(composer.parentElement, 'is-filled');
    }),
  );
  composer.addEventListener('input', validate);
  composer.addEventListener('keydown', (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (!send.disabled) send.click();
    }
  });
  send.addEventListener('click', () => {
    const text = composer.value.trim();
    if (!text) return;
    addMsg(active, 'equipe', text, 'não enviada · demonstração');
    composer.value = '';
    validate();
    toast('Mensagem registrada só nesta tela. Na demonstração, nada chega ao cliente.');
    audit(`Mensagem para ${nameOf()}`, 'Não enviada (demonstração)');
  });

  // Um momento "ao vivo": a assistente responde a dúvida não jurídica da primeira conversa.
  let played = false;
  async function liveMoment() {
    if (played || reduce) return;
    played = true;
    await wait(2200);
    const id = convBtns[0]?.dataset.conv;
    if (!id) return;
    const seg = $<HTMLElement>('[data-mode]', thread(id));
    const silent = () => !seg || paused() || seg.hasAttribute('data-taken') || $('[aria-checked="true"]', seg)?.getAttribute('data-mode-btn') === 'off';
    if (silent()) return;
    const list = $('[data-msgs]', thread(id))!;
    const typing = document.createElement('li');
    typing.className = 'sx-msg sx-msg--assistente is-live';
    typing.innerHTML = '<div class="sx-bubble sx-bubble--typing" aria-label="A assistente está digitando"><i></i><i></i><i></i></div>';
    list.append(typing);
    if (id === active) scrollMsgs(true);
    await wait(1800);
    typing.remove();
    // Se alguém pausou, assumiu ou desligou enquanto ela "digitava", a resposta não sai.
    if (silent()) return;
    addMsg(id, 'assistente', 'Consegue, sim! Pode mandar a foto do RG por aqui. A equipe confere o documento antes de usar. Sobre a pensão, quem responde é a equipe do escritório.');
  }

  return () => {
    scrollMsgs();
    void liveMoment();
  };
};

/* Clientes ------------------------------------------------------------------- */
const clientes: Init = (root) => {
  const btns = $$<HTMLButtonElement>('[data-client]', root);
  btns.forEach((b) =>
    b.addEventListener('click', () => {
      btns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      $$('[data-client-sheet]', root).forEach((s) => (s.hidden = s.dataset.clientSheet !== b.dataset.client));
      if (window.innerWidth < 1024) $('.sx-sheet', root)?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
    }),
  );
};

/* Produção ------------------------------------------------------------------- */
const producao: Init = (root) => {
  const approveBtn = $<HTMLButtonElement>('[data-approve-checklist]', root)!;
  const startBtn = $<HTMLButtonElement>('[data-start-production]', root)!;
  const exports = $$<HTMLButtonElement>('[data-export]', root);
  const hintEl = $('[data-draft-hint]', root)!;
  const steps = (id: string, cls: string) => $(`[data-step="${id}"]`, root)?.classList.add(cls);
  const stepsReset = (id: string) => $(`[data-step="${id}"]`, root)?.classList.remove('is-current');

  function approveChecklist(fromHere: boolean) {
    if (approveBtn.disabled) return;
    approveBtn.disabled = true;
    approveBtn.lastChild!.textContent = 'Checklist aprovada';
    const badge = $('[data-check-badge]', root)!;
    badge.classList.add('is-ok');
    $('[data-check-label]', badge)!.textContent = 'Aprovada · v2 · 4be20d';
    bump(badge, 'is-stamp');
    startBtn.disabled = false;
    bump(startBtn, 'is-ready');
    hintEl.textContent = 'Produção liberada. Ela só começa quando alguém clicar em "Iniciar produção".';
    stepsReset('checklist');
    steps('checklist', 'is-done');
    steps('producao', 'is-current');
    if (fromHere) {
      toast('Checklist aprovada (simulação). Se algum documento mudar, a aprovação cai e volta para revisão.');
      audit('Aprovou a checklist do CASO-0419 (v2 · 4be20d)');
      document.dispatchEvent(new CustomEvent('sx:approved', { detail: { id: 'a1', from: 'producao' } }));
    }
  }
  approveBtn.addEventListener('click', () => approveChecklist(true));
  document.addEventListener('sx:approved', (e) => {
    const d = (e as CustomEvent<{ id: string; from: string }>).detail;
    if (d.id === 'a1' && d.from !== 'producao') approveChecklist(false);
  });

  startBtn.addEventListener('click', async () => {
    startBtn.disabled = true;
    startBtn.classList.add('is-busy');
    startBtn.lastChild!.textContent = 'Escrevendo rascunho…';
    hintEl.textContent = 'A IA escreve a partir dos fatos e documentos do caso. Onde falta dado, ela deixa um marcador.';
    audit('Iniciou a produção do CASO-0419');
    $('[data-paper-empty]', root)!.hidden = true;
    const body = $('[data-paper-body]', root)!;
    body.hidden = false;
    for (const block of $$('[data-draft-block], .sx-draft-flag', body)) {
      await wait(420);
      block.classList.add('is-in');
    }
    startBtn.classList.remove('is-busy');
    startBtn.lastChild!.textContent = 'Rascunho pronto';
    exports.forEach((b) => (b.disabled = false));
    stepsReset('producao');
    steps('producao', 'is-done');
    steps('exportar', 'is-current');
    hintEl.textContent = 'Rascunho pronto. Ele segue para a auditoria e a revisão humana antes de qualquer protocolo.';
    toast('Rascunho da minuta pronto (simulação). Ele ainda precisa de auditoria e aprovação.');
  });
  exports.forEach((b) =>
    b.addEventListener('click', () => {
      toast(`Exportação em ${b.dataset.export} simulada: na demonstração nenhum arquivo é gerado.`);
      audit(`Exportou a minuta do CASO-0419 em ${b.dataset.export}`, 'Simulado');
    }),
  );
};

/* Aprovações ----------------------------------------------------------------- */
const aprovacoes: Init = (root) => {
  const left = $('[data-approvals-left]', root)!;
  const decided = $('[data-decided]', root)!;
  const labels: Record<string, { stamp: string; cls: string; toast: string; log: string }> = {
    approve: { stamp: 'Aprovado', cls: 'is-approve', toast: 'Aprovado (simulação). A aprovação vale só para esta versão: qualquer mudança no texto pede nova aprovação.', log: 'Aprovou' },
    fix: { stamp: 'Correção pedida', cls: 'is-fix', toast: 'Pedido de correção registrado. O material volta para quem preparou, com a versão marcada.', log: 'Pediu correção em' },
    reject: { stamp: 'Recusado', cls: 'is-reject', toast: 'Recusa registrada. Nada sai para o cliente nem segue no fluxo.', log: 'Recusou' },
  };

  async function decide(li: HTMLElement, kind: string, silent = false) {
    if (li.classList.contains('is-decided')) return;
    const l = labels[kind]!;
    li.classList.add('is-decided', l.cls);
    $('[data-stamp-text]', li)!.textContent = l.stamp;
    $$<HTMLButtonElement>('button', li).forEach((b) => (b.disabled = true));
    const title = $('.text-\\[15px\\]', li)?.textContent ?? '';
    const version = $('.sx-version', li)?.textContent ?? '';
    const who = li.dataset.who!;

    left.textContent = String(Math.max(0, Number(left.textContent) - 1));
    bump(left.parentElement);
    navCount('aprovacoes', -1);
    const row = $(`[data-lawyer="${who}"]`, root);
    if (row) {
      const n = $('[data-lawyer-n]', row)!;
      const next = Math.max(0, Number(n.textContent) - 1);
      n.textContent = String(next);
      $('[data-lawyer-bar]', row)?.style.setProperty('--w', String(next / 2));
    }
    if (!silent) {
      toast(l.toast);
      audit(`${l.log} ${title} (${version})`, kind === 'approve' ? 'Concluído' : 'Registrado');
    }
    if (kind === 'approve') {
      document.dispatchEvent(new CustomEvent('sx:approved', { detail: { id: li.dataset.approval, from: 'aprovacoes' } }));
    }
    document.dispatchEvent(new CustomEvent('sx:aprov', { detail: -1 }));

    const item = document.createElement('li');
    item.className = `sx-decided ${l.cls}`;
    item.innerHTML = '<b></b><span></span>';
    item.querySelector('b')!.textContent = l.stamp;
    item.querySelector('span')!.textContent = `${title} · ${version}`;
    decided.prepend(item);
    $('[data-decided-empty]', root)!.hidden = true;

    await wait(1100);
    await removeItem(li);
    if (!$('[data-approval]', root)) $('[data-all-clear]', root)!.hidden = false;
  }

  root.addEventListener('click', (e) => {
    const btn = (e.target as Element).closest<HTMLButtonElement>('[data-decide]');
    const li = btn?.closest<HTMLElement>('[data-approval]');
    if (btn && li) void decide(li, btn.dataset.decide!);
  });
  document.addEventListener('sx:approved', (e) => {
    const d = (e as CustomEvent<{ id: string; from: string }>).detail;
    const li = $<HTMLElement>(`[data-approval="${d.id}"]`, root);
    if (li && d.from !== 'aprovacoes') void decide(li, 'approve', true);
  });
};

/* Auditoria ------------------------------------------------------------------ */
const auditoria: Init = (root) => {
  const leftEl = $('[data-changes-left]', root)!;
  const validate = $<HTMLButtonElement>('[data-validate]', root)!;
  const score = $('[data-audit-score]', root)!;
  const okEl = $('[data-audit-ok]', root)!;
  const total = $$('[data-cat]', root).length;
  let accepted = 0;

  root.addEventListener('click', (e) => {
    const btn = (e.target as Element).closest<HTMLButtonElement>('[data-change-act]');
    const li = btn?.closest<HTMLElement>('[data-change]');
    if (!btn || !li || li.classList.contains('is-done')) return;
    const accept = btn.dataset.changeAct === 'accept';
    li.classList.add('is-done', accept ? 'is-accepted' : 'is-rejected');
    $('[data-change-actions]', li)!.hidden = true;
    const result = $('[data-change-result]', li)!;
    result.textContent = accept ? 'Aceita por você: o texto proposto entra numa nova versão da minuta.' : 'Rejeitada por você: o texto atual fica como está.';
    result.hidden = false;

    const cat = $(`[data-cat="${li.dataset.category}"]`, root);
    if (cat) {
      if (accept) {
        accepted++;
        cat.classList.replace('is-flag', 'is-ok');
        $('[data-cat-tag]', cat)!.textContent = 'Corrigido';
        const ok = Number(okEl.textContent) + 1;
        okEl.textContent = String(ok);
        score.style.setProperty('--val', String(ok / total));
        bump(score);
      } else {
        cat.classList.add('is-kept');
        $('[data-cat-tag]', cat)!.textContent = 'Mantido';
      }
      bump(cat, 'is-flash');
    }
    const left = Math.max(0, Number(leftEl.textContent) - 1);
    leftEl.textContent = String(left);
    audit(`${accept ? 'Aceitou' : 'Rejeitou'} a mudança em "${li.dataset.category}" (CASO-0409)`, 'Registrado');
    if (left === 0) {
      validate.disabled = false;
      bump(validate, 'is-ready');
      $('[data-validate-hint]', root)!.textContent = 'Tudo decidido. Falta a sua validação.';
    }
  });

  validate.addEventListener('click', () => {
    validate.disabled = true;
    validate.lastChild!.textContent = 'Auditoria validada';
    const verdict = $('[data-verdict]', root)!;
    verdict.classList.add('is-ok');
    $('[data-verdict-text]', verdict)!.textContent =
      accepted === 2 ? `Apta para protocolo · validada por ${USER}` : `Apta com ressalvas mantidas · validada por ${USER}`;
    bump(verdict, 'is-stamp');
    $('[data-validate-hint]', root)!.textContent = 'Validação humana registrada (simulação).';
    toast('Auditoria validada (simulação). A peça ainda passa pela aprovação da minuta antes do protocolo.');
    audit('Validou a auditoria do CASO-0409');
  });
};

/* Protocolo ------------------------------------------------------------------ */
const protocolo: Init = (root) => {
  const stepper = $('[data-stepper]', root)!;
  const items = $$('[data-step-i]', root);
  const next = $<HTMLButtonElement>('[data-prot-next]', root)!;
  const back = $<HTMLButtonElement>('[data-prot-back]', root)!;
  const label = $('[data-prot-next-label]', root)!;
  const hint = $('[data-prot-hint]', root)!;
  const labels = ['Conferência ok, seguir', 'Dados conferidos, seguir', 'Registro feito, seguir', 'Confirmar protocolo'];
  let step = 0;
  let armed = false;

  function render() {
    items.forEach((li, i) => {
      li.classList.toggle('is-done', i < step);
      li.classList.toggle('is-current', i === step);
    });
    stepper.style.setProperty('--p', String(Math.min(step, items.length - 1) / (items.length - 1)));
    $$('[data-pane]', root).forEach((p) => (p.hidden = Number(p.dataset.pane) !== step));
    label.textContent = labels[step] ?? '';
    next.hidden = step >= items.length;
    back.hidden = step === 0 || step >= items.length;
    next.classList.remove('is-armed');
    armed = false;
    hint.textContent = '';
  }

  next.addEventListener('click', () => {
    if (step === items.length - 1 && !armed) {
      armed = true;
      next.classList.add('is-armed');
      label.textContent = 'Confirmar de novo';
      hint.textContent = 'Segundo passo: confirme de novo para registrar a sua decisão.';
      return;
    }
    step++;
    render();
    if (step === items.length) {
      const badge = $('[data-prot-badge]', root)!;
      $('[data-prot-label]', badge)!.textContent = 'Aguardando recibo';
      bump(badge, 'is-stamp');
      toast('Confirmação registrada (simulação). Sem o recibo do tribunal, o protocolo não aparece como feito.');
      audit('Confirmou o protocolo do CASO-0391', 'Aguardando recibo do tribunal');
    }
  });
  back.addEventListener('click', () => {
    step = Math.max(0, step - 1);
    render();
  });
  render();
};

/* Andamentos ----------------------------------------------------------------- */
const andamentos: Init = (root) => {
  const unreadEl = $('[data-mv-unread]', root)!;
  const filters = $$<HTMLButtonElement>('[data-mv-filter]', root);
  let filter = 'all';
  const apply = () => {
    $$('[data-move]', root).forEach((li) => {
      const out =
        (filter === 'unread' && !li.classList.contains('is-unread')) ||
        (filter === 'event' && !['Audiência', 'Perícia', 'Julgamento'].includes(li.dataset.type ?? '')) ||
        (filter === 'deadline' && !li.hasAttribute('data-has-deadline'));
      li.toggleAttribute('data-filtered', out);
    });
    refreshEmpties(root);
  };
  filters.forEach((f) =>
    f.addEventListener('click', () => {
      filter = f.dataset.mvFilter ?? 'all';
      filters.forEach((x) => x.setAttribute('aria-pressed', String(x === f)));
      apply();
    }),
  );

  root.addEventListener('click', async (e) => {
    const btn = (e.target as Element).closest<HTMLButtonElement>('[data-mv-act]');
    const li = btn?.closest<HTMLElement>('[data-move]');
    if (!btn || !li) return;
    const code = $('.tabular + span .tabular', li)?.textContent ?? '';
    const act = btn.dataset.mvAct;
    const markRead = () => {
      if (!li.classList.contains('is-unread')) return;
      li.classList.remove('is-unread');
      $('[data-read-state]', li)!.textContent = 'Lido';
      const r = $<HTMLButtonElement>('[data-mv-act="read"]', li);
      if (r) r.hidden = true;
      unreadEl.textContent = String(Math.max(0, Number(unreadEl.textContent) - 1));
      bump(unreadEl.parentElement);
    };
    if (act === 'read') {
      markRead();
      apply();
    } else if (act === 'done') {
      markRead();
      navCount('andamentos', -1);
      toast('Andamento concluído (simulação).');
      audit(`Concluiu o andamento do ${code}`);
      await removeItem(li);
      refreshEmpties(root);
    } else if (act === 'send') {
      const notice = $('[data-notice]', li)!;
      notice.classList.add('is-approved');
      $('[data-notice-actions]', li)!.hidden = true;
      const res = $('[data-notice-result]', li)!;
      res.textContent = `Aprovado por você para envio. Na demonstração, nada sai para o cliente.`;
      res.hidden = false;
      toast('Aviso aprovado (simulação). No produto, o envio só conta quando o canal confirmar.');
      audit(`Aprovou o aviso ao cliente do ${code}`, 'Não enviado (demonstração)');
    } else if (act === 'edit') {
      toast('A edição não está aberta na demonstração. No produto, o texto corrigido vira uma nova versão do aviso.');
    }
  });
};

/* Treinamento de IA ---------------------------------------------------------- */
const treinamento: Init = (root) => {
  const btns = $$<HTMLButtonElement>('[data-agent]', root);
  btns.forEach((b) =>
    b.addEventListener('click', () => {
      btns.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
      $$('[data-agent-pane]', root).forEach((p) => (p.hidden = p.dataset.agentPane !== b.dataset.agent));
    }),
  );

  let run = 0;
  root.addEventListener('click', async (e) => {
    const btn = (e.target as Element).closest<HTMLButtonElement>('[data-test]');
    if (!btn) return;
    const pane = btn.closest<HTMLElement>('[data-agent-pane]')!;
    const tests = JSON.parse($('[data-tests]', pane)?.textContent ?? '[]') as { q: string; a: string; tag: string }[];
    const t = tests[Number(btn.dataset.test)];
    const out = $('[data-test-out]', pane)!;
    if (!t) return;
    const id = ++run;
    out.innerHTML =
      '<p class="sx-test-q"></p><div class="sx-test-a"><span class="sx-bubble-who">Resposta da versão publicada</span><p class="sx-bubble sx-bubble--typing"><i></i><i></i><i></i></p></div>';
    out.querySelector('.sx-test-q')!.textContent = t.q;
    await wait(900);
    if (id !== run) return;
    const p = out.querySelector<HTMLElement>('.sx-test-a p')!;
    p.className = 'sx-test-text';
    if (reduce) p.textContent = t.a;
    else {
      for (let i = 0; i <= t.a.length; i += 3) {
        if (id !== run) return;
        p.textContent = t.a.slice(0, i);
        await new Promise((r) => window.setTimeout(r, 14));
      }
      p.textContent = t.a;
    }
    const tag = document.createElement('span');
    tag.className = 'sx-test-tag';
    tag.textContent = `Regra conferida: ${t.tag}`;
    out.querySelector('.sx-test-a')!.append(tag);
  });

  $('[data-publish]', root)?.addEventListener('click', () => {
    const agent = $('[data-agent][aria-pressed="true"]', root)?.textContent?.trim().replace(/\s*v\d+$/, '') ?? '';
    toast('Publicar exige teste e aprovação de um advogado. Na demonstração, nenhuma versão é publicada.');
    audit(`Tentou publicar nova versão: ${agent}`, 'Simulado');
  });
};

/* Integrações ---------------------------------------------------------------- */
const integracoes: Init = (root) => {
  const results: Record<string, string> = {
    ok: 'Conexão ok às {h}. Verificação somente leitura, nenhuma operação disparada.',
    pending: 'Continua pendente: falta a autorização do escritório.',
    error: 'Continua com erro: credencial expirada. Peça a renovação ao administrador.',
    off: 'Não conectada. Não há o que verificar.',
  };
  async function check(card: HTMLElement) {
    const btn = $<HTMLButtonElement>('[data-int-check]', card);
    const status = card.dataset.status ?? 'off';
    if (!btn || btn.disabled || status === 'future') return;
    btn.disabled = true;
    card.classList.add('is-checking');
    const detail = $('[data-int-detail]', card)!;
    detail.textContent = 'Verificando, somente leitura…';
    await wait(1200);
    card.classList.remove('is-checking');
    detail.textContent = (results[status] ?? '').replace('{h}', clock.format(new Date()));
    bump(card, 'is-flash');
    btn.disabled = false;
    audit(`Verificou a conexão: ${$('.text-\\[15px\\]', card)?.textContent ?? ''}`, status === 'ok' ? 'Conectada' : 'Sem mudança');
  }
  root.addEventListener('click', (e) => {
    const btn = (e.target as Element).closest('[data-int-check]');
    const card = btn?.closest<HTMLElement>('[data-int]');
    if (card) void check(card);
  });
  $('[data-check-all]', root)?.addEventListener('click', async () => {
    for (const card of $$('[data-int]', root)) {
      void check(card);
      await wait(160);
    }
  });
};

/* Configurações -------------------------------------------------------------- */
const configuracoes: Init = (root) => {
  const pill = $('[data-cfg-pill]', root);
  const tabs = $$<HTMLButtonElement>('[data-cfg-tab]', root);
  let fresh = 0;
  const logTab = tabs.find((t) => t.dataset.cfgTab === 'log');
  const badge = document.createElement('span');
  badge.className = 'sx-tab-badge tabular';
  badge.hidden = true;
  logTab?.append(badge);

  function select(id: string, focus = false) {
    // O contador sai antes de medir a aba, para a pílula ficar do tamanho certo.
    if (id === 'log') {
      fresh = 0;
      badge.hidden = true;
    }
    tabs.forEach((t) => {
      const on = t.dataset.cfgTab === id;
      t.setAttribute('aria-selected', String(on));
      t.tabIndex = on ? 0 : -1;
      if (on) {
        placeX(pill, t);
        if (focus) t.focus();
      }
    });
    $$('[data-cfg-panel]', root).forEach((p) => (p.hidden = p.dataset.cfgPanel !== id));
  }
  tabs.forEach((t, i) => {
    t.addEventListener('click', () => select(t.dataset.cfgTab!));
    t.addEventListener('keydown', (e) => {
      if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
      e.preventDefault();
      const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length]!;
      select(n.dataset.cfgTab!, true);
    });
  });

  $$<HTMLButtonElement>('[data-toggle]', root).forEach((s) =>
    s.addEventListener('click', () => {
      const on = s.getAttribute('aria-checked') !== 'true';
      s.setAttribute('aria-checked', String(on));
      s.classList.toggle('is-on', on);
      toast('Preferência alterada só nesta visita (simulação).');
      audit(`${on ? 'Ligou' : 'Desligou'}: ${s.dataset.toggle}`);
    }),
  );

  const log = $('[data-log]', root)!;
  document.addEventListener('sx:audit', (e) => {
    const d = (e as CustomEvent<{ action: string; result: string }>).detail;
    const tr = document.createElement('tr');
    tr.className = 'is-new';
    tr.dataset.q = `${USER} ${d.action} ${d.result}`.toLowerCase();
    tr.innerHTML =
      '<td class="tabular text-muted"></td><td><span class="block"></span><span class="block text-[12px] text-muted">Advogada responsável</span></td><td class="sx-wrap"></td><td><span class="sx-result"></span></td>';
    const td = tr.querySelectorAll('td');
    td[0]!.textContent = `Agora, ${clock.format(new Date())}`;
    td[1]!.querySelector('span')!.textContent = 'Marina S.';
    td[2]!.textContent = d.action;
    const res = td[3]!.querySelector('span')!;
    res.textContent = d.result;
    res.classList.add(d.result.startsWith('Falhou') ? 'is-fail' : 'is-ok');
    log.prepend(tr);
    if (logTab?.getAttribute('aria-selected') !== 'true') {
      fresh++;
      badge.textContent = String(fresh);
      badge.hidden = false;
      bump(badge);
    }
  });

  return (instant) => placeX(pill, tabs.find((t) => t.getAttribute('aria-selected') === 'true') ?? null, instant);
};

const inits: Record<string, Init> = { atendimento, clientes, producao, aprovacoes, auditoria, protocolo, andamentos, treinamento, integracoes, configuracoes };

/** Liga todas as telas e devolve, por módulo, o que fazer quando ela aparece. */
export function initModules(): Record<string, Show> {
  const shows: Record<string, Show> = {};
  for (const [id, init] of Object.entries(inits)) {
    const root = $<HTMLElement>(`[data-view="${id}"]`);
    if (!root) continue;
    const show = init(root);
    if (show) shows[id] = show;
  }
  return shows;
}

