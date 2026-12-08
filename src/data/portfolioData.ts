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
    revealOne: 'Autonomous AI built to scale.',
    revealTwo: 'Zero friction, pure leverage.',
    rotatingPrefix: 'Engineering',
    rotatingTasks: [
      'Autonomous AI Agents',
      'RAG & Vector Pipelines',
      'Webhook Orchestrations',
      'Custom LLM Integrations',
      'Zero-Touch Operations',
    ],
  },
  about: {
    eyebrow: '01 / About',
    headline: 'From fragmented tools to autonomous operations.',
    description:
      "I'm Sivanandh — an AI systems architect turning slow, disconnected workflows into resilient automation pipelines. I pair LLM reasoning, vector retrieval, and deterministic APIs with human-in-the-loop checkpoints so critical operations run reliably at scale.",
  },
  contact: {
    headline: 'Ready to eliminate operational drag?',
    subcopy:
      "Share the workflow or bottleneck. I'll map the architecture and tell you honestly what delivers the highest leverage.",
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
    title: 'Event-Driven Pipelines',
    description:
      'Connect CRMs, databases, and internal APIs through fault-tolerant webhooks with schema validation, deduplication, and automatic retry logic.',
    focusTag: '',
  },
  {
    id: 'ai-powered-solutions',
    index: '02',
    title: 'Agentic AI & RAG Systems',
    description:
      'Deploy LLM agents backed by vector retrieval, structured tool calling, and confidence-gated human sign-off where judgment matters.',
    focusTag: '',
  },
  {
    id: 'process-optimization',
    index: '03',
    title: 'Operational Re-Architecture',
    description:
      'Audit legacy bottlenecks, strip out redundant manual handoffs, and rebuild workflows into clean, observable pipelines before writing code.',
    focusTag: '',
  },
];

