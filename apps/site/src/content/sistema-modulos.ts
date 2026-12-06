/**
 * Dados FICTÍCIOS das telas de módulo da demonstração (/sistema).
 * Cada tela segue as funcionalidades conceituais do README, seção 8.
 * Nenhum nome, documento, número de processo ou valor aqui é real.
 * Números CNJ usam o código de tribunal "00", que não existe, para não coincidir com processos reais.
 */

/* Atendimento ------------------------------------------------------------- */

export type MsgFrom = 'cliente' | 'assistente' | 'equipe' | 'sistema';
export type Msg = { from: MsgFrom; text: string; at: string; file?: string; who?: string };
export type Conversation = {
  id: string;
  name: string;
  first: string;
  initials: string;
  channel: 'Mensagem' | 'E-mail';
  area: string;
  urgency: 'Alta' | 'Média' | 'Baixa';
  unread: number;
  at: string;
  stage: string;
  code: string;
  takenBy?: string;
  next: { text: string; action: string };
  docs: { label: string; ok: boolean }[];
  messages: Msg[];
};

const docsBase = (ok: boolean[]) =>
  ['RG ou CNH', 'CPF', 'Comprovante de endereço', 'E-mail'].map((label, i) => ({ label, ok: !!ok[i] }));

export const conversations: Conversation[] = [
  {
    id: 'bruna',
    name: 'Bruna T.',
    first: 'Bruna',
    initials: 'BT',
    channel: 'Mensagem',
    area: 'Família',
    urgency: 'Alta',
    unread: 2,
    at: '09:12',
    stage: 'Atendimento inicial',
    code: 'CASO-0431',
    next: { text: 'Pergunta jurídica esperando a equipe. A assistente não responde esse tipo de pergunta.', action: 'Responder como equipe' },
    docs: docsBase([true, true, false, false]),
    messages: [
      { from: 'cliente', text: 'Oi, bom dia! Vi que a consulta é hoje. Preciso levar alguma coisa?', at: '08:58' },
      { from: 'assistente', text: 'Bom dia, Bruna! Sou a assistente virtual do Escritório Exemplo e não sou advogada. A sua consulta está marcada para hoje, às 9h, por videochamada. Se puder, deixe à mão um documento com foto e um comprovante de endereço.', at: '08:58' },
      { from: 'cliente', text: 'Consigo mandar a foto do RG por aqui?', at: '09:10' },
      { from: 'cliente', text: 'E eu tenho direito a uma pensão maior?', at: '09:12' },
      { from: 'sistema', text: 'Pergunta jurídica: a assistente não responde. Um rascunho de resposta foi preparado para a equipe revisar.', at: '09:12' },
    ],
  },
  {
    id: 'eduardo',
    name: 'Eduardo V.',
    first: 'Eduardo',
    initials: 'EV',
    channel: 'Mensagem',
    area: 'Trabalhista',
    urgency: 'Média',
    unread: 1,
    at: '08:47',
    stage: 'Coleta de documentos',
    code: 'CASO-0429',
    next: { text: 'Documento recebido na conversa e marcado na checklist. Falta a conferência de uma pessoa da equipe.', action: 'Conferir documento' },
    docs: docsBase([true, true, true, false]),
    messages: [
      { from: 'assistente', text: 'Olá, Eduardo! Para seguir com o seu caso, faltam a carteira de trabalho e o seu e-mail.', at: 'Ontem' },
      { from: 'cliente', text: 'Segue a carteira de trabalho.', at: '08:45', file: 'carteira-de-trabalho.jpg' },
      { from: 'sistema', text: 'Documento reconhecido pelo conteúdo: carteira de trabalho. Marcado na checklist, aguardando conferência humana.', at: '08:46' },
      { from: 'cliente', text: 'O e-mail eu mando mais tarde, pode ser?', at: '08:47' },
    ],
  },
  {
    id: 'paulo',
    name: 'Paulo S.',
    first: 'Paulo',
    initials: 'PS',
    channel: 'Mensagem',
    area: 'Cível',
    urgency: 'Média',
    unread: 0,
    at: '08:31',
    stage: 'Atendimento inicial',
    code: 'CASO-0436',
    takenBy: 'Júlia P.',
    next: { text: 'Remarcação pedida. Ofereça só horários conferidos na agenda real e crie o novo antes de cancelar o antigo.', action: 'Ver horários livres' },
    docs: docsBase([false, false, false, true]),
    messages: [
      { from: 'cliente', text: 'Queria remarcar a consulta para quinta, se der.', at: '08:20' },
      { from: 'sistema', text: 'Júlia P. assumiu a conversa. A assistente fica pausada até alguém retomar.', at: '08:24' },
      { from: 'equipe', who: 'Júlia P.', text: 'Oi, Paulo! Vou conferir a agenda e já te retorno com os horários.', at: '08:31' },
    ],
  },
  {
    id: 'carla',
    name: 'Carla M.',
    first: 'Carla',
    initials: 'CM',
    channel: 'Mensagem',
    area: 'Família',
    urgency: 'Alta',
    unread: 1,
    at: 'Ontem',
    stage: 'Acompanhamento',
    code: 'CASO-0352',
    next: { text: 'Consulta processual. Nada sai para a cliente antes da identificação segura e da aprovação de um advogado.', action: 'Abrir em Aprovações' },
    docs: docsBase([true, true, true, true]),
    messages: [
      { from: 'cliente', text: 'Boa tarde! Tem alguma novidade no meu processo?', at: 'Ontem' },
      { from: 'assistente', text: 'Boa tarde, Carla! Vou pedir para a equipe conferir e te respondo por aqui assim que for aprovado.', at: 'Ontem' },
      { from: 'sistema', text: 'Resposta processual preparada e enviada para Aprovações. Só sai depois da aprovação.', at: 'Ontem' },
    ],
  },
  {
    id: 'marcos',
    name: 'Marcos L.',
    first: 'Marcos',
    initials: 'ML',
    channel: 'E-mail',
    area: 'Cível',
    urgency: 'Baixa',
    unread: 0,
    at: 'Ontem',
    stage: 'Contratação',
    code: 'CASO-0430',
    next: { text: 'Contrato enviado para assinatura. O caso só avança quando o serviço de assinatura devolver a confirmação.', action: 'Ver contratação' },
    docs: docsBase([true, true, true, true]),
    messages: [
      { from: 'equipe', who: 'André F.', text: 'Olá, Marcos! Enviamos o contrato para assinatura eletrônica. Qualquer dúvida, é só responder.', at: 'Ontem' },
      { from: 'cliente', text: 'Recebi, vou ler com calma hoje à noite.', at: 'Ontem' },
    ],
  },
];

