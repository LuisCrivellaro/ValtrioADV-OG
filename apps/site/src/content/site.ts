/**
 * Conteúdo compartilhado da landing page.
 * Fonte da verdade: README.md e CLAUDE.md na raiz do repositório.
 * Nada aqui pode afirmar preço, cliente, métrica ou integração que não esteja documentada.
 */

export const site = {
  name: 'Valtrio ADV',
  tagline: 'Gestão jurídica inteligente. Tudo em um só lugar.',
  description:
    'O Valtrio ADV é um software de operação jurídica para escritórios de advocacia: atendimento, documentos, produção, auditoria, protocolo e andamentos no mesmo caso, com IA no trabalho operacional e aprovação do advogado nas decisões jurídicas.',
  status: 'Em desenvolvimento',
  year: 2026,
};

export type NavItem = { label: string; href: string; description?: string; icon?: string };

export const productMenu: NavItem[] = [
  { label: 'Ver o sistema', href: '/sistema', description: 'Demonstração do painel, com dados fictícios', icon: 'MonitorPlay' },
  { label: 'Como funciona', href: '#como-funciona', description: 'Um caso do primeiro contato ao protocolo', icon: 'Route' },
  { label: 'Módulos', href: '#modulos', description: 'Atendimento, produção, auditoria e mais', icon: 'LayoutGrid' },
  { label: 'Integrações', href: '#integracoes', description: 'Mensagens, agenda, arquivos e assinatura', icon: 'Plug' },
  { label: 'Segurança e LGPD', href: '#seguranca', description: 'Dados isolados e trilha de auditoria', icon: 'ShieldCheck' },
];

export const aboutMenu: NavItem[] = [
  { label: 'Por que o Valtrio', href: '#por-que', description: 'O problema que ele resolve', icon: 'Compass' },
  { label: 'Princípios', href: '#principios', description: 'Como o produto é construído', icon: 'BookOpen' },
  { label: 'Dúvidas', href: '#duvidas', description: 'Perguntas frequentes', icon: 'MessageCircleQuestion' },
  { label: 'Lista de lançamento', href: '#lista', description: 'Seja avisado quando abrir', icon: 'Mail' },
];

export const primaryCta = { label: 'Quero ser avisado', href: '#lista' };

/** As nove etapas do fluxo do caso (README, seção 6.1). */
export const caseSteps = [
  'Atendimento inicial',
  'Contratação',
  'Coleta de documentos',
  'Produção jurídica',
  'Auditoria por IA',
  'Revisão humana',
  'Autuação',
  'Protocolo',
  'Acompanhamento processual',
];

/** Módulos planejados (README, seção 7). */
export const modules = [
  'Assessor',
  'Atendimento',
  'Clientes',
  'Produção',
  'Aprovações',
  'Auditoria',
  'Protocolo',
  'Andamentos',
  'Treinamento de IA',
  'Integrações',
  'Configurações',
];

export const faq: { q: string; a: string }[] = [
  {
    q: 'O que o Valtrio ADV faz, na prática?',
    a: 'Ele organiza o escritório em torno do caso. O atendimento, a contratação, os documentos, a minuta, a auditoria, o protocolo e os andamentos ficam no mesmo lugar, e a IA cuida do trabalho repetitivo de cada etapa: responder e agendar, organizar documentos, preparar minutas e apontar inconsistências.',
  },
  {
    q: 'A inteligência artificial toma decisões jurídicas?',
    a: 'Não. A IA prepara, sugere e confere. Respostas jurídicas viram rascunho, a checklist, a minuta e o protocolo só avançam com aprovação de um advogado, e qualquer alteração no material aprovado exige uma nova aprovação.',
  },
  {
    q: 'Para que tipo de escritório ele é pensado?',
    a: 'Para escritórios de advocacia de todos os portes e áreas de atuação no Brasil. Cada escritório tem seus próprios usuários, papéis, permissões e configurações.',
  },
  {
    q: 'Os dados do meu escritório ficam separados dos de outros?',
    a: 'Sim. O isolamento dos dados de cada escritório faz parte da arquitetura desde o início e é imposto na camada de dados, não só na tela. Documentos ficam em armazenamento privado, ações sensíveis ficam registradas e o produto é pensado para a LGPD.',
  },
  {
    q: 'Quanto custa?',
    a: 'O Valtrio ADV será vendido por assinatura mensal, com planos diferentes. Os planos, o que cada um inclui e os valores ainda estão em definição e serão publicados no lançamento.',
  },
  {
    q: 'Com quais ferramentas ele vai se conectar?',
    a: 'Estão previstas integrações de mensagens (como WhatsApp e e-mail), agenda, armazenamento de arquivos, assinatura eletrônica, cobrança e sistemas jurídicos. A lista final de provedores ainda está em definição. Toda integração roda no servidor, com acesso mínimo e sem expor chaves no navegador.',
  },
  {
    q: 'Quando estará disponível?',
    a: 'O Valtrio ADV está em desenvolvimento e ainda não tem data de lançamento. Deixe seu e-mail na lista e avisamos quando abrir.',
  },
];
