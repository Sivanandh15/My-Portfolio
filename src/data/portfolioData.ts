export interface ServiceItem {
  id: string;
  index: string;
  title: string;
  description: string;
  focusTag: string;
}

export interface ProjectConcept {
  id: string;
  index: string;
  title: string;
  category: string;
  isExampleConcept: boolean;
  problem: string;
  solution: string;
  tools: string[];
  workflow: {
    manual: {
      label: string;
      steps: string[];
    };
    automation: {
      label: string;
      engine: string;
      steps: string[];
    };
    result: {
      label: string;
      outcomes: string[];
    };
  };
  architectureNotes: string[];
}

export interface ApproachTransform {
  id: string;
  index: string;
  before: string;
  after: string;
  statement: string;
}

export interface TechCategory {
  id: string;
  category: string;
  subtitle: string;
  items: {
    name: string;
    note: string;
  }[];
}

export const PORTFOLIO_PROFILE = {
  name: 'Sivanandh',
  siteUrl: 'https://siva-portfolio-one-plum.vercel.app/',
  centralIdea: 'I build automations that take repetitive work off your plate.',
  hero: {
    revealOne: 'I automate the repetitive.',
    revealTwo: 'So you can focus on what matters.',
  },
  about: {
    eyebrow: '01 / About',
    headline: 'Less manual work. More meaningful work.',
    description:
      "I'm Sivanandh. I find the tasks people repeat every day, like copying data between tools, sorting emails, and building the same report, and I set up workflows so they run on their own.",
  },
  contact: {
    headline: 'Got a task that eats your week?',
    subcopy:
      "Tell me what it is. I'll tell you honestly whether it can be automated.",
    email: 'sivanandh15e04@gmail.com',
    linkedinUrl: 'https://www.linkedin.com/in/sivanandh-e-937713251/',
    linkedinLabel: 'linkedin.com/in/sivanandh-e-937713251',
    githubUrl: 'https://github.com/Sivanandh15',
    githubLabel: 'github.com/Sivanandh15',
  },
};

export const SERVICES: ServiceItem[] = [
  {
    id: 'workflow-automation',
    index: '01',
    title: 'Workflow automation',
    description:
      'Connect your apps so data moves without anyone copying it by hand.',
    focusTag: '',
  },
  {
    id: 'ai-powered-solutions',
    index: '02',
    title: 'AI-assisted tasks',
    description:
      'Use AI where it helps, such as sorting emails or summarizing documents, with a person checking the results.',
    focusTag: '',
  },
  {
    id: 'process-optimization',
    index: '03',
    title: 'Process cleanup',
    description:
      "Look at how work is done now and remove the steps that aren't needed before automating anything.",
    focusTag: '',
  },
];