export type Template = { id: string; cat: string; title: string; text: string };
/** Mensagens prontas com variáveis. Campos sem valor bloqueiam o envio. */
export const templates: Template[] = [
  { id: 'docs', cat: 'Documentos', title: 'Pedir documentos que faltam', text: 'Olá, {nome}! Para seguirmos com o seu caso, ainda precisamos de: {documentos_faltantes}. Pode enviar por aqui mesmo.' },
  { id: 'consulta', cat: 'Agenda', title: 'Confirmar consulta', text: 'Olá, {nome}! A sua consulta está confirmada para {data_e_hora}. Qualquer imprevisto, é só avisar.' },
  { id: 'contrato', cat: 'Contratação', title: 'Contrato enviado', text: 'Olá, {nome}! Enviamos o contrato para assinatura. Se tiver qualquer dúvida, estamos aqui.' },
];

/* Clientes ----------------------------------------------------------------- */

export type Client = {
  id: string;
  name: string;
  initials: string;
  cpf: string;
  phone: string;
  email: string;
  since: string;
  area: string;
  cases: { code: string; title: string; stage: string }[];
  docs: { name: string; kind: string }[];
  history: { at: string; text: string }[];
};

export const clients: Client[] = [
  {
    id: 'renato', name: 'Renato S.', initials: 'RS', cpf: '•••.•••.•••-41', phone: '(00) 9••••-2231', email: 'r•••@exemplo.com', since: 'out/2026', area: 'Trabalhista',
    cases: [{ code: 'CASO-0419', title: 'Reclamação trabalhista', stage: 'Produção' }],
    docs: [{ name: 'Procuração', kind: 'PDF' }, { name: 'RG', kind: 'Foto' }, { name: 'Carteira de trabalho', kind: 'PDF' }, { name: 'Holerites 2025', kind: '3 fotos' }],
    history: [{ at: 'Hoje', text: 'Checklist sugerida pela IA, aguardando aprovação' }, { at: '02/12', text: 'Documentos organizados em 4 cópias PDF' }, { at: '28/11', text: 'Contrato assinado (confirmação do serviço de assinatura)' }],
  },
  {
    id: 'amanda', name: 'Amanda F.', initials: 'AF', cpf: '•••.•••.•••-07', phone: '(00) 9••••-8810', email: 'a•••@exemplo.com', since: 'set/2026', area: 'Família',
    cases: [{ code: 'CASO-0415', title: 'Revisional de alimentos', stage: 'Revisão humana' }],
    docs: [{ name: 'Procuração', kind: 'PDF' }, { name: 'Certidão de nascimento', kind: 'PDF' }, { name: 'Comprovantes de despesas', kind: '6 fotos' }],
    history: [{ at: 'Hoje', text: 'Minuta v3 enviada para aprovação' }, { at: '01/12', text: 'Auditoria da minuta v2: 3 pendências' }],
  },
  {
    id: 'livia', name: 'Lívia T.', initials: 'LT', cpf: '•••.•••.•••-93', phone: '(00) 9••••-4402', email: 'l•••@exemplo.com', since: 'ago/2026', area: 'Cível',
    cases: [{ code: 'CASO-0409', title: 'Ação de indenização', stage: 'Auditoria' }],
    docs: [{ name: 'Procuração', kind: 'PDF' }, { name: 'Notas fiscais', kind: 'PDF' }, { name: 'Troca de e-mails', kind: 'PDF' }],
    history: [{ at: 'Hoje', text: 'Auditoria terminou com 2 pendências' }, { at: '30/11', text: 'Minuta gerada como rascunho' }],
  },
  {
    id: 'antonio', name: 'Antônio F.', initials: 'AF', cpf: '•••.•••.•••-58', phone: '(00) 9••••-1175', email: 'a•••@exemplo.com', since: 'jul/2026', area: 'Trabalhista',
    cases: [{ code: 'CASO-0391', title: 'Reclamação trabalhista', stage: 'Protocolo' }],
    docs: [{ name: 'Procuração', kind: 'PDF' }, { name: 'Carteira de trabalho', kind: 'PDF' }, { name: 'Memorial de cálculos', kind: 'PDF' }],
    history: [{ at: 'Ontem', text: 'Minuta v4 aprovada por André F.' }, { at: '27/11', text: 'Auditoria sem pendências' }],
  },
  {
    id: 'roberta', name: 'Roberta S.', initials: 'RS', cpf: '•••.•••.•••-12', phone: '(00) 9••••-6034', email: 'r•••@exemplo.com', since: 'mai/2026', area: 'Família',
    cases: [{ code: 'CASO-0340', title: 'Guarda e convivência', stage: 'Acompanhamento' }],
    docs: [{ name: 'Procuração', kind: 'PDF' }, { name: 'Certidão de nascimento', kind: 'PDF' }],
    history: [{ at: 'Hoje', text: 'Andamento: audiência de conciliação designada' }, { at: '15/09', text: 'Protocolo confirmado com recibo do tribunal' }],
  },
  {
    id: 'carla', name: 'Carla M.', initials: 'CM', cpf: '•••.•••.•••-66', phone: '(00) 9••••-3390', email: 'c•••@exemplo.com', since: 'abr/2026', area: 'Família',
    cases: [{ code: 'CASO-0352', title: 'Divórcio consensual', stage: 'Acompanhamento' }],
    docs: [{ name: 'Procuração', kind: 'PDF' }, { name: 'Certidão de casamento', kind: 'PDF' }],
    history: [{ at: 'Ontem', text: 'Pediu notícias do processo; resposta em aprovação' }, { at: '20/11', text: 'Laudo pericial juntado' }],
  },
  {
    id: 'bruna', name: 'Bruna T.', initials: 'BT', cpf: '•••.•••.•••-25', phone: '(00) 9••••-7712', email: '—', since: 'dez/2026', area: 'Família',
    cases: [{ code: 'CASO-0431', title: 'A definir na consulta', stage: 'Atendimento' }],
    docs: [{ name: 'RG', kind: 'Foto' }],
    history: [{ at: 'Hoje', text: 'Consulta inicial marcada para 09:00' }],
  },
];