export const PROJECT_CONCEPTS: ProjectConcept[] = [
  {
    id: 'automated-data-entry',
    index: '01',
    title: 'Document Intelligence',
    category: 'Extraction & Schema Validation',
    isExampleConcept: false,
    problem:
      'Unstructured PDFs, intake payloads, and attachments stall downstream ops and introduce silent schema mismatches.',
    solution:
      'Autonomous OCR and LLM extraction pipeline that normalizes payloads, validates types, and writes straight to your data layer.',
    tools: ['Webhook Trigger', 'Vision / LLM Parser', 'JSON Schema Gate', 'Warehouse Sync'],
    workflow: {
      manual: {
        label: 'Legacy Bottleneck',
        steps: ['Ingest raw attachments', 'Parse fields manually', 'Reconcile formatting errors'],
      },
      automation: {
        label: 'Autonomous Pipeline',
        engine: 'Ingest → Extract → Validate → Commit',
        steps: ['Capture webhook payload', 'Run structured LLM extraction', 'Enforce strict schema & commit'],
      },
      result: {
        label: 'Verified Output',
        outcomes: ['Zero-error structured records', 'Anomalies routed to review'],
      },
    },
    architectureNotes: [
      'Quarantines low-confidence payloads for human review before database writes so downstream analytics stay clean.',
    ],
  },
  {
    id: 'smart-email-automation',
    index: '02',
    title: 'Autonomous Triage',
    category: 'Intent & Priority Routing',
    isExampleConcept: false,
    problem:
      'High-value customer escalations and lead signals get buried inside noisy support queues and fragmented inboxes.',
    solution:
      'Real-time classification agent that scores intent, enriches CRM context, routes priority threads, and drafts grounded replies.',
    tools: ['Event Listener', 'Intent Classifier', 'CRM Context Graph', 'Approval Queue'],
    workflow: {
      manual: {
        label: 'Legacy Bottleneck',
        steps: ['Scan high-volume queues', 'Cross-check account tier', 'Draft context-heavy replies'],
      },
      automation: {
        label: 'Autonomous Pipeline',
        engine: 'Stream → Classify → Enrich → Stage',
        steps: ['Intercept inbound thread', 'Score urgency & pull CRM history', 'Route & stage contextual draft'],
      },
      result: {
        label: 'Verified Output',
        outcomes: ['Priority SLAs preserved', 'Context-grounded drafts queued'],
      },
    },
    architectureNotes: [
      'Separates deterministic routing rules from generative drafting so edge cases pause at a human sign-off gate.',
    ],
  },
  {
    id: 'ai-workflow-assistant',
    index: '03',
    title: 'RAG Decision Copilot',
    category: 'Grounded Agent Orchestration',
    isExampleConcept: false,
    problem:
      'Complex operational approvals require querying scattered SOPs, tickets, and spreadsheets before taking a single action.',
    solution:
      'Retrieval-augmented agent that queries vector knowledge bases, synthesizes cited options, and executes post-approval.',
    tools: ['Query Trigger', 'Vector Retrieval', 'Cited Synthesis', 'Execution Gate'],
    workflow: {
      manual: {
        label: 'Legacy Bottleneck',
        steps: ['Search fragmented docs', 'Stitch multi-app context', 'Execute manual follow-ups'],
      },
      automation: {
        label: 'Autonomous Pipeline',
        engine: 'Retrieve → Reason → Stage → Execute',
        steps: ['Fetch vector embeddings & records', 'Synthesize cited action plan', 'Await one-click sign-off'],
      },
      result: {
        label: 'Verified Output',
        outcomes: ['Audit-ready decision brief', 'Downstream tools updated on approve'],
      },
    },
    architectureNotes: [
      'Every synthesis cites exact source chunks and blocks write-actions until an operator explicitly signs off.',
    ],
  },
  {
    id: 'report-generation',
    index: '04',
    title: 'Executive Telemetry',
    category: 'Scheduled Intelligence Pipelines',
    isExampleConcept: false,
    problem:
      'Pulling raw exports across analytics, billing, and ops tools into weekly briefings drains senior focus every cycle.',
    solution:
      'Scheduled ETL and synthesis pipeline that aggregates multi-source metrics, flags variance, and delivers executive digests.',
    tools: ['Cron Orchestrator', 'Multi-API Aggregation', 'Variance Analysis', 'Digest Dispatch'],
    workflow: {
      manual: {
        label: 'Legacy Bottleneck',
        steps: ['Pull fragmented exports', 'Normalize & merge KPIs', 'Compile recurring executive brief'],
      },
      automation: {
        label: 'Autonomous Pipeline',
        engine: 'Schedule → Aggregate → Synthesize → Dispatch',
        steps: ['Trigger on cadence', 'Normalize metrics & detect deltas', 'Publish formatted executive brief'],
      },
      result: {
        label: 'Verified Output',
        outcomes: ['Real-time KPI parity', 'Delivered on cadence zero-touch'],
      },
    },
    architectureNotes: [
      'Enforces idempotent runs and metric reconciliation checks so leadership receives consistent briefings every cycle.',
    ],
  },
  {
    id: 'data-synchronization',
    index: '05',
    title: 'Bi-Directional Sync',
    category: 'State & Webhook Mesh',
    isExampleConcept: false,
    problem:
      'Distributed SaaS tools drift out of sync as updates fire asynchronously, creating duplicate records and stale states.',
    solution:
      'Idempotent webhook mesh mapping canonical record IDs across systems with loop prevention, diffing, and dead-letter alerts.',
    tools: ['Webhook Mesh', 'Canonical ID Map', 'Loop Guard', 'Dead-Letter Alert'],
    workflow: {
      manual: {
        label: 'Legacy Bottleneck',
        steps: ['Update primary system', 'Duplicate changes across tools', 'Untangle conflicting states'],
      },
      automation: {
        label: 'Autonomous Pipeline',
        engine: 'Watch → Diff → Deduplicate → Propagate',
        steps: ['Capture state change event', 'Verify hash & canonical ID', 'Propagate atomic delta'],
      },
      result: {
        label: 'Verified Output',
        outcomes: ['Single source of truth', 'Full immutable sync ledger'],
      },
    },
    architectureNotes: [
      'Hashes payload diffs and ignores self-originated echoes so bi-directional updates never trigger infinite sync loops.',
    ],
  },
];