export const PROJECT_CONCEPTS: ProjectConcept[] = [
  {
    id: 'automated-data-entry',
    index: '01',
    title: 'Data entry',
    category: 'Intake & Extraction',
    isExampleConcept: false,
    problem:
      'Copying details out of forms, PDFs, and emails by hand takes time and introduces typos.',
    solution:
      'Pull details from forms or emails and add them to a spreadsheet automatically.',
    tools: ['Form or email trigger', 'Field extraction', 'Validation check', 'Spreadsheet update'],
    workflow: {
      manual: {
        label: 'Manual Task',
        steps: ['Download attachment', 'Read & copy fields', 'Paste into sheet'],
      },
      automation: {
        label: 'Automation Workflow',
        engine: 'Trigger → Extract → Validate → Route',
        steps: ['Detect new file or submission', 'Parse & normalize fields', 'Write validated row'],
      },
      result: {
        label: 'Completed Result',
        outcomes: ['Structured entry stored', 'Confirmation logged automatically'],
      },
    },
    architectureNotes: [
      'Checks required fields before writing a row so incomplete entries are flagged instead of dropped.',
    ],
  },
  {
    id: 'smart-email-automation',
    index: '02',
    title: 'Email handling',
    category: 'Triage & Routing',
    isExampleConcept: false,
    problem:
      'Important messages get buried under routine questions, manual tagging, and repetitive follow-ups.',
    solution:
      'Sort incoming mail, send standard replies, and flag what needs a person.',
    tools: ['Inbox listener', 'Message sorting', 'Reply templates', 'Human review flag'],
    workflow: {
      manual: {
        label: 'Manual Task',
        steps: ['Scan unread inbox', 'Categorize thread', 'Write repetitive reply'],
      },
      automation: {
        label: 'Automation Workflow',
        engine: 'Receive → Classify → Tag → Draft',
        steps: ['Watch incoming messages', 'Identify intent & priority', 'Route & generate draft'],
      },
      result: {
        label: 'Completed Result',
        outcomes: ['Inbox sorted by intent', 'Ready-to-send response queued'],
      },
    },
    architectureNotes: [
      'Sends standard replies automatically and queues edge cases for a person to review before sending.',
    ],
  },
  {
    id: 'ai-workflow-assistant',
    index: '03',
    title: 'AI assistant',
    category: 'Orchestration',
    isExampleConcept: false,
    problem:
      'Handling incoming requests often means checking several places before writing the same kind of reply.',
    solution:
      'A workflow that reads a request, drafts a response, and waits for approval.',
    tools: ['Request trigger', 'Context lookup', 'Drafting step', 'Approval gate'],
    workflow: {
      manual: {
        label: 'Manual Task',
        steps: ['Open separate apps', 'Gather scattered context', 'Write and send reply'],
      },
      automation: {
        label: 'Automation Workflow',
        engine: 'Request → Lookup → Draft → Approve',
        steps: ['Fetch context across tools', 'Draft structured response', 'Wait for human approval'],
      },
      result: {
        label: 'Completed Result',
        outcomes: ['Draft prepared in context', 'Sent only after sign-off'],
      },
    },
    architectureNotes: [
      'Stops at an approval step so nothing is sent or updated until a person signs off.',
    ],
  },
  {
    id: 'report-generation',
    index: '04',
    title: 'Reports',
    category: 'Scheduled Pipelines',
    isExampleConcept: false,
    problem:
      'Exporting CSVs, cleaning columns, and formatting the same weekly update wastes hours.',
    solution:
      'Collect numbers from different sources and send a finished report on a schedule.',
    tools: ['Scheduled trigger', 'Data collection', 'Formatting script', 'Report delivery'],
    workflow: {
      manual: {
        label: 'Manual Task',
        steps: ['Export CSVs manually', 'Clean & merge rows', 'Format & email summary'],
      },
      automation: {
        label: 'Automation Workflow',
        engine: 'Schedule → Query → Transform → Deliver',
        steps: ['Run on recurring schedule', 'Aggregate & format metrics', 'Publish clean digest'],
      },
      result: {
        label: 'Completed Result',
        outcomes: ['Consistent formatted report', 'Delivered on schedule'],
      },
    },
    architectureNotes: [
      'Runs on a set schedule so recurring weekly or monthly updates stay consistent without copy-paste errors.',
    ],
  },
  {
    id: 'data-synchronization',
    index: '05',
    title: 'Data sync',
    category: 'Cross-Platform Sync',
    isExampleConcept: false,
    problem:
      'When records live in separate tools, manual updates fall behind and create conflicting data.',
    solution:
      'Keep two tools showing the same information without manual updates.',
    tools: ['Change trigger', 'Field mapping', 'Duplicate check', 'Error alert'],
    workflow: {
      manual: {
        label: 'Manual Task',
        steps: ['Edit record in App A', 'Remember to open App B', 'Reconcile mismatches later'],
      },
      automation: {
        label: 'Automation Workflow',
        engine: 'Watch → Diff → Map → Sync',
        steps: ['Capture change webhook', 'Normalize & deduplicate ID', 'Propagate update across tools'],
      },
      result: {
        label: 'Completed Result',
        outcomes: ['Unified state everywhere', 'Audit trail of synced events'],
      },
    },
    architectureNotes: [
      'Tracks record IDs so an update in one tool does not trigger an endless sync loop.',
    ],
  },
];

