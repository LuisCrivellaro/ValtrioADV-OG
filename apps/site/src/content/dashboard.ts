/**
 * Dados FICTÍCIOS do painel ilustrativo (seção Assessor).
 * Não representam clientes, números ou resultados reais.
 */

export type Card = { title: string; tag: string; code?: string; tone?: 'neutral' | 'accent' | 'alert'; who: string };
export type View = {
  id: string;
  label: string;
  icon: string;
  count: number;
  kpis: { label: string; value: number; note: string; tone?: 'alert' | 'accent' }[];
  columns: { title: string; dot: string; cards: Card[] }[];
};

const kpi = (fatais: number, aprov: number, msgs: number, aud: number): View['kpis'] => [
  { label: 'Prazos fatais em 7 dias', value: fatais, note: fatais ? 'ver agenda' : 'nenhum', tone: fatais ? 'alert' : undefined },
  { label: 'Aguardando aprovação', value: aprov, note: 'de advogado', tone: 'accent' },
  { label: 'Mensagens sem resposta', value: msgs, note: 'no atendimento' },
  { label: 'Em auditoria', value: aud, note: 'peças em revisão' },
];

export const views: View[] = [
  {
    id: 'todos',
    label: 'Todos os casos',
    icon: 'Inbox',
    count: 42,
    kpis: kpi(4, 3, 6, 2),
    columns: [
      {
        title: 'Preparado pela IA',
        dot: 'var(--color-glow)',
        cards: [
          { title: 'Resposta à Carla M. sobre a consulta', tag: 'Atendimento', code: 'CASO-0427', who: 'CM' },
          { title: 'Checklist sugerida · ação trabalhista', tag: 'Produção', code: 'CASO-0419', who: 'RS' },
          { title: 'Andamento explicado ao cliente', tag: 'Andamentos', code: 'CASO-0388', who: 'LT' },
        ],
      },
      {
        title: 'Aguardando advogado',
        dot: 'var(--color-alert)',
        cards: [
          { title: 'Minuta · revisional de alimentos', tag: 'Prazo amanhã', tone: 'alert', who: 'AF' },
          { title: 'Protocolo · reclamação trabalhista', tag: 'Confirmar recibo', tone: 'neutral', who: 'JP' },
        ],
      },
      {
        title: 'Concluído na semana',
        dot: 'var(--color-accent)',
        cards: [
          { title: 'Consulta marcada · João P.', tag: 'Qui, 14h', who: 'JP' },
          { title: 'Checklist aprovada', tag: 'CASO-0402', who: 'MS' },
          { title: 'Auditoria sem pendências', tag: '16 categorias', who: 'RS' },
        ],
      },
    ],
  },
  {
    id: 'atendimento',
    label: 'Atendimento',
    icon: 'MessagesSquare',
    count: 12,
    kpis: kpi(0, 1, 6, 0),
    columns: [
      {
        title: 'Preparado pela IA',
        dot: 'var(--color-glow)',
        cards: [
          { title: 'Horários oferecidos à Bruna T.', tag: 'Agenda real', code: 'CASO-0431', who: 'BT' },
          { title: 'Pedido de documentos-base', tag: 'Contratação', code: 'CASO-0429', who: 'EV' },
          { title: 'Pergunta jurídica virou rascunho', tag: 'Para revisão', code: 'CASO-0430', who: 'GL' },
        ],
      },
      {
        title: 'Aguardando advogado',
        dot: 'var(--color-alert)',
        cards: [{ title: 'Revisar rascunho para Gustavo L.', tag: 'Tema jurídico', tone: 'alert', who: 'GL' }],
      },
      {
        title: 'Concluído na semana',
        dot: 'var(--color-accent)',
        cards: [
          { title: 'Consulta remarcada · Ana R.', tag: 'Seg, 10h', who: 'AR' },
          { title: 'Contrato assinado · Paulo S.', tag: 'Assinado', who: 'PS' },
        ],
      },
    ],
  },
  {
    id: 'producao',
    label: 'Produção',
    icon: 'FileText',
    count: 8,
    kpis: kpi(2, 2, 0, 0),
    columns: [
      {
        title: 'Preparado pela IA',
        dot: 'var(--color-glow)',
        cards: [
          { title: 'Documentos organizados pelo conteúdo', tag: 'Cópias em PDF', code: 'CASO-0419', who: 'RS' },
          { title: 'Minuta inicial · ação de alimentos', tag: 'Rascunho', code: 'CASO-0415', who: 'AF' },
        ],
      },
      {
        title: 'Aguardando advogado',
        dot: 'var(--color-alert)',
        cards: [
          { title: 'Checklist · ação trabalhista', tag: 'Aprovar', tone: 'alert', who: 'RS' },
          { title: 'Minuta v2 · cobrança', tag: 'Texto alterado', tone: 'neutral', who: 'MS' },
        ],
      },
      {
        title: 'Concluído na semana',
        dot: 'var(--color-accent)',
        cards: [{ title: 'Minuta enviada para auditoria', tag: 'CASO-0409', who: 'LT' }],
      },
    ],
  },
  {
    id: 'auditoria',
    label: 'Auditoria',
    icon: 'ScanSearch',
    count: 5,
    kpis: kpi(1, 1, 0, 2),
    columns: [
      {
        title: 'Preparado pela IA',
        dot: 'var(--color-glow)',
        cards: [
          { title: 'Relatório · 2 pendências encontradas', tag: 'Valores', code: 'CASO-0409', who: 'LT' },
          { title: 'Fato novo nas conversas', tag: 'Conferir', code: 'CASO-0398', who: 'MS' },
        ],
      },
      {
        title: 'Aguardando advogado',
        dot: 'var(--color-alert)',
        cards: [{ title: 'Validar relatório da auditoria', tag: 'Hoje', tone: 'alert', who: 'LT' }],
      },
      {
        title: 'Concluído na semana',
        dot: 'var(--color-accent)',
        cards: [{ title: 'Apta para protocolo', tag: 'CASO-0391', who: 'AF' }],
      },
    ],
  },
  {
    id: 'protocolo',
    label: 'Protocolo',
    icon: 'Stamp',
    count: 4,
    kpis: kpi(1, 1, 0, 0),
    columns: [
      {
        title: 'Preparado pela IA',
        dot: 'var(--color-glow)',
        cards: [{ title: 'Dados de autuação conferidos', tag: 'Pacote final', code: 'CASO-0391', who: 'AF' }],
      },
      {
        title: 'Aguardando advogado',
        dot: 'var(--color-alert)',
        cards: [{ title: 'Confirmar protocolo', tag: 'Sem recibo ainda', tone: 'alert', who: 'JP' }],
      },
      {
        title: 'Concluído na semana',
        dot: 'var(--color-accent)',
        cards: [{ title: 'Protocolo confirmado com recibo', tag: 'CASO-0377', who: 'MS' }],
      },
    ],
  },
  {
    id: 'andamentos',
    label: 'Andamentos',
    icon: 'CalendarClock',
    count: 13,
    kpis: kpi(3, 0, 2, 0),
    columns: [
      {
        title: 'Preparado pela IA',
        dot: 'var(--color-glow)',
        cards: [
          { title: 'Aviso ao cliente em linguagem simples', tag: 'Revisar', code: 'CASO-0352', who: 'CM' },
          { title: 'Audiência registrada na agenda', tag: '12/01', code: 'CASO-0340', who: 'RS' },
        ],
      },
      {
        title: 'Aguardando advogado',
        dot: 'var(--color-alert)',
        cards: [{ title: 'Prazo fatal · contestação', tag: 'Em 2 dias', tone: 'alert', who: 'AF' }],
      },
      {
        title: 'Concluído na semana',
        dot: 'var(--color-accent)',
        cards: [{ title: 'Perícia marcada e avisada', tag: 'CASO-0318', who: 'LT' }],
      },
    ],
  },
];