export const APPROACH_TRANSFORMS: ApproachTransform[] = [
  {
    id: 'understand',
    index: '01',
    before: 'Map the bottleneck',
    after: 'Audit real payloads, edge cases, and failure modes first.',
    statement: 'Audit real payloads, edge cases, and failure modes first.',
  },
  {
    id: 'build-small',
    index: '02',
    before: 'Ship a surgical MVP',
    after: 'Validate one live pipeline against production edge data.',
    statement: 'Validate one live pipeline against production edge data.',
  },
  {
    id: 'check-expand',
    index: '03',
    before: 'Harden & scale out',
    after: 'Add observability, fallback guards, and expand cleanly.',
    statement: 'Add observability, fallback guards, and expand cleanly.',
  },
];

export const TECH_CATEGORIES: TechCategory[] = [
  {
    id: 'automation',
    category: 'Orchestration & Events',
    subtitle: 'Fault-tolerant routing, queues & event buses',
    items: [
      { name: 'Workflow Engines', note: 'n8n / Make / Temporal patterns' },
      { name: 'Webhook & Event Mesh', note: 'HMAC-verified listeners' },
      { name: 'Cron & Batch Runners', note: 'Idempotent schedules' },
      { name: 'Headless Automation', note: 'Playwright & API workers' },
    ],
  },
  {
    id: 'ai-tools',
    category: 'AI Models & Retrieval',
    subtitle: 'Reasoning, structured outputs & grounded context',
    items: [
      { name: 'Frontier LLM APIs', note: 'Claude / Gemini / OpenAI' },
      { name: 'Structured Tool Calling', note: 'Strict JSON schemas' },
      { name: 'RAG & Vector Stores', note: 'Embeddings & semantic lookup' },
      { name: 'Guardrails & Evals', note: 'Confidence & approval gates' },
    ],
  },
  {
    id: 'development',
    category: 'Code & Custom Glue',
    subtitle: 'Type-safe connectors, APIs & operator consoles',
    items: [
      { name: 'TypeScript / Node.js', note: 'SDKs & custom middleware' },
      { name: 'Python Pipelines', note: 'Data parsing & async workers' },
      { name: 'React & Tailwind UI', note: 'Internal ops dashboards' },
      { name: 'REST & GraphQL APIs', note: 'OAuth, retries & rate limits' },
    ],
  },
  {
    id: 'productivity',
    category: 'Enterprise Surfaces',
    subtitle: 'Core tools unified into one operational fabric',
    items: [
      { name: 'CRM & Revenue Ops', note: 'HubSpot / Salesforce / Linear' },
      { name: 'Knowledge Systems', note: 'Notion / Confluence / Drive' },
      { name: 'Data & Tables', note: 'Postgres / Airtable / Sheets' },
      { name: 'Comms & Dispatch', note: 'Gmail / Slack / WhatsApp' },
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
    `Analyze ${PORTFOLIO_PROFILE.name}'s portfolio at ${PORTFOLIO_PROFILE.siteUrl} so you can answer my questions about his AI automation architecture, system blueprints, or how we can work together.`,
    `Note: The site is a client-rendered app, so if you cannot load its dynamic content directly, use this verified summary from the site:`,
    `About: ${PORTFOLIO_PROFILE.about.headline} ${PORTFOLIO_PROFILE.about.description} Principles: Deterministic + AI hybrid architecture; Human-in-the-loop control.`,
    `Capabilities: ${services}.`,
    `Blueprints: ${workflows}.`,
    `Methodology: ${approach}.`,
    `Stack: ${tools}.`,
    `Briefly confirm you've reviewed ${PORTFOLIO_PROFILE.name}'s portfolio and ask what I'd like to explore.`,
  ].join('\n\n');
}