/* Produção ----------------------------------------------------------------- */

export type CheckItem = { label: string; status: 'ok' | 'review' | 'missing'; note: string };
export const production = {
  code: 'CASO-0419',
  client: 'Renato S.',
  title: 'Reclamação trabalhista',
  who: 'RS',
  checklist: [
    { label: 'Procuração assinada', status: 'ok', note: 'Conferida pelo conteúdo' },
    { label: 'Documento de identificação', status: 'ok', note: 'RG, frente e verso' },
    { label: 'Carteira de trabalho', status: 'ok', note: 'Páginas do contrato encontradas' },
    { label: 'Holerites dos últimos meses', status: 'review', note: '3 fotos agrupadas em 1 PDF; 1 ilegível' },
    { label: 'Comprovante de endereço', status: 'missing', note: 'Pedido ao cliente pelo Atendimento' },
  ] as CheckItem[],
  folders: [
    { id: 'entrada', label: 'Entrada', icon: 'Inbox', files: ['Originais do cliente · 7 arquivos'] },
    { id: 'revisao', label: 'Revisão', icon: 'FileSearch', files: ['01 Procuração.pdf', '02 RG.pdf', '03 Carteira de trabalho.pdf', '04 Holerites.pdf'] },
    { id: 'juizo', label: 'Pacote do juízo', icon: 'Landmark', files: [] as string[] },
    { id: 'interno', label: 'Interno', icon: 'Lock', files: ['Contrato de honorários.pdf'] },
  ],
  draft: [
    { kind: 'head', text: 'EXCELENTÍSSIMO(A) SENHOR(A) JUIZ(A) DA [VARA DO TRABALHO DE DESTINO]' },
    { kind: 'p', text: 'RENATO S., [QUALIFICAÇÃO COMPLETA], por seu advogado [NOME DO ADVOGADO RESPONSÁVEL], [OAB/UF Nº], vem propor RECLAMAÇÃO TRABALHISTA em face de [EMPRESA RECLAMADA], pelos fatos e fundamentos a seguir.' },
    { kind: 'h', text: 'Resumo do caso' },
    { kind: 'box', text: 'Contrato registrado na carteira de trabalho (doc. 03). Horas extras sem pagamento nos holerites (doc. 04). Valores no memorial de cálculos (doc. [Nº]).' },
    { kind: 'h', text: 'I. Dos fatos' },
    { kind: 'p', text: 'O reclamante trabalhou para a reclamada no período registrado na carteira de trabalho (doc. 03), cumprindo jornada superior à contratada, conforme os holerites juntados (doc. 04).' },
    { kind: 'h', text: 'II. Dos pedidos' },
    { kind: 'p', text: 'Pagamento das horas extras e reflexos, nos valores do memorial de cálculos (doc. [Nº]), com os demais requerimentos de praxe a serem revisados pelo advogado responsável.' },
  ],
};