export const APPROACH_TRANSFORMS: ApproachTransform[] = [
  {
    id: 'understand',
    index: '01',
    before: 'Understand the task',
    after: 'I watch how the work is done today.',
    statement: 'I watch how the work is done today.',
  },
  {
    id: 'build-small',
    index: '02',
    before: 'Build a small version',
    after: 'One workflow, tested on real examples.',
    statement: 'One workflow, tested on real examples.',
  },
  {
    id: 'check-expand',
    index: '03',
    before: 'Check it, then expand',
    after: 'I fix what breaks before adding more.',
    statement: 'I fix what breaks before adding more.',
  },
];

export const TECH_CATEGORIES: TechCategory[] = [
  {
    id: 'automation',
    category: 'Automation',
    subtitle: 'Workflow orchestration & event pipelines',
    items: [
      { name: 'Workflow Builders', note: 'n8n / Make / Zapier' },
      { name: 'Webhooks & Triggers', note: 'Event-driven listeners' },
      { name: 'Scheduled Pipelines', note: 'Cron & batch jobs' },
      { name: 'Browser / Task Scripts', note: '' },
    ],
  },
  {
    id: 'ai-tools',
    category: 'AI Tools',
    subtitle: 'Reasoning, classification & intelligent routing',
    items: [
      { name: 'LLM APIs', note: 'OpenAI / Gemini / Claude' },
      { name: 'Prompt Workflows', note: 'Structured JSON outputs' },
      { name: 'Document Parsing', note: 'Extraction & summarization' },
      { name: 'Agent / Tool Calling', note: '' },
    ],
  },
  {
    id: 'development',
    category: 'Development',
    subtitle: 'Code, interfaces & custom glue',
    items: [
      { name: 'TypeScript / JavaScript', note: 'Web & Node scripts' },
      { name: 'Python', note: 'Automation & data handling' },
      { name: 'React & Tailwind CSS', note: 'Interfaces & dashboards' },
      { name: 'REST APIs & JSON', note: 'Custom connectors' },
    ],
  },
  {
    id: 'productivity',
    category: 'Productivity & Integrations',
    subtitle: 'Everyday tools connected into one flow',
    items: [
      { name: 'Email & Calendar', note: 'Gmail / Outlook' },
      { name: 'Docs & Knowledge Bases', note: 'Notion / Docs' },
      { name: 'Spreadsheets & Tables', note: 'Sheets / Airtable' },
      { name: 'Team Messaging', note: 'Slack / Discord' },
    ],
  },
];

/** Builds a concise, pre-loaded context prompt about Sivanandh for external AI chats. */
export function buildAskAiContextPrompt(): string {
  const trimDot = (text: string) => text.replace(/\.+$/, '');
  const services = SERVICES.map((s) => `${s.title} (${trimDot(s.description)})`).join('; ');
  const workflows = PROJECT_CONCEPTS.map((w) => `${w.title} - ${trimDot(w.solution)}`).join('; ');
  const approach = APPROACH_TRANSFORMS.map((a) => `${a.before} (${trimDot(a.after)})`).join(' -> ');
  const tools = TECH_CATEGORIES.flatMap((c) =>
    c.items.map((i) => (i.note ? `${i.name} [${i.note}]` : i.name))
  ).join(', ');

  return [
    `Check and analyze ${PORTFOLIO_PROFILE.name}'s portfolio website at ${PORTFOLIO_PROFILE.siteUrl} so you can answer my questions about his work, services, or how we can work together.`,
    `Note: The site is a client-rendered app, so if you cannot load its dynamic content directly, use this verified summary from the site:`,
    `About: ${PORTFOLIO_PROFILE.about.headline} ${PORTFOLIO_PROFILE.about.description} Principles: Clarity over clutter; systems built to run quietly.`,
    `Services: ${services}.`,
    `Workflows: ${workflows}.`,
    `Approach: ${approach}.`,
    `Tools: ${tools}.`,
    `Briefly confirm you've reviewed ${PORTFOLIO_PROFILE.name}'s portfolio and ask what I'd like to know.`,
  ].join('\n\n');
}
