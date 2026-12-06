import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

/**
 * Contraste mínimo de 4,5:1 para texto (CLAUDE.md, seção 9). Lê as cores direto do
 * globals.css, para o teste acompanhar qualquer mudança na paleta.
 */
const css = readFileSync(new URL('../src/styles/globals.css', import.meta.url), 'utf8');

function cor(nome: string): string {
  const m = new RegExp(`--${nome}:\\s*(#[0-9a-fA-F]{6})`).exec(css);
  if (!m) throw new Error(`Cor --${nome} não encontrada em globals.css`);
  return m[1]!;
}

function luminancia(hex: string): number {
  const canais = [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16) / 255);
  const [r, g, b] = canais.map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)) as [number, number, number];
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contraste(a: string, b: string): number {
  const [claro, escuro] = [luminancia(a), luminancia(b)].sort((x, y) => y - x) as [number, number];
  return (claro + 0.05) / (escuro + 0.05);
}

const FUNDOS = ['fundo', 'superficie', 'superficie-2'];
const TEXTOS = ['texto', 'texto-apoio', 'destaque-texto', 'realce', 'alerta'];

describe('contraste do tema do produto', () => {
  for (const texto of TEXTOS) {
    for (const fundo of FUNDOS) {
      it(`${texto} sobre ${fundo} tem pelo menos 4,5:1`, () => {
        expect(contraste(cor(texto), cor(fundo))).toBeGreaterThanOrEqual(4.5);
      });
    }
  }

  it('texto de alerta sobre o fundo de alerta tem pelo menos 4,5:1', () => {
    expect(contraste(cor('alerta'), cor('alerta-fundo'))).toBeGreaterThanOrEqual(4.5);
  });

  it('texto branco do botão principal tem pelo menos 4,5:1', () => {
    expect(contraste('#ffffff', cor('destaque'))).toBeGreaterThanOrEqual(4.5);
  });
});