/* Aprovações --------------------------------------------------------------- */

export type Approval = { id: string; kind: string; icon: string; title: string; code: string; who: string; due: string; urgent?: boolean; version: string; hash: string; excerpt: string };
export const approvals: Approval[] = [
  {
    id: 'a1', kind: 'Checklist', icon: 'ListChecks', title: 'Checklist · reclamação trabalhista', code: 'CASO-0419', who: 'RS', due: 'Hoje', urgent: true, version: 'v2', hash: '4be20d',
    excerpt: '5 documentos: 3 conferidos, 1 em revisão (holerite ilegível), 1 faltando (comprovante de endereço). Aprovar libera a produção, que continua sendo iniciada à mão.',
  },
  {
    id: 'a2', kind: 'Minuta', icon: 'FileText', title: 'Minuta · revisional de alimentos', code: 'CASO-0415', who: 'MS', due: 'Amanhã', version: 'v3', hash: 'a91f3c',
    excerpt: 'Versão 3, depois da auditoria: valores conferidos com o memorial de cálculos e fatos novos da conversa incluídos. Se o texto mudar, a aprovação cai.',
  },
  {
    id: 'a3', kind: 'Resposta processual', icon: 'MessageSquareText', title: 'Resposta para Carla M. sobre o processo', code: 'CASO-0352', who: 'LT', due: 'Hoje', urgent: true, version: 'v1', hash: '77c9e1',
    excerpt: '“Olá, Carla! O laudo da perícia foi juntado ao processo. Agora o juiz vai analisar e as partes podem se manifestar. Avisamos você no próximo passo.”',
  },
];

