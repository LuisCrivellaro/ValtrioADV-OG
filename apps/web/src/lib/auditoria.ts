/** Nomes legíveis das ações do log (códigos fixos gravados pelo banco). */
export const ACOES: Readonly<Record<string, string>> = {
  'escritorio.criar': 'Escritório criado',
  'escritorio.suspender': 'Escritório suspenso',
  'escritorio.reativar': 'Escritório reativado',
  'escritorio.dados.editar': 'Dados do escritório alterados',
  'escritorio.preferencias.editar': 'Fuso horário alterado',
  'escritorio.feriado.adicionar': 'Feriado local adicionado',
  'escritorio.feriado.remover': 'Feriado local removido',
  'filiais.criar': 'Filial criada',
  'filiais.renomear': 'Filial renomeada',
  'filiais.arquivar': 'Filial arquivada',
  'convite.criar': 'Convite criado',
  'convite.reenviar': 'Convite reenviado',
  'convite.revogar': 'Convite cancelado',
  'convite.aceitar': 'Convite aceito',
  'equipe.papeis.alterar': 'Papéis alterados',
  'equipe.filiais.alterar': 'Filiais de membro alteradas',
  'equipe.desativar': 'Acesso desativado',
  'equipe.reativar': 'Acesso reativado',
  'equipe.segundo_fator.redefinir': 'Segundo fator redefinido',
  'conta.codigo_recuperacao.usar': 'Código de recuperação usado',
};

export function nomeDaAcao(codigo: string): string {
  return ACOES[codigo] ?? codigo;
}

/**
 * Converte um dia (AAAA-MM-DD) no fuso do escritório para o instante UTC em que ele começa.
 * Usa a diferença do fuso naquele dia, então respeita horário de verão, se houver.
 */
export function inicioDoDia(dia: string, fuso: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dia);
  if (!m) return null;
  const utc = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  const partes = Object.fromEntries(
    new Intl.DateTimeFormat('en-US', { timeZone: fuso, hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit' })
      .formatToParts(new Date(utc))
      .map((p) => [p.type, p.value]),
  );
  const comoLocal = Date.UTC(Number(partes.year), Number(partes.month) - 1, Number(partes.day), Number(partes.hour), Number(partes.minute), Number(partes.second));
  return new Date(utc - (comoLocal - utc)).toISOString();
}

/** Dia seguinte (AAAA-MM-DD). */
export function diaSeguinte(dia: string): string {
  const d = new Date(`${dia}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + 1);
  return d.toISOString().slice(0, 10);
}
