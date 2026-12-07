import { expect, type Page } from '@playwright/test';

/**
 * Verificação de acessibilidade da fundação (critério de aceite 6): roda na tela aberta,
 * em 390 e 1440 px, sem dependência externa. Confere o que dá para medir no navegador:
 *
 * - estrutura: idioma, título da página, uma região principal e um único `h1`;
 * - nomes acessíveis de campos, botões, links e imagens; ids sem repetição;
 * - texto com no mínimo 12 px e contraste de 4,5:1 (3:1 para texto grande) sobre o fundo real;
 * - rolagem horizontal ausente;
 * - teclado: cada parada do Tab fica visível, com indicador de foco de contraste 3:1.
 *
 * Não substitui o teste com leitor de tela de verdade; cobre as regras que se quebram sem ninguém ver.
 */
export const LARGURAS = [390, 1440] as const;

export async function auditar(page: Page, tela: string, larguras: readonly number[] = LARGURAS) {
  const original = page.viewportSize();
  // Sem transições, o anel de foco é medido já no estado final.
  await page.emulateMedia({ reducedMotion: 'reduce' });
  for (const largura of larguras) {
    await page.setViewportSize({ width: largura, height: 900 });
    await page.addStyleTag({ content: '*, *::before, *::after { transition: none !important; animation: none !important; }' });
    await page.evaluate(() => document.fonts.ready);
    const problemas = [...(await page.evaluate(conferirPagina)), ...(await conferirTeclado(page))];
    expect.soft(problemas, `${tela} em ${largura} px`).toEqual([]);
  }
  if (original) await page.setViewportSize(original);
  await page.emulateMedia({ reducedMotion: null });
}

/** Percorre a página com Tab e confere se cada parada aparece e tem indicador de foco visível. */
async function conferirTeclado(page: Page): Promise<string[]> {
  const problemas: string[] = [];
  await page.evaluate(() => {
    (document.activeElement as HTMLElement | null)?.blur();
    window.scrollTo(0, 0);
  });
  const vistos = new Set<string>();
  for (let i = 0; i < 80; i++) {
    await page.keyboard.press('Tab');
    const r = await page.evaluate(conferirFoco);
    if (!r) break; // o foco saiu da página
    if (vistos.has(r.chave)) break; // deu a volta
    vistos.add(r.chave);
    if (r.problema) problemas.push(r.problema);
  }
  return problemas;
}

// As funções abaixo rodam dentro do navegador: não podem usar nada de fora delas.

function conferirFoco(): { chave: string; problema?: string } | null {
  const el = document.activeElement as HTMLElement | null;
  if (!el || el === document.body || el === document.documentElement) return null;
  // Sobreposição de erros do Next.js, que só existe em desenvolvimento.
  if (el.tagName === 'NEXTJS-PORTAL') return null;
  const caminho: string[] = [];
  for (let n: Element | null = el; n && n !== document.body; n = n.parentElement) {
    caminho.unshift(`${n.tagName}:${Array.prototype.indexOf.call(n.parentElement?.children ?? [], n)}`);
  }
  const chave = caminho.join('>');
  const nome = (el.getAttribute('aria-label') || el.innerText || (el as HTMLInputElement).name || el.tagName).trim().slice(0, 40);

  const caixa = el.getBoundingClientRect();
  if (caixa.width < 1 || caixa.height < 1) return { chave, problema: `foco num elemento invisível: "${nome}"` };
  if (caixa.bottom < 0 || caixa.top > innerHeight || caixa.right < 0 || caixa.left > innerWidth) {
    return { chave, problema: `foco fora da área visível: "${nome}"` };
  }

  const tela = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  const rgba = (cor: string): [number, number, number, number] => {
    tela.clearRect(0, 0, 1, 1);
    tela.fillStyle = '#000';
    tela.fillStyle = cor;
    tela.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = tela.getImageData(0, 0, 1, 1).data;
    return [r!, g!, b!, a! / 255];
  };
  const lum = ([r, g, b]: number[]) =>
    [r!, g!, b!].map((c) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    }).reduce((t, c, i) => t + c * [0.2126, 0.7152, 0.0722][i]!, 0);
  const contraste = (a: number[], b: number[]) => {
    const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
    return (x! + 0.05) / (y! + 0.05);
  };
  const fundoDe = (n: Element | null): number[] => {
    const camadas: [number, number, number, number][] = [];
    for (; n; n = n.parentElement) {
      const c = rgba(getComputedStyle(n).backgroundColor);
      if (c[3] > 0) camadas.push(c);
      if (c[3] >= 1) break;
    }
    let cor = [2, 15, 55];
    for (const [r, g, b, a] of camadas.reverse()) cor = [r * a + cor[0]! * (1 - a), g * a + cor[1]! * (1 - a), b * a + cor[2]! * (1 - a)];
    return cor;
  };

  const estilo = getComputedStyle(el);
  const fundo = fundoDe(el.parentElement);
  const indicadores: number[] = [];
  if (estilo.outlineStyle !== 'none' && Number.parseFloat(estilo.outlineWidth) >= 1) {
    const c = rgba(estilo.outlineColor);
    indicadores.push(contraste([c[0] * c[3] + fundo[0]! * (1 - c[3]), c[1] * c[3] + fundo[1]! * (1 - c[3]), c[2] * c[3] + fundo[2]! * (1 - c[3])], fundo));
  }
  // box-shadow computado: "cor x y desfoque espalhamento, ...". O anel do Tailwind usa o espalhamento.
  for (const sombra of estilo.boxShadow === 'none' ? [] : estilo.boxShadow.split(/,(?![^(]*\))/)) {
    const cor = /(rgba?\([^)]*\)|oklab\([^)]*\)|oklch\([^)]*\)|color\([^)]*\)|#[0-9a-f]{3,8})/i.exec(sombra)?.[1];
    const medidas = [...sombra.replace(cor ?? '', '').matchAll(/(-?\d+(?:\.\d+)?)px/g)].map((m) => Number.parseFloat(m[1]!));
    if (!cor || sombra.includes('inset') || Math.max(medidas[2] ?? 0, medidas[3] ?? 0) < 1) continue;
    const c = rgba(cor);
    if (c[3] === 0) continue;
    indicadores.push(contraste([c[0] * c[3] + fundo[0]! * (1 - c[3]), c[1] * c[3] + fundo[1]! * (1 - c[3]), c[2] * c[3] + fundo[2]! * (1 - c[3])], fundo));
  }
  const melhor = Math.max(0, ...indicadores);
  if (melhor < 3) return { chave, problema: `indicador de foco fraco (${melhor.toFixed(2)}:1) em "${nome}"` };
  return { chave };
}