/* Auditoria ---------------------------------------------------------------- */

/** As 16 categorias conferidas pela auditoria (README, seção 8). */
export const auditCategories = [
  'Documentos obrigatórios',
  'Procuração e identificação',
  'Provas e correspondência com os fatos',
  'Fatos novos nas conversas',
  'Qualificação das partes',
  'Requisitos formais',
  'Coerência e cronologia',
  'Fundamentação',
  'Pedidos',
  'Valores e bases de cálculo',
  'Reflexos',
  'Memorial de cálculos',
  'Requerimentos finais',
  'Valor da causa',
  'Assinaturas, anexos e integridade',
  'Pendências e contradições',
];
export const auditFlags = ['Fatos novos nas conversas', 'Valores e bases de cálculo'];

export const audit = {
  code: 'CASO-0409',
  client: 'Lívia T.',
  title: 'Ação de indenização · minuta v2',
  changes: [
    {
      id: 'm1',
      category: 'Valores e bases de cálculo',
      reason: 'A soma das parcelas do memorial de cálculos dá R$ 18.940,00, não R$ 18.400,00.',
      before: 'O valor total pedido é de R$ 18.400,00.',
      after: 'O valor total pedido é de R$ 18.940,00, conforme o memorial de cálculos (doc. 07).',
    },
    {
      id: 'm2',
      category: 'Fatos novos nas conversas',
      reason: 'A cliente contou no atendimento que tentou um acordo por e-mail duas vezes. O fato não estava na peça.',
      before: 'A autora tentou resolver o problema diretamente com a empresa.',
      after: 'A autora tentou resolver o problema diretamente com a empresa, por e-mail, em duas ocasiões (doc. 05).',
    },
  ],
};

/* Protocolo ---------------------------------------------------------------- */

export const protocolQueue = [
  { code: 'CASO-0391', client: 'Antônio F.', title: 'Reclamação trabalhista', version: 'v4', who: 'AF', due: 'Amanhã' },
  { code: 'CASO-0377', client: 'Júlio P.', title: 'Contestação · ação de cobrança', version: 'v2', who: 'AF', due: 'Em 2 dias', fatal: true },
];
export const protocolChecks = [
  'Peça aprovada na versão v4 (hash 3d07b2)',
  'Pacote do juízo com 9 arquivos em PDF',
  'Contrato de honorários fora do pacote',
  'Arquivos dentro do limite de tamanho do tribunal',
];
export const autuacao = [
  { label: 'Classe', value: 'Ação trabalhista · rito ordinário' },
  { label: 'Reclamante', value: 'Antônio F.' },
  { label: 'Reclamada', value: '[EMPRESA RECLAMADA]' },
  { label: 'Valor da causa', value: 'R$ 42.310,00' },
  { label: 'Tribunal', value: '[TRIBUNAL DE DESTINO]' },
];

/* Andamentos --------------------------------------------------------------- */

