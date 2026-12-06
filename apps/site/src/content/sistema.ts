/**
 * Dados FICTÍCIOS da demonstração do sistema (/sistema).
 * Nenhum nome, número ou caso aqui é real. Escopo em docs/demonstracao-sistema.md.
 */

export const office = { name: 'Escritório Exemplo', user: 'Dra. Marina', role: 'Advogada', initials: 'MS' };

/** Equipe fictícia: iniciais usadas nos avatares do quadro. */
export const team: Record<string, string> = {
  MS: 'Marina S.',
  AF: 'André F.',
  RS: 'Rita S.',
  LT: 'Lucas T.',
  JP: 'Júlia P.',
};

export type NavModule = { id: string; label: string; icon: string; count?: number };

/** Módulos do produto (README, seção 7). Cada um abre a sua tela na demonstração. */
export const navModules: NavModule[] = [
  { id: 'assessor', label: 'Assessor', icon: 'LayoutDashboard' },
  { id: 'atendimento', label: 'Atendimento', icon: 'MessagesSquare', count: 12 },
  { id: 'clientes', label: 'Clientes', icon: 'Users' },
  { id: 'producao', label: 'Produção', icon: 'FileText', count: 8 },
  { id: 'aprovacoes', label: 'Aprovações', icon: 'BadgeCheck', count: 3 },
  { id: 'auditoria', label: 'Auditoria', icon: 'ScanSearch', count: 5 },
  { id: 'protocolo', label: 'Protocolo', icon: 'Stamp', count: 4 },
  { id: 'andamentos', label: 'Andamentos', icon: 'CalendarClock', count: 13 },
];
export const navConfig: NavModule[] = [
  { id: 'treinamento', label: 'Treinamento de IA', icon: 'Sparkles' },
  { id: 'integracoes', label: 'Integrações', icon: 'Plug' },
  { id: 'configuracoes', label: 'Configurações', icon: 'Settings' },
];

/** Progresso fictício do dia. */
export const day = { done: 5, total: 8, waiting: 3, moved: 14 };

export const agenda = [
  { time: '09:00', end: '09:40', title: 'Consulta inicial · Bruna T.', kind: 'Videochamada', icon: 'Video' },
  { time: '11:30', end: '12:00', title: 'Revisar minuta · alimentos', kind: 'Produção', icon: 'FileText' },
  { time: '14:00', end: '15:00', title: 'Audiência · CASO-0340', kind: 'Presencial', icon: 'Landmark' },
  { time: '16:30', end: '16:50', title: 'Retorno ao cliente · Paulo S.', kind: 'Atendimento', icon: 'Phone' },
];

export const deadlines = [
  { code: 'CASO-0377', title: 'Contestação · ação de cobrança', days: 2, fatal: true, who: 'AF' },
  { code: 'CASO-0415', title: 'Réplica · ação de alimentos', days: 4, fatal: true, who: 'MS' },
  { code: 'CASO-0340', title: 'Audiência de conciliação', days: 5, fatal: false, who: 'RS' },
  { code: 'CASO-0352', title: 'Manifestação sobre o laudo pericial', days: 8, fatal: true, who: 'LT' },
  { code: 'CASO-0398', title: 'Juntada de documentos', days: 12, fatal: false, who: 'RS' },
];

export type CaseRow = { code: string; client: string; stage: string; stageId: string; who: string; next: string; status: string; tone?: 'alert' | 'neutral' };

export const cases: CaseRow[] = [
  { code: 'CASO-0431', client: 'Bruna T.', stage: 'Atendimento', stageId: 'atendimento', who: 'MS', next: 'Hoje, 09:00', status: 'Consulta marcada' },
  { code: 'CASO-0429', client: 'Eduardo V.', stage: 'Atendimento', stageId: 'atendimento', who: 'JP', next: 'Amanhã', status: 'Documentos pedidos', tone: 'neutral' },
  { code: 'CASO-0419', client: 'Renato S.', stage: 'Produção', stageId: 'producao', who: 'RS', next: 'Hoje', status: 'Checklist para aprovar', tone: 'alert' },
  { code: 'CASO-0415', client: 'Amanda F.', stage: 'Produção', stageId: 'producao', who: 'MS', next: 'Em 4 dias', status: 'Minuta em revisão' },
  { code: 'CASO-0409', client: 'Lívia T.', stage: 'Auditoria', stageId: 'auditoria', who: 'LT', next: 'Hoje', status: '2 pendências', tone: 'alert' },
  { code: 'CASO-0391', client: 'Antônio F.', stage: 'Protocolo', stageId: 'protocolo', who: 'AF', next: 'Amanhã', status: 'Pronta para protocolo' },
  { code: 'CASO-0377', client: 'Júlio P.', stage: 'Protocolo', stageId: 'protocolo', who: 'AF', next: 'Em 2 dias', status: 'Prazo fatal', tone: 'alert' },
  { code: 'CASO-0352', client: 'Carla M.', stage: 'Andamentos', stageId: 'andamentos', who: 'LT', next: 'Em 8 dias', status: 'Aviso para revisar', tone: 'neutral' },
  { code: 'CASO-0340', client: 'Roberta S.', stage: 'Andamentos', stageId: 'andamentos', who: 'RS', next: 'Em 5 dias', status: 'Audiência marcada' },
];

/** Casos por etapa do fluxo (README, seção 6.1). */
export const byStage = [
  { label: 'Atendimento', value: 12 },
  { label: 'Contratação', value: 5 },
  { label: 'Documentos', value: 7 },
  { label: 'Produção', value: 8 },
  { label: 'Auditoria', value: 5 },
  { label: 'Revisão humana', value: 3 },
  { label: 'Protocolo', value: 4 },
  { label: 'Acompanhamento', value: 13 },
];

export const activity = [
  { icon: 'Sparkles', text: 'A assistente respondeu Bruna T. e ofereceu 2 horários da agenda', when: '08:52' },
  { icon: 'ScanSearch', text: 'Auditoria do CASO-0409 terminou com 2 pendências', when: '08:31' },
  { icon: 'FolderOpen', text: 'Documentos de Renato S. organizados em 4 cópias PDF', when: '08:10' },
];

/** O que a simulação ao vivo faz aparecer, sempre como trabalho preparado pela IA. */
export const incoming = [
  { title: 'Resposta à Ana R. sobre documentos', tag: 'Atendimento', code: 'CASO-0433', who: 'MS', feed: 'A assistente preparou uma resposta para Ana R.', icon: 'MessageCircle' },
  { title: 'Checklist sugerida · revisional', tag: 'Produção', code: 'CASO-0434', who: 'RS', feed: 'A IA sugeriu a checklist do CASO-0434', icon: 'ListChecks' },
  { title: 'Aviso de audiência para Carla M.', tag: 'Andamentos', code: 'CASO-0352', who: 'LT', feed: 'Andamento novo no CASO-0352: aviso preparado para revisão', icon: 'CalendarClock' },
  { title: 'Relatório da auditoria · minuta v3', tag: 'Auditoria', code: 'CASO-0415', who: 'MS', feed: 'Auditoria da minuta v3 pronta: 16 de 16 categorias', icon: 'ScanSearch' },
  { title: 'Dados de autuação conferidos', tag: 'Protocolo', code: 'CASO-0391', who: 'AF', feed: 'Pacote final do CASO-0391 conferido pela IA', icon: 'Stamp' },
];
