import type { Course } from '@/types/lms';

const NOW = '2026-12-01T09:00:00.000Z';

export const SEED_COURSES: Course[] = [
  {
    id: 'distributed-systems-architecture',
    slug: 'distributed-systems-architecture',
    title: 'Distributed Systems & Cloud Architecture',
    subtitle:
      'Design resilient microservices, consensus protocols, and high-throughput cloud backends from first principles.',
    description:
      'Master the core engineering trade-offs behind production-scale distributed systems. You will model replication topologies, implement idempotent event pipelines, analyze CAP and PACELC boundaries, and practice failure-mode drills used by principal systems architects.',
    category: 'Systems Engineering',
    level: 'Advanced',
    price: 89,
    rating: 4.9,
    reviewCount: 412,
    enrollmentCount: 2840,
    durationHours: 14.5,
    thumbnailUrl: '/images/course-systems-arch.jpg',
    instructorId: 'faculty-dr-elena-rostova',
    instructorName: 'Dr. Elena Rostova',
    instructorTitle: 'Principal Systems Architect & Visiting Professor',
    status: 'published',
    createdAt: NOW,
    updatedAt: NOW,
    modules: [
      {
        id: 'mod-sys-1',
        title: 'Foundations of Reliability & Replication',
        summary: 'Fault domains, leader election, and state machine replication.',
        lessons: [
          {
            id: 'les-sys-1',
            title: 'Failure Models & Partial Network Partitions',
            type: 'video',
            durationMinutes: 16,
            summary:
              'Understand fail-stop vs. Byzantine faults, split-brain prevention, and why timeouts are an imperfect detector.',
            videoUrl:
              'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
            videoChapters: [
              { timeSeconds: 0, label: '00:00 — Synchronous vs. Asynchronous Networks' },
              { timeSeconds: 2, label: '00:02 — Detecting Partial Partitions' },
              { timeSeconds: 4, label: '00:04 — Fencing Tokens & Leases' },
            ],
            resources: [
              {
                id: 'res-sys-1a',
                title: 'Distributed Failure Modes Reference Sheet',
                fileType: 'PDF',
                sizeLabel: '1.2 MB',
                contentBody:
                  '# Distributed Failure Modes Reference Sheet\n\n## 1. Network Partitions\n- Never assume bounded clock drift across availability zones.\n- Always attach monotonic fencing tokens to distributed locks.\n\n## 2. Idempotency Checklist\n- Require client-generated idempotency keys on all state-mutating RPCs.\n- Persist request outcome alongside domain state within the same atomic transaction.\n',
              },
              {
                id: 'res-sys-1b',
                title: 'Partition Resilience Architecture Checklist',
                fileType: 'Checklist',
                sizeLabel: '340 KB',
                contentBody:
                  '# Partition Resilience Checklist\n\n- [ ] Explicit RPC deadlines configured on every hop\n- [ ] Exponential backoff with full jitter enabled\n- [ ] Circuit breakers tuned for p99 tail latency\n- [ ] Write-ahead log replication verified across 3 zones\n',
              },
            ],
          },
          {
            id: 'les-sys-2',
            title: 'Quorum Reads, Raft Consensus & Linearizability',
            type: 'text',
            durationMinutes: 12,
            summary:
              'Deep dive into strict quorum intersections (R + W > N), Raft log matching, and read-index optimization.',
            contentMarkdown: `### Why Quorums Alone Are Not Linearizable

Even when **R + W > N**, concurrent writes and sloppy quorums can return stale values unless the read path reconciles versions or coordinates through a stable leader.

#### Key Architectural Invariants
1. **Leader Lease vs. ReadIndex**: Raft leaders confirm they are still leader by exchanging a heartbeat round with a majority before serving linearizable reads—avoiding dependence on synchronized physical clocks.
2. **Write-Ahead Log Durability**: Entries are committed only after being persisted on a majority quorum of voting nodes.
3. **Bounded Staleness**: Follower reads can serve read-heavy workloads at low latency when consumers tolerate staleness within a known time window.

\`\`\`ts
interface QuorumConfig {
  replicas: number;      // N
  writeQuorum: number;   // W
  readQuorum: number;    // R
}

export function isStrictQuorum(cfg: QuorumConfig): boolean {
  return cfg.readQuorum + cfg.writeQuorum > cfg.replicas;
}
\`\`\``,
            resources: [
              {
                id: 'res-sys-2a',
                title: 'Raft State Transitions & Log Matching Notes',
                fileType: 'Guide',
                sizeLabel: '620 KB',
                contentBody:
                  '# Raft Consensus Summary\n\n1. Election Safety: At most one leader elected per term.\n2. Leader Append-Only: Leaders never overwrite or delete entries.\n3. Log Matching: Identical index & term implies identical prefix.\n',
              },
            ],
          },
          {
            id: 'les-sys-3',
            title: 'Module 1 Architecture Review Slides',
            type: 'pdf',
            durationMinutes: 10,
            summary:
              'Annotated visual packet covering multi-region replication topologies, write amplification, and failover runbooks.',
            pdfHighlights: [
              'Slide 04: Active-Passive vs. Active-Active conflict resolution matrices',
              'Slide 11: Backpressure queues and adaptive concurrency limits',
              'Slide 19: Production post-mortem walkthrough of a cascading retry storm',
            ],
            resources: [
              {
                id: 'res-sys-3a',
                title: 'Replication Topologies Lecture Deck',
                fileType: 'Slides',
                sizeLabel: '3.4 MB',
                contentBody:
                  '# Replication Topologies Lecture Deck\n\n## Slide 1: Single-Leader Replication\nPredictable writes, simple conflict avoidance, read scaling via replicas.\n\n## Slide 2: Multi-Leader Replication\nLower write latency across continents; requires CRDTs or LWW conflict resolution.\n',
              },
            ],
          },
        ],
      },
      {
        id: 'mod-sys-2',
        title: 'Event-Driven Pipelines & Assessment',
        summary: 'Transactional outbox, dead-letter queues, and graded architecture check.',
        lessons: [
          {
            id: 'les-sys-4',
            title: 'Transactional Outbox & Exactly-Once Effects',
            type: 'text',
            durationMinutes: 14,
            summary:
              'Eliminate dual-write bugs between your primary database and message broker using outbox relays.',
            contentMarkdown: `### Eliminating the Dual-Write Anti-Pattern

Writing to a relational or document database and then publishing to a message bus in two separate network calls inevitably fails under partial crashes.

#### The Transactional Outbox Pattern
- Write both the **domain mutation** and an **outbox event document** in a single atomic transaction.
- A background relay tails the outbox and publishes messages with **at-least-once delivery**.
- Downstream consumers enforce **idempotent deduplication** by recording processed event IDs, yielding effectively **exactly-once side effects**.`,
            resources: [
              {
                id: 'res-sys-4a',
                title: 'Outbox Relay Reference Implementation',
                fileType: 'Guide',
                sizeLabel: '410 KB',
                contentBody:
                  '# Transactional Outbox Pattern\n\nStep 1: Begin transaction.\nStep 2: Insert order + insert outbox event.\nStep 3: Commit.\nStep 4: Relay publishes and marks processed.\n',
              },
            ],
          },
          {
            id: 'les-sys-5',
            title: 'Distributed Systems Mastery Quiz',
            type: 'quiz',
            durationMinutes: 10,
            summary:
              'Verify your grasp of quorums, fencing tokens, and outbox delivery guarantees.',
            resources: [],
            quiz: {
              title: 'Distributed Systems Core Assessment',
              passThreshold: 75,
              questions: [
                {
                  id: 'q-sys-1',
                  prompt:
                    'Why are monotonic fencing tokens paired with distributed lock leases?',
                  options: [
                    'To compress network payloads between storage nodes',
                    'To reject delayed writes from a client whose lease expired during a GC pause',
                    'To eliminate the need for TLS encryption inside a VPC',
                    'To increase clock precision across different regions',
                  ],
                  correctIndex: 1,
                  explanation:
                    'A paused client may still believe it holds a lease; storage servers reject operations carrying a lower fencing token than the highest token already seen.',
                },
                {
                  id: 'q-sys-2',
                  prompt:
                    'In a cluster with N = 5 replicas, which (W, R) pair satisfies strict quorum intersection (R + W > N)?',
                  options: [
                    'W = 2, R = 2',
                    'W = 3, R = 2',
                    'W = 3, R = 3',
                    'W = 1, R = 4',
                  ],
                  correctIndex: 2,
                  explanation:
                    'Only W = 3, R = 3 satisfies 3 + 3 = 6 > 5. The other options sum to 4 or 5 and do not guarantee overlap.',
                },
                {
                  id: 'q-sys-3',
                  prompt:
                    'What problem does the Transactional Outbox pattern directly solve?',
                  options: [
                    'SQL injection on untrusted query inputs',
                    'Dual-write inconsistency between a database commit and a message broker publish',
                    'Memory leaks in long-lived WebSocket connections',
                    'Cold-start latency in serverless functions',
                  ],
                  correctIndex: 1,
                  explanation:
                    'Storing the event in the same atomic transaction as the state change ensures the event is never lost or published without its corresponding commit.',
                },
                {
                  id: 'q-sys-4',
                  prompt:
                    'Which retry strategy best prevents synchronized retry storms during a service brownout?',
                  options: [
                    'Immediate fixed-interval retries every 50ms',
                    'Infinite retries without deadlines',
                    'Exponential backoff combined with random jitter and retry budgets',
                    'Disabling timeouts on client sockets',
                  ],
                  correctIndex: 2,
                  explanation:
                    'Exponential backoff with jitter spreads retry load across time, while retry budgets cap amplified traffic.',
                },
              ],
            },
          },
        ],
      },
    ],
  },
  {
    id: 'modern-ui-ux-design-systems',
    slug: 'modern-ui-ux-design-systems',
    title: 'Modern UI/UX & Accessible Design Systems',
    subtitle:
      'Architect scalable component tokens, WCAG 2.1 AA interfaces, and multi-theme design foundations.',
    description:
      'Bridge visual craft and front-end architecture. Build semantic design tokens that adapt seamlessly between light and dark surfaces, engineer keyboard-first accessible primitives, and run structured usability critiques.',
    category: 'Design',
    level: 'Intermediate',
    price: 0,
    rating: 4.8,
    reviewCount: 685,
    enrollmentCount: 5420,
    durationHours: 9.0,
    thumbnailUrl: '/images/course-design-systems.jpg',
    instructorId: 'faculty-maya-lin',
    instructorName: 'Maya Chen-Okafor',
    instructorTitle: 'Staff Design Technologist',
    status: 'published',
    createdAt: NOW,
    updatedAt: NOW,
    modules: [
      {
        id: 'mod-des-1',
        title: 'Semantic Tokens & Visual Hierarchy',
        summary: 'Three-tier token architecture, typography scales, and surface elevation.',
        lessons: [
          {
            id: 'les-des-1',
            title: 'From Primitive Palettes to Semantic Surface Tokens',
            type: 'video',
            durationMinutes: 13,
            summary:
              'Structure primitive, semantic, and component tokens so dark mode requires zero per-component overrides.',
            videoUrl:
              'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
            videoChapters: [
              { timeSeconds: 0, label: '00:00 — Why Hardcoded Hex Values Break Scaling' },
              { timeSeconds: 2, label: '00:02 — Surface, Ink, and Border Roles' },
              { timeSeconds: 4, label: '00:04 — Contrast Verification Across Themes' },
            ],
            resources: [
              {
                id: 'res-des-1a',
                title: 'Semantic Token Naming Specification',
                fileType: 'Guide',
                sizeLabel: '540 KB',
                contentBody:
                  '# Semantic Token Naming Specification\n\n- `--surface-canvas`: Base page background\n- `--surface-elevated`: Card and modal containers\n- `--ink-primary`: Primary readable copy (>= 7:1 contrast)\n- `--ink-secondary`: Metadata and supporting labels (>= 4.5:1 contrast)\n',
              },
            ],
          },
          {
            id: 'les-des-2',
            title: 'WCAG 2.1 AA Contrast, Focus Rings & Screen Readers',
            type: 'text',
            durationMinutes: 11,
            summary:
              'Practical engineering standards for accessible dialogs, live status announcements, and roving tabindex.',
            contentMarkdown: `### Non-Negotiable Accessibility Standards

Accessible interfaces improve speed and clarity for every user—not only assistive technology users.

1. **Color Contrast**: Maintain at least **4.5:1** for body copy and **3:1** for large headings and interactive UI boundaries.
2. **Visible Focus Indicators**: Never strip \`:focus-visible\` outlines; style high-contrast focus rings with offset spacing.
3. **Live Regions**: Announce asynchronous quiz feedback, save confirmations, and validation errors via \`aria-live="polite"\` or \`role="alert"\`.`,
            resources: [
              {
                id: 'res-des-2a',
                title: 'WCAG 2.1 AA Component Audit Sheet',
                fileType: 'Checklist',
                sizeLabel: '290 KB',
                contentBody:
                  '# WCAG 2.1 AA Audit Sheet\n\n- [ ] Single H1 per page with sequential heading levels\n- [ ] Keyboard operable tabs, accordions, and dialogs\n- [ ] Escape closes modals and returns focus to trigger\n- [ ] Contrast verified in both Light and Dark modes\n',
              },
            ],
          },
        ],
      },
      {
        id: 'mod-des-2',
        title: 'Accessibility & Systems Quiz',
        summary: 'Test your knowledge of contrast ratios, semantic tokens, and ARIA patterns.',
        lessons: [
          {
            id: 'les-des-3',
            title: 'Design Systems & Accessibility Check',
            type: 'quiz',
            durationMinutes: 8,
            summary: 'Complete this graded assessment to earn your module badge.',
            resources: [],
            quiz: {
              title: 'Accessible Design Systems Assessment',
              passThreshold: 75,
              questions: [
                {
                  id: 'q-des-1',
                  prompt:
                    'What is the minimum WCAG 2.1 AA contrast ratio required for standard body text?',
                  options: ['2.5:1', '3.0:1', '4.5:1', '9.0:1'],
                  correctIndex: 2,
                  explanation:
                    'WCAG 2.1 AA specifies 4.5:1 minimum contrast for normal text and 3:1 for large text (18pt+ or 14pt bold).',
                },
                {
                  id: 'q-des-2',
                  prompt:
                    'Why should components reference semantic tokens (e.g. --surface-card) instead of primitive palette colors (e.g. --gray-50)?',
                  options: [
                    'Semantic tokens reduce JavaScript bundle size by 80%',
                    'Semantic tokens express UI intent, allowing themes like Dark Mode to swap values cleanly in one place',
                    'Browsers cannot parse primitive hex variables',
                    'Semantic tokens automatically generate responsive breakpoints',
                  ],
                  correctIndex: 1,
                  explanation:
                    'Decoupling intent from raw palette values lets themes redefine surfaces and inks without editing individual components.',
                },
                {
                  id: 'q-des-3',
                  prompt:
                    'Which ARIA attribute ensures screen readers announce dynamic quiz score feedback without stealing keyboard focus?',
                  options: [
                    'aria-hidden="true"',
                    'aria-live="polite"',
                    'tabindex="-1"',
                    'aria-haspopup="menu"',
                  ],
                  correctIndex: 1,
                  explanation:
                    'aria-live="polite" announces updated region content at the next natural pause without interrupting the user.',
                },
                {
                  id: 'q-des-4',
                  prompt:
                    'What should happen when a user presses Escape to close a modal dialog?',
                  options: [
                    'Focus resets to the browser address bar',
                    'The page reloads automatically',
                    'The modal closes and keyboard focus returns to the element that triggered it',
                    'Focus moves to the page footer',
                  ],
                  correctIndex: 2,
                  explanation:
                    'Restoring focus to the invoking trigger preserves keyboard context and prevents disorientation.',
                },
              ],
            },
          },
        ],
      },
    ],
  },
  {
    id: 'applied-ml-ai-engineering',
    slug: 'applied-ml-ai-engineering',
    title: 'Applied Machine Learning & AI Engineering',
    subtitle:
      'Build evaluation harnesses, retrieval-augmented pipelines, and production inference services.',
    description:
      'Move beyond notebook prototypes to dependable AI systems. Learn dataset curation, offline evaluation metrics, structured outputs, latency optimization, and continuous monitoring for model drift.',
    category: 'AI & Data',
    level: 'Advanced',
    price: 119,
    rating: 4.9,
    reviewCount: 329,
    enrollmentCount: 2190,
    durationHours: 16.0,
    thumbnailUrl: '/images/course-ai-engineering.jpg',
    instructorId: 'faculty-prof-arjun-patel',
    instructorName: 'Prof. Arjun Patel',
    instructorTitle: 'Director of Applied AI Research',
    status: 'published',
    createdAt: NOW,
    updatedAt: NOW,
    modules: [
      {
        id: 'mod-ai-1',
        title: 'Evaluation-First AI Engineering',
        summary: 'Golden datasets, retrieval recall, and automated regression suites.',
        lessons: [
          {
            id: 'les-ai-1',
            title: 'Designing Deterministic Evaluation Harnesses',
            type: 'video',
            durationMinutes: 18,
            summary:
              'Measure faithfulness, citation accuracy, and latency percentiles before every prompt or model release.',
            videoUrl:
              'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
            videoChapters: [
              { timeSeconds: 0, label: '00:00 — Building a Golden Eval Set' },
              { timeSeconds: 3, label: '00:03 — Precision, Recall & Faithfulness' },
            ],
            resources: [
              {
                id: 'res-ai-1a',
                title: 'AI Evaluation Rubric Template',
                fileType: 'PDF',
                sizeLabel: '890 KB',
                contentBody:
                  '# AI Evaluation Rubric Template\n\n- Groundedness (1-5)\n- Completeness (1-5)\n- Schema Compliance (Pass/Fail)\n- p95 Latency Budget (< 1.8s)\n',
              },
            ],
          },
          {
            id: 'les-ai-2',
            title: 'Hybrid Retrieval & Reranking Architectures',
            type: 'text',
            durationMinutes: 15,
            summary:
              'Combine lexical BM25 search with dense semantic embeddings and cross-encoder reranking.',
            contentMarkdown: `### Why Hybrid Retrieval Outperforms Pure Vector Search

Dense embeddings capture conceptual similarity well, while lexical BM25 excels on exact part numbers, API identifiers, and error codes.

- **Reciprocal Rank Fusion (RRF)** blends ranked lists cleanly without fragile score normalization.
- **Cross-Encoder Reranking** on the top 30 candidates significantly lifts precision@5 at modest latency cost.`,
            resources: [],
          },
          {
            id: 'les-ai-3',
            title: 'Production AI Engineering Quiz',
            type: 'quiz',
            durationMinutes: 10,
            summary: 'Check your mastery of retrieval fusion and offline evaluation.',
            resources: [],
            quiz: {
              title: 'AI Engineering Assessment',
              passThreshold: 75,
              questions: [
                {
                  id: 'q-ai-1',
                  prompt:
                    'Why is Reciprocal Rank Fusion (RRF) widely used in hybrid retrieval pipelines?',
                  options: [
                    'It trains a new transformer from scratch during each query',
                    'It merges lexical and vector rankings based on rank positions without needing comparable raw score scales',
                    'It compresses 1536-dim embeddings down to 2 bits',
                    'It replaces the need for document chunking',
                  ],
                  correctIndex: 1,
                  explanation:
                    'BM25 scores and cosine similarities sit on incompatible scales; RRF combines their rank order robustly.',
                },
                {
                  id: 'q-ai-2',
                  prompt:
                    'What is the primary purpose of a golden evaluation dataset in AI engineering?',
                  options: [
                    'To train larger foundation models',
                    'To catch quality and schema regressions before shipping prompt or retrieval changes',
                    'To cache user authentication tokens',
                    'To replace unit tests in the UI',
                  ],
                  correctIndex: 1,
                  explanation:
                    'Golden eval datasets provide repeatable benchmarks to detect regressions before deployment.',
                },
              ],
            },
          },
        ],
      },
    ],
  },
  {
    id: 'fullstack-typescript-web-engineering',
    slug: 'fullstack-typescript-web-engineering',
    title: 'Full-Stack TypeScript & Web Engineering',
    subtitle:
      'Build type-safe App Router applications, clean API boundaries, and real-time data flows.',
    description:
      'A practical, project-driven foundation in modern web engineering. Master React Server Components, end-to-end TypeScript contracts, optimistic UI patterns, and automated verification.',
    category: 'Web Development',
    level: 'Beginner',
    price: 0,
    rating: 4.7,
    reviewCount: 910,
    enrollmentCount: 7650,
    durationHours: 11.5,
    thumbnailUrl: '/images/course-fullstack-ts.jpg',
    instructorId: 'faculty-samira-haddad',
    instructorName: 'Samira Haddad',
    instructorTitle: 'Lead Full-Stack Engineer',
    status: 'published',
    createdAt: NOW,
    updatedAt: NOW,
    modules: [
      {
        id: 'mod-web-1',
        title: 'Type-Safe App Router Foundations',
        summary: 'Server vs. client boundaries, strict TypeScript modeling, and API handlers.',
        lessons: [
          {
            id: 'les-web-1',
            title: 'Server Components vs. Interactive Client Islands',
            type: 'video',
            durationMinutes: 14,
            summary:
              'Keep bundle sizes lean by pushing data fetching to the server and isolating interactive state cleanly.',
            videoUrl:
              'https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4',
            videoChapters: [
              { timeSeconds: 0, label: '00:00 — Rendering Boundary Mental Model' },
              { timeSeconds: 3, label: '00:03 — Serializing Props Safely' },
            ],
            resources: [
              {
                id: 'res-web-1a',
                title: 'Next.js App Router Boundary Cheat Sheet',
                fileType: 'Guide',
                sizeLabel: '420 KB',
                contentBody:
                  '# Server vs Client Components\n\n- Use Server Components for initial catalog fetching and SEO metadata.\n- Use Client Components for interactive players, real-time listeners, and theme controls.\n',
              },
            ],
          },
          {
            id: 'les-web-2',
            title: 'Discriminated Unions & Exhaustive State Modeling',
            type: 'text',
            durationMinutes: 10,
            summary:
              'Prevent impossible UI states with strict TypeScript union types and runtime validation.',
            contentMarkdown: `### Make Impossible States Unrepresentable

Instead of combining three booleans (\`isLoading\`, \`isError\`, \`isSuccess\`), model asynchronous UI workflows as a discriminated union:

\`\`\`ts
type AsyncState<T> =
  | { status: 'idle' }
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; data: T };
\`\`\``,
            resources: [],
          },
          {
            id: 'les-web-3',
            title: 'TypeScript & Web Fundamentals Quiz',
            type: 'quiz',
            durationMinutes: 8,
            summary: 'Validate your understanding of strict TypeScript and React state boundaries.',
            resources: [],
            quiz: {
              title: 'Full-Stack TypeScript Check',
              passThreshold: 75,
              questions: [
                {
                  id: 'q-web-1',
                  prompt:
                    'Why are discriminated unions preferred over separate boolean flags for async UI states?',
                  options: [
                    'They automatically cache HTTP responses in IndexedDB',
                    'They prevent contradictory combinations like isLoading=true and isError=true at compile time',
                    'They remove the need for CSS media queries',
                    'They execute faster than numbers in V8',
                  ],
                  correctIndex: 1,
                  explanation:
                    'A discriminated union guarantees each render branch handles exactly one valid state shape.',
                },
                {
                  id: 'q-web-2',
                  prompt:
                    'When should you add the "use client" directive in Next.js App Router?',
                  options: [
                    'At the top of every database migration file',
                    'Only on components that use browser APIs, React hooks like useState/useEffect, or event listeners',
                    'Only in CSS stylesheets',
                    'Never—browser interactivity works without it',
                  ],
                  correctIndex: 1,
                  explanation:
                    'Keeping "use client" scoped to interactive leaf components minimizes shipped client JavaScript.',
                },
              ],
            },
          },
        ],
      },
    ],
  },
  {
    id: 'data-engineering-analytics-pipelines',
    slug: 'data-engineering-analytics-pipelines',
    title: 'Data Engineering & Analytics Pipelines',
    subtitle:
      'Design idempotent ETL workflows, dimensional warehouses, and streaming data quality gates.',
    description:
      'Construct trustworthy analytical platforms. You will model star schemas, partition event lakes, write automated freshness & schema contracts, and optimize query costs.',
    category: 'AI & Data',
    level: 'Intermediate',
    price: 79,
    rating: 4.8,
    reviewCount: 254,
    enrollmentCount: 1870,
    durationHours: 12.0,
    thumbnailUrl: '/images/course-data-eng.jpg',
    instructorId: 'faculty-dr-marcus-vance',
    instructorName: 'Dr. Marcus Vance',
    instructorTitle: 'Head of Data Infrastructure',
    status: 'published',
    createdAt: NOW,
    updatedAt: NOW,
    modules: [
      {
        id: 'mod-data-1',
        title: 'Idempotent Batch & Stream Pipelines',
        summary: 'Partition overwrites, late-arriving data, and schema evolution.',
        lessons: [
          {
            id: 'les-data-1',
            title: 'Partitioned Backfills & Data Contracts',
            type: 'pdf',
            durationMinutes: 14,
            summary:
              'Reference lecture deck on date-partitioned ingestion, watermark windows, and contract enforcement.',
            pdfHighlights: [
              'Slide 03: Why append-only raw zones enable safe replays',
              'Slide 09: Handling late-arriving telemetry with watermark grace windows',
              'Slide 15: Automated row-count and null-rate circuit breakers',
            ],
            resources: [
              {
                id: 'res-data-1a',
                title: 'Data Pipeline Contract Spec',
                fileType: 'PDF',
                sizeLabel: '1.1 MB',
                contentBody:
                  '# Data Pipeline Contract Spec\n\n1. Schema Evolution: Backward-compatible additive columns only.\n2. Freshness SLA: Partition finalized within 15 minutes of hour close.\n',
              },
            ],
          },
          {
            id: 'les-data-2',
            title: 'Pipeline Reliability Assessment',
            type: 'quiz',
            durationMinutes: 8,
            summary: 'Confirm your grasp of idempotent backfills and partitioning.',
            resources: [],
            quiz: {
              title: 'Data Engineering Check',
              passThreshold: 75,
              questions: [
                {
                  id: 'q-data-1',
                  prompt:
                    'What makes a daily ETL pipeline idempotent?',
                  options: [
                    'Running it twice for the same date produces identical target partition contents without duplicate rows',
                    'It runs without logging errors',
                    'It deletes the raw source bucket after reading',
                    'It stores all columns as strings',
                  ],
                  correctIndex: 0,
                  explanation:
                    'Idempotent partition overwrites allow safe retries and historical backfills without duplication.',
                },
                {
                  id: 'q-data-2',
                  prompt:
                    'Why do analytics teams retain an immutable raw landing zone?',
                  options: [
                    'To allow full historical reprocessing when business logic changes or bugs are fixed',
                    'Because SQL cannot read transformed tables',
                    'To increase storage latency intentionally',
                    'To bypass authentication checks',
                  ],
                  correctIndex: 0,
                  explanation:
                    'Immutable raw events serve as the source of truth for deterministic replays.',
                },
              ],
            },
          },
        ],
      },
    ],
  },
  {
    id: 'cloud-security-zero-trust',
    slug: 'cloud-security-zero-trust',
    title: 'Cloud Security & Zero-Trust Architecture',
    subtitle:
      'Enforce least-privilege IAM, verifiable identity boundaries, and defense-in-depth rulesets.',
    description:
      'Protect modern web applications end to end. Learn identity-aware proxies, cryptographic token verification, declarative database security rules, and threat modeling for multi-tenant SaaS.',
    category: 'Security',
    level: 'Advanced',
    price: 99,
    rating: 4.9,
    reviewCount: 198,
    enrollmentCount: 1430,
    durationHours: 10.5,
    thumbnailUrl: '/images/course-security-ops.jpg',
    instructorId: 'faculty-claire-dubois',
    instructorName: 'Claire Dubois',
    instructorTitle: 'Principal Cloud Security Architect',
    status: 'published',
    createdAt: NOW,
    updatedAt: NOW,
    modules: [
      {
        id: 'mod-sec-1',
        title: 'Identity-First Access Control',
        summary: 'Default-deny rules, privilege escalation prevention, and auditability.',
        lessons: [
          {
            id: 'les-sec-1',
            title: 'Preventing Privilege Escalation in Multi-Role Apps',
            type: 'text',
            durationMinutes: 13,
            summary:
              'Never trust client-supplied role fields during self-registration or profile updates.',
            contentMarkdown: `### Securing Role-Based Access Control (RBAC)

A classic vulnerability in modern SaaS apps is allowing users to update their own \`/users/{uid}\` profile document without locking the \`role\` field.

#### Defense-in-Depth Checklist
- Enforce **default-deny** at the database rule layer.
- On self-creation, assert \`request.resource.data.role == 'student'\` (or verified server claim).
- On self-update, assert \`request.resource.data.role == resource.data.role\` unless the caller is a verified administrator.
- Validate explicit allowed keys and string lengths on every write.`,
            resources: [
              {
                id: 'res-sec-1a',
                title: 'Zero-Trust RBAC Threat Model Guide',
                fileType: 'Guide',
                sizeLabel: '710 KB',
                contentBody:
                  '# Zero-Trust RBAC Threat Model\n\n- Threat: Mass assignment of role=admin\n- Mitigation: Field-level immutability + allow-listed keys in security rules.\n',
              },
            ],
          },
          {
            id: 'les-sec-2',
            title: 'Zero-Trust Security Assessment',
            type: 'quiz',
            durationMinutes: 8,
            summary: 'Test your ability to spot RBAC and token verification flaws.',
            resources: [],
            quiz: {
              title: 'Cloud Security & RBAC Assessment',
              passThreshold: 75,
              questions: [
                {
                  id: 'q-sec-1',
                  prompt:
                    'Why is decoding a JWT payload without cryptographic signature verification a critical vulnerability?',
                  options: [
                    'It slows down JSON parsing',
                    'An attacker can forge arbitrary uid or role claims in the payload',
                    'JWT payloads are always encrypted by default',
                    'It prevents CORS headers from loading',
                  ],
                  correctIndex: 1,
                  explanation:
                    'Without verifying the signature against trusted public keys, anyone can craft a valid-looking Base64 payload with admin claims.',
                },
                {
                  id: 'q-sec-2',
                  prompt:
                    'When a student updates their own profile display name, what must the security rule enforce on the role field?',
                  options: [
                    'Allow any role string under 20 characters',
                    'Ensure request.resource.data.role remains unchanged from resource.data.role',
                    'Delete the role field on update',
                    'Skip authentication checks for profile updates',
                  ],
                  correctIndex: 1,
                  explanation:
                    'Pinning the role field to its existing value blocks self-escalation while allowing safe edits to displayName.',
                },
              ],
            },
          },
        ],
      },
    ],
  },
];