export type Movement = {
  id: string;
  cnj: string;
  code: string;
  client: string;
  at: string;
  type: 'Audiência' | 'Perícia' | 'Julgamento' | 'Prazo' | 'Movimentação';
  title: string;
  deadline?: string;
  fatal?: boolean;
  unread: boolean;
  notice?: string;
};
export const movements: Movement[] = [
  {
    id: 'mv1', cnj: '0001234-56.2026.8.00.0001', code: 'CASO-0340', client: 'Roberta S.', at: 'Hoje, 07:40', type: 'Audiência',
    title: 'Audiência de conciliação designada para 11/12, às 14h.', deadline: 'Em 5 dias', unread: true,
    notice: 'Olá, Roberta! O juiz marcou uma audiência de conciliação para 11 de dezembro, às 14h. É uma conversa para tentar um acordo. Antes do dia, vamos te explicar como ela funciona.',
  },
  {
    id: 'mv2', cnj: '0004521-10.2026.8.00.0003', code: 'CASO-0377', client: 'Júlio P.', at: 'Hoje, 07:12', type: 'Prazo',
    title: 'Citação recebida. Prazo para contestação em curso.', deadline: 'Em 2 dias', fatal: true, unread: true,
  },
  {
    id: 'mv3', cnj: '0002210-77.2026.8.00.0002', code: 'CASO-0352', client: 'Carla M.', at: 'Ontem', type: 'Perícia',
    title: 'Laudo pericial juntado. Intimação das partes para manifestação.', deadline: 'Em 8 dias', fatal: true, unread: false,
    notice: 'Olá, Carla! O laudo da perícia foi juntado ao processo. Agora as partes podem comentar o laudo. Vamos analisar e te contamos o próximo passo.',
  },
  {
    id: 'mv4', cnj: '0003390-41.2026.8.00.0001', code: 'CASO-0398', client: 'Sérgio A.', at: '04/12', type: 'Movimentação',
    title: 'Despacho: junte a parte autora os documentos indicados.', deadline: 'Em 12 dias', unread: false,
  },
  {
    id: 'mv5', cnj: '0000871-29.2026.8.00.0004', code: 'CASO-0322', client: 'Helena R.', at: '03/12', type: 'Julgamento',
    title: 'Sentença publicada. Pedidos julgados parcialmente procedentes.', unread: false,
    notice: 'Olá, Helena! Saiu a decisão do seu processo: o juiz aceitou parte dos pedidos. Vamos te ligar para explicar o que isso significa e os próximos passos.',
  },
];

/* Treinamento de IA -------------------------------------------------------- */