function conferirPagina(): string[] {
  const problemas: string[] = [];
  const visivel = (el: Element) => {
    const e = el as HTMLElement;
    if (!e.getClientRects().length) return false;
    const s = getComputedStyle(e);
    if (s.visibility === 'hidden') return false;
    const r = e.getBoundingClientRect();
    // sr-only: 1×1 px recortado. Conta como existente para leitor de tela, não para contraste.
    return r.width > 1 || r.height > 1;
  };
  const somenteLeitor = (el: Element) => {
    const r = (el as HTMLElement).getBoundingClientRect();
    return r.width <= 1 && r.height <= 1;
  };
  const oculto = (el: Element) => el.closest('[aria-hidden="true"], [hidden], [inert]') !== null;
  const descreve = (el: Element) => `${el.tagName.toLowerCase()}${el.id ? `#${el.id}` : ''} "${(el.textContent ?? '').trim().slice(0, 40)}"`;

  // Estrutura
  if (!document.documentElement.lang) problemas.push('html sem lang');
  if (!document.title.trim()) problemas.push('página sem título');
  if (document.querySelectorAll('main').length !== 1) problemas.push(`${document.querySelectorAll('main').length} regiões main`);
  const h1 = [...document.querySelectorAll('h1')].filter((h) => visivel(h) || somenteLeitor(h));
  if (h1.length !== 1) problemas.push(`${h1.length} títulos h1 visíveis`);

  // Rolagem horizontal
  const largura = document.documentElement.scrollWidth;
  if (largura > innerWidth + 1) problemas.push(`rolagem horizontal: ${largura} px numa janela de ${innerWidth} px`);

  // ids repetidos (quebram rótulos e descrições)
  const ids = new Map<string, number>();
  for (const el of document.querySelectorAll('[id]')) ids.set(el.id, (ids.get(el.id) ?? 0) + 1);
  for (const [id, n] of ids) if (n > 1) problemas.push(`id repetido: ${id} (${n}×)`);

  // Nomes acessíveis
  const nomePorIds = (ids: string | null) =>
    (ids ?? '')
      .split(/\s+/)
      .map((i) => document.getElementById(i)?.textContent ?? '')
      .join(' ')
      .trim();
  const temNome = (el: Element) => {
    if ((el.getAttribute('aria-label') ?? '').trim()) return true;
    if (nomePorIds(el.getAttribute('aria-labelledby'))) return true;
    if ((el.getAttribute('title') ?? '').trim()) return true;
    const labels = (el as HTMLInputElement).labels;
    if (labels && [...labels].some((l) => (l.textContent ?? '').trim())) return true;
    return false;
  };
  for (const el of document.querySelectorAll('input:not([type=hidden]), select, textarea')) {
    if (oculto(el) || !visivel(el)) continue;
    if (!temNome(el)) problemas.push(`campo sem rótulo: ${el.outerHTML.slice(0, 80)}`);
  }
  for (const el of document.querySelectorAll('button, a[href], summary, [role=button], [role=link]')) {
    if (oculto(el) || (!visivel(el) && !somenteLeitor(el))) continue;
    const texto = (el.textContent ?? '').trim() || [...el.querySelectorAll('img[alt]')].map((i) => i.getAttribute('alt')).join('');
    if (!texto && !temNome(el)) problemas.push(`controle sem nome: ${el.outerHTML.slice(0, 80)}`);
    const rotulo = el.getAttribute('aria-label');
    const visivelTexto = (el.textContent ?? '').replace(/\s+/g, ' ').trim().toLowerCase();
    if (rotulo && visivelTexto && !rotulo.toLowerCase().includes(visivelTexto)) {
      problemas.push(`aria-label "${rotulo}" não contém o texto visível "${visivelTexto}"`);
    }
  }
  for (const img of document.querySelectorAll('img')) {
    if (!img.hasAttribute('alt')) problemas.push(`imagem sem alt: ${img.src.slice(0, 60)}`);
  }
  for (const svg of document.querySelectorAll('svg')) {
    if (oculto(svg)) continue;
    if (!svg.getAttribute('aria-label') && !svg.getAttribute('role')) problemas.push(`ícone sem aria-hidden nem nome dentro de ${descreve(svg.parentElement!)}`);
  }

  // Texto: tamanho mínimo e contraste
  const tela = document.createElement('canvas').getContext('2d', { willReadFrequently: true })!;
  const rgba = (cor: string): [number, number, number, number] => {
    tela.clearRect(0, 0, 1, 1);
    tela.fillStyle = '#000';
    tela.fillStyle = cor;
    tela.fillRect(0, 0, 1, 1);
    const [r, g, b, a] = tela.getImageData(0, 0, 1, 1).data;
    return [r!, g!, b!, a! / 255];
  };
  const lum = ([r, g, b]: number[]) =>
    [r!, g!, b!].map((c) => {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
    }).reduce((t, c, i) => t + c * [0.2126, 0.7152, 0.0722][i]!, 0);
  const contraste = (a: number[], b: number[]) => {
    const [x, y] = [lum(a), lum(b)].sort((m, n) => n - m);
    return (x! + 0.05) / (y! + 0.05);
  };
  const fundoDe = (n: Element | null): number[] => {
    const camadas: [number, number, number, number][] = [];
    for (; n; n = n.parentElement) {
      const c = rgba(getComputedStyle(n).backgroundColor);
      if (c[3] > 0) camadas.push(c);
      if (c[3] >= 1) break;
    }
    let cor = [2, 15, 55];
    for (const [r, g, b, a] of camadas.reverse()) cor = [r * a + cor[0]! * (1 - a), g * a + cor[1]! * (1 - a), b * a + cor[2]! * (1 - a)];
    return cor;
  };
  const opacidade = (n: Element | null) => {
    let o = 1;
    for (; n; n = n.parentElement) o *= Number.parseFloat(getComputedStyle(n).opacity);
    return o;
  };

  const vistos = new Set<Element>();
  const percorrer = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
  for (let no = percorrer.nextNode(); no; no = percorrer.nextNode()) {
    const el = no.parentElement;
    if (!el || vistos.has(el) || !(no.textContent ?? '').trim()) continue;
    vistos.add(el);
    if (el.closest('script, style, noscript, option') || oculto(el) || !visivel(el)) continue;
    // Controles desativados são isentos de contraste (WCAG 1.4.3).
    if (el.closest(':disabled, [aria-disabled="true"]')) continue;
    const s = getComputedStyle(el);
    const tamanho = Number.parseFloat(s.fontSize);
    if (tamanho < 12) problemas.push(`texto de ${tamanho} px: ${descreve(el)}`);
    const c = rgba(s.color);
    const fundo = fundoDe(el);
    const alfa = c[3] * opacidade(el);
    const frente = [c[0] * alfa + fundo[0]! * (1 - alfa), c[1] * alfa + fundo[1]! * (1 - alfa), c[2] * alfa + fundo[2]! * (1 - alfa)];
    const grande = tamanho >= 24 || (tamanho >= 18.66 && Number(s.fontWeight) >= 700);
    const minimo = grande ? 3 : 4.5;
    const r = contraste(frente, fundo);
    if (r < minimo) problemas.push(`contraste ${r.toFixed(2)}:1 (mínimo ${minimo}): ${descreve(el)}`);
  }
  return problemas;
}