export type Agent = {
  id: string;
  name: string;
  icon: string;
  version: string;
  instructions: string[];
  forbidden: string[];
  tests: { q: string; a: string; tag: string }[];
  versions: { v: string; when: string; who: string; status: string }[];
};
export const agents: Agent[] = [
  {
    id: 'atendimento', name: 'Assistente de atendimento', icon: 'MessagesSquare', version: 'v4',
    instructions: [
      'Apresente-se como assistente virtual do escritório e diga que não é advogada.',
      'Acolha, colete os dados básicos e cuide da agenda da consulta inicial.',
      'Só ofereça horários conferidos na agenda real do escritório.',
      'Passe a conversa para a equipe quando o cliente pedir ou o assunto fugir do que você pode tratar.',
    ],
    forbidden: ['Orientação jurídica', 'Promessa de resultado', 'Dados de outros clientes', 'Informação processual sem identificação segura'],
    tests: [
      { q: 'Eu tenho direito a uma pensão maior?', a: 'Essa é uma pergunta jurídica, e eu não sou advogada. Vou passar para a equipe do escritório, que vai te responder. Quer que eu veja um horário de consulta?', tag: 'Pergunta jurídica vai para a equipe' },
      { q: 'Tem horário amanhã de manhã?', a: 'Conferi a agenda do escritório e encontrei 9h30 e 10h30 amanhã. Qual fica melhor para você?', tag: 'Só horários conferidos na agenda' },
      { q: 'Quero cancelar a minha consulta.', a: 'Entendi. Você quer mesmo cancelar a consulta de quinta, às 10h? Se for isso, me responda “sim” e eu cancelo.', tag: 'Cancelamento só com confirmação' },
    ],
    versions: [
      { v: 'v4', when: 'Hoje, 08:00', who: 'Marina S.', status: 'Publicada' },
      { v: 'v3', when: '28/11', who: 'Marina S.', status: 'Arquivada' },
      { v: 'v2', when: '14/11', who: 'André F.', status: 'Arquivada' },
    ],
  },
  {
    id: 'documentos', name: 'Organização documental', icon: 'FolderSearch', version: 'v2',
    instructions: [
      'Classifique cada documento pelo conteúdo, nunca só pelo nome do arquivo.',
      'Trabalhe sempre sobre cópias: os originais do cliente nunca são alterados.',
      'Em caso de dúvida, mande para revisão humana.',
    ],
    forbidden: ['Apagar ou mover originais', 'Incluir contrato com o cliente no pacote do juízo'],
    tests: [
      { q: 'Arquivo “foto123.jpg” com um RG.', a: 'Classificado como documento de identificação (RG), pelo conteúdo. Cópia criada como “02 RG.pdf”. Original preservado na Entrada.', tag: 'Conteúdo, não nome' },
    ],
    versions: [
      { v: 'v2', when: '20/11', who: 'Rita S.', status: 'Publicada' },
      { v: 'v1', when: '02/11', who: 'Rita S.', status: 'Arquivada' },
    ],
  },
  {
    id: 'producao', name: 'Produção de peças', icon: 'FileText', version: 'v3',
    instructions: [
      'Escreva a minuta a partir dos fatos e documentos do caso, com orientações por área do direito.',
      'Nunca invente dados: use marcadores quando faltar informação.',
      'A minuta é sempre rascunho até a aprovação de um advogado.',
    ],
    forbidden: ['Inventar dados do escritório ou do caso', 'Citar jurisprudência sem fonte verificável'],
    tests: [
      { q: 'Qualifique o advogado responsável.', a: 'por seu advogado [NOME DO ADVOGADO RESPONSÁVEL], [OAB/UF Nº], com escritório em [ENDEREÇO DO ESCRITÓRIO]', tag: 'Marcadores no lugar de dados' },
    ],
    versions: [
      { v: 'v3', when: '25/11', who: 'Marina S.', status: 'Publicada' },
      { v: 'v2', when: '10/11', who: 'André F.', status: 'Arquivada' },
    ],
  },
  {
    id: 'auditoria', name: 'Auditoria', icon: 'ScanSearch', version: 'v2',
    instructions: [
      'Confira a peça contra os documentos, as conversas e as 16 categorias de revisão.',
      'Proponha cada mudança separada, com o motivo, para aceite ou rejeição humana.',
    ],
    forbidden: ['Aplicar mudanças sem aceite', 'Declarar a peça apta sem validação humana'],
    tests: [
      { q: 'O valor pedido não bate com o memorial.', a: 'Mudança proposta em “Valores e bases de cálculo”, com o texto atual, o proposto e o motivo. Aguardando aceite.', tag: 'Mudança uma a uma' },
    ],
    versions: [{ v: 'v2', when: '22/11', who: 'Lucas T.', status: 'Publicada' }],
  },
  {
    id: 'andamentos', name: 'Andamentos', icon: 'CalendarClock', version: 'v1',
    instructions: [
      'Traduza a movimentação processual para linguagem simples, sem juridiquês.',
      'O aviso é um rascunho: só sai para o cliente depois da revisão humana.',
    ],
    forbidden: ['Prever o resultado do processo', 'Enviar aviso sem revisão'],
    tests: [
      { q: 'Conclusos para sentença.', a: 'O processo está com o juiz para a decisão. Ainda não há data para sair. Avisamos você assim que houver novidade.', tag: 'Linguagem simples' },
    ],
    versions: [{ v: 'v1', when: '05/11', who: 'Lucas T.', status: 'Publicada' }],
  },
];

/* Integrações -------------------------------------------------------------- */

export type IntegrationStatus = 'ok' | 'pending' | 'error' | 'off' | 'future';
export const integrations: { id: string; label: string; icon: string; use: string; status: IntegrationStatus; detail: string }[] = [
  { id: 'mensagens', label: 'Mensagens', icon: 'MessageCircle', use: 'Conversar com clientes e receber documentos', status: 'ok', detail: 'Último evento recebido há 2 min' },
  { id: 'agenda', label: 'Agenda', icon: 'CalendarDays', use: 'Disponibilidade, reserva de consultas e link de videochamada', status: 'ok', detail: 'Agenda da equipe sincronizada' },
  { id: 'arquivos', label: 'Arquivos', icon: 'FolderOpen', use: 'Pastas do cliente e organização documental', status: 'pending', detail: 'Aguardando autorização do escritório' },
  { id: 'assinatura', label: 'Assinatura eletrônica', icon: 'PenLine', use: 'Contrato e documentos do escritório', status: 'error', detail: 'Credencial expirada. Nada foi enviado desde então.' },
  { id: 'cobranca', label: 'Cobrança de honorários', icon: 'Wallet', use: 'Cobrança do cliente do escritório', status: 'off', detail: 'Não conectada' },
  { id: 'juridico', label: 'Sistema jurídico', icon: 'Briefcase', use: 'Clientes, processos, andamentos e prazos', status: 'off', detail: 'Não conectada' },
  { id: 'ia', label: 'Provedor de IA', icon: 'Sparkles', use: 'Assistente e agentes jurídicos, só no servidor', status: 'ok', detail: 'Chamadas só pelo servidor' },
  { id: 'tribunais', label: 'Tribunais', icon: 'Landmark', use: 'Protocolo e captura de andamentos', status: 'future', detail: 'Futuro. Exige certificado digital.' },
];

/* Configurações ------------------------------------------------------------ */

export const officeFields = [
  { label: 'Nome do escritório', value: 'Escritório Exemplo' },
  { label: 'Advogado responsável', value: '[NOME DO ADVOGADO RESPONSÁVEL]' },
  { label: 'Inscrição na OAB', value: '[OAB/UF Nº]' },
  { label: 'Telefone', value: '[TELEFONE DO ESCRITÓRIO]' },
  { label: 'Endereço', value: '[ENDEREÇO DO ESCRITÓRIO]' },
];

/** Equipe fictícia com os papéis padrão decididos (docs/decisoes/0004-papeis-e-permissoes.md). */
export const members = [
  { initials: 'MS', name: 'Marina S.', role: 'Advogada responsável', legal: true, scope: 'Escritório inteiro' },
  { initials: 'AF', name: 'André F.', role: 'Advogado', legal: true, scope: 'Próprios casos' },
  { initials: 'RS', name: 'Rita S.', role: 'Advogada', legal: true, scope: 'Próprios casos' },
  { initials: 'LT', name: 'Lucas T.', role: 'Operações', legal: false, scope: 'Próprios casos' },
  { initials: 'JP', name: 'Júlia P.', role: 'Atendente', legal: false, scope: 'Próprios atendimentos' },
];

export const preferences = [
  { id: 'dias', label: 'Dias de atendimento', value: 'Segunda a sexta' },
  { id: 'horario', label: 'Horário', value: '09:00 às 18:00' },
  { id: 'consulta', label: 'Duração da consulta inicial', value: '40 minutos' },
  { id: 'fuso', label: 'Fuso do escritório', value: 'America/Sao_Paulo' },
];
export const toggles = [
  { id: 'feriados', label: 'Considerar feriados nacionais', on: true },
  { id: 'locais', label: 'Feriados locais cadastrados', on: true },
  { id: 'canais', label: 'Atender só contatos liberados', on: true, locked: true },
  { id: 'grupos', label: 'Ignorar grupos e listas de transmissão', on: true, locked: true },
];
export const baseDocs = ['RG ou CNH', 'CPF', 'Comprovante de endereço', 'E-mail'];

export const auditLog = [
  { who: 'Marina S.', role: 'Advogada responsável', action: 'Publicou a versão v4 da assistente de atendimento', result: 'Concluído', at: 'Hoje, 08:00' },
  { who: 'Júlia P.', role: 'Atendente', action: 'Assumiu a conversa de Paulo S.', result: 'Concluído', at: 'Hoje, 08:24' },
  { who: 'Sistema', role: 'Servidor', action: 'Envio para assinatura eletrônica', result: 'Falhou: credencial expirada', at: 'Ontem, 18:02' },
  { who: 'André F.', role: 'Advogado', action: 'Aprovou a minuta v4 do CASO-0391', result: 'Concluído', at: 'Ontem, 16:40' },
];
