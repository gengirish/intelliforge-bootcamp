export const SITE_CONFIG = {
  name: "IntelliForge AI Bootcamp",
  tagline: "Ship AI in the job you already have.",
  description:
    "Live, build-first AI sprints for working engineers. Ship two live AI products in 14 days and earn a verifiable credential — founder-taught by Girish. Based in Hyderabad, India.",
  url: "https://upskill.intelliforge.tech",
  mainSite: "https://www.intelliforge.tech",
  lms: "https://learning.intelliforge.tech",
  certs: "https://certs.intelliforge.tech",
  share: "https://share.intelliforge.tech",
  contact: {
    email: "alerts@intelliforge.tech",
    phone: "+91 85559 60837",
    whatsapp: "918555960837",
    location: "Hyderabad, Telangana, India",
  },
  social: {
    linkedin: "https://www.linkedin.com/company/intelliforge-ai",
  },
};

/** Top-of-funnel: free live demo on the learning platform — no signup required. */
// TODO(girish): confirm exact demo URL path on learning.intelliforge.tech
export const FREE_LIVE_DEMO_URL = `${SITE_CONFIG.lms}/demo`;

const WHATSAPP_MESSAGE = encodeURIComponent(
  "Hi! I'm interested in the IntelliForge AI Bootcamp. I'd like to book a free demo class."
);

export const WHATSAPP_DEMO_URL = `https://wa.me/${SITE_CONFIG.contact.whatsapp}?text=${WHATSAPP_MESSAGE}`;

export const getWhatsAppUrl = (message: string) =>
  `https://wa.me/${SITE_CONFIG.contact.whatsapp}?text=${encodeURIComponent(message)}`;

export const LMS_REGISTER_URL = `${SITE_CONFIG.lms}/register`;
export const LMS_SIGNIN_URL = `${SITE_CONFIG.lms}/api/auth/signin`;
export const LMS_UPSKILL_ROADMAP_URL = `${SITE_CONFIG.lms}/courses/ai-upskill-12-week-roadmap`;
export const LMS_FEEDBACK_URL = `${SITE_CONFIG.lms}/feedback`;

/** Sign-in and paid-enrolment gated; the real invite links live in env vars. */
export const WHATSAPP_GROUP_URL = `${SITE_CONFIG.url}/whatsapp`;

export const SPRINT_COHORT_WHATSAPP = {
  name: "Upskill-Cohort-02",
};

export const SPRINT_COHORT_WHATSAPP_URL = `${SITE_CONFIG.url}/sprint/whatsapp`;

export const FREE_PREVIEW = {
  heading: "Try the Free Live Demo First.",
  subheading:
    "Watch a real session on our learning platform. No payment, no signup — see how we teach before you enrol.",
  sessions: [
    {
      title: "Build Your First AI Agent",
      description:
        "60-minute hands-on session. Go from zero to a working AI agent with tool calling.",
      duration: "60 min",
      level: "Beginner",
      icon: "Bot",
    },
    {
      title: "RAG Pipeline Crash Course",
      description:
        "Build a document Q&A system with vector search. Real retrieval-augmented generation.",
      duration: "45 min",
      level: "Intermediate",
      icon: "Database",
    },
    {
      title: "Vibe Coding Live Demo",
      description:
        "Watch an AI app get built in real-time using Cursor. From idea to deployed product.",
      duration: "30 min",
      level: "All Levels",
      icon: "Sparkles",
    },
  ],
};

export const FOUNDER = {
  name: "Girish",
  fullName: "Girish Hiremath",
  title: "Founder & Principal Engineer",
  company: "IntelliForge Digital Services",
  location: "Hyderabad, India",
  yearsExperience: 14,
  bio: "14 years of enterprise engineering across banking, pharma, telecom, and IoT. Runs IntelliForge's live product studio — 25+ deployed products and counting. M.Tech in Data Science & AI. Teaches from production systems he ships, not slide decks.",
  skillBadges: [
    "LangChain · LangGraph",
    "AWS Bedrock",
    "Multi-Agent Systems",
    "RAG Architecture",
    "Docker · CI/CD",
    "Enterprise Consulting",
    "Vibe Coding",
  ],
};

/** Live IntelliForge product surfaces learners may contribute to during build-alongside. */
export const BUILD_ALONGSIDE_PRODUCTS = [
  {
    name: "LocalFlash",
    description: "Live nearby offers for shoppers, with offer publishing and in-store redemption checks for merchants.",
    href: "https://localflash.shop",
    icon: "Zap",
  },
  {
    name: "Maidaan",
    description: "Sports venue booking and academy engagement platform.",
    href: "https://maidaan.academy",
    icon: "GraduationCap",
  },
  {
    name: "InkDown",
    description: "AI-assisted writing and markdown publishing workflows.",
    href: "https://inkdown.intelliforge.tech",
    icon: "FileText",
  },
  {
    name: "Vettd",
    description: "Vetting and verification workflows for hiring and compliance.",
    href: "https://vettd-app.com",
    icon: "ShieldCheck",
  },
  {
    name: "ForgeAhead",
    description:
      "The AI operating system for your job search — strategy through placement.",
    href: "https://forgeahead.intelliforge.tech",
    icon: "Briefcase",
  },
  {
    name: "Chronicle",
    description:
      "Multi-agent market sizing with cited TAM/SAM/SOM reports founders can defend.",
    href: "https://deep-research.intelliforge.tech",
    icon: "BarChart3",
  },
];

export const BUILD_ALONGSIDE = {
  killLine:
    "Ask any bootcamp for the repo you'll contribute to. We'll show you ours.",
  capacityNote:
    "Build-alongside slots are limited by studio staffing — not marketing fiction. When we can't staff you on a live product, you're still in the cohort with full curriculum access.",
  // TODO(girish): set real build-alongside slot count when studio capacity is confirmed
  slotsDisplay: null as string | null,
};

export const VERIFIABLE_CREDENTIAL = {
  issuerUrl: SITE_CONFIG.certs,
  fields: [
    "Learner name",
    "Cohort & completion date",
    "Shipped-product link (live URL)",
    "Mentor score",
    "Public verification URL",
  ],
  contrastAttended:
    '"Attended" is a badge. Anyone can claim they were in a room.',
  contrastShipped:
    '"Shipped [live URL], scored by a mentor, verify here" is a credential. Recruiters can click to confirm.',
};

export const COMPARISON_ROWS = [
  {
    feature: "Delivery",
    intelliforge: "Live cohort with founder",
    recorded: "Pre-recorded videos",
    university: "Recorded lectures + exams",
  },
  {
    feature: "Ship to a real repo",
    intelliforge: true,
    recorded: false,
    university: false,
  },
  {
    feature: "Verifiable credential with shipped-product link",
    intelliforge: true,
    recorded: false,
    university: false,
  },
  {
    feature: "Mentor score on your work",
    intelliforge: true,
    recorded: false,
    university: false,
  },
  {
    feature: "Founder-taught by a practicing engineer",
    intelliforge: true,
    recorded: false,
    university: false,
  },
  {
    feature: "Scarcity model",
    intelliforge: "Real studio capacity limits build-alongside slots",
    recorded: "Unlimited enrolment",
    university: "Semester intake dates",
  },
];

export const CURRICULUM = [
  {
    phase: "Phase 1: Ship Your First Agent",
    weeks: "Weeks 1–4",
    sprints: "Sprints 1–2",
    outcome: "You deploy a working AI agent with tool calling to a live endpoint.",
    color: "violet",
    modules: [
      {
        week: "Week 1",
        title: "LLM Fundamentals & Prompt Engineering",
        shipOutcome: "Structured-output API you can demo in an interview.",
        topics: [
          "LLM architecture & tokenization",
          "Advanced prompt engineering patterns",
          "OpenAI, Anthropic & open-source model APIs",
          "Structured outputs & function calling",
        ],
      },
      {
        week: "Week 2",
        title: "RAG Pipelines & Vector Databases",
        shipOutcome: "Document Q&A system with vector search — deployed.",
        topics: [
          "Embedding models & vector stores (Pinecone, ChromaDB)",
          "Chunking strategies & retrieval optimization",
          "Production RAG with LangChain",
          "Evaluation & quality metrics for RAG",
        ],
      },
      {
        week: "Week 3",
        title: "Tool Calling & Single Agent Systems",
        shipOutcome: "Single agent with tools, memory, and error handling.",
        topics: [
          "Function/tool calling patterns",
          "Building your first AI agent",
          "Agent memory & state management",
          "Error handling & fallback strategies",
        ],
      },
      {
        week: "Week 4",
        title: "LangGraph & Agent Workflows",
        shipOutcome: "Graph-based agent workflow with human-in-the-loop.",
        topics: [
          "Graph-based agent orchestration",
          "State machines for AI workflows",
          "Human-in-the-loop patterns",
          "Conditional branching & routing",
        ],
      },
    ],
  },
  {
    phase: "Phase 2: Ship Multi-Agent Systems",
    weeks: "Weeks 5–8",
    sprints: "Sprints 3–4",
    outcome: "You ship a multi-agent system with enterprise integration patterns.",
    color: "cyan",
    modules: [
      {
        week: "Week 5",
        title: "Multi-Agent Architecture",
        shipOutcome: "Crew of specialized agents collaborating on a task.",
        topics: [
          "Role specialization & hierarchical agents",
          "CrewAI & multi-agent frameworks",
          "Inter-agent communication protocols",
          "Conflict resolution & consensus",
        ],
      },
      {
        week: "Week 6",
        title: "Enterprise Integration Patterns",
        shipOutcome: "Agent integrated with real business APIs and RBAC.",
        topics: [
          "Banking & Fintech AI use cases",
          "Healthcare & Pharma compliance patterns",
          "API orchestration & middleware",
          "Security, audit trails & RBAC",
        ],
      },
      {
        week: "Week 7",
        title: "Production Deployment & DevOps",
        shipOutcome: "Containerized agent on CI/CD with monitoring.",
        topics: [
          "Docker containerization for AI agents",
          "CI/CD pipelines (GitHub Actions)",
          "AWS Bedrock & cloud deployment",
          "AgentOps, monitoring & observability",
        ],
      },
      {
        week: "Week 8",
        title: "AI Workflow Automation",
        shipOutcome: "Webhook-driven automation connecting agents to Slack/email.",
        topics: [
          "n8n & automation platforms",
          "Webhook-driven agent triggers",
          "Email, Slack & CRM integrations",
          "Building automation as a service",
        ],
      },
    ],
  },
  {
    phase: "Phase 3: Ship Your Product",
    weeks: "Weeks 9–12",
    sprints: "Sprints 5–6",
    outcome: "You launch an AI product — or contribute to a live IntelliForge repo.",
    color: "amber",
    modules: [
      {
        week: "Week 9",
        title: "Vibe Coding — AI-Assisted Development",
        shipOutcome: "Full-stack app scaffolded and deployed with AI assistants.",
        topics: [
          "Cursor, Windsurf & AI coding assistants",
          "Prompt-to-product workflows",
          "Full-stack app scaffolding with AI",
          "Code review & quality with AI",
        ],
      },
      {
        week: "Week 10",
        title: "Building Your AI Micro-SaaS",
        shipOutcome: "Landing page, auth, and payment integration live.",
        topics: [
          "Idea validation & market research with AI",
          "Landing page & payment integration",
          "User auth, dashboards & admin panels",
          "Pricing strategy & monetization models",
        ],
      },
      {
        week: "Week 11",
        title: "Launch & Growth",
        shipOutcome: "Product live with analytics and support automation.",
        topics: [
          "Product launch playbook",
          "SEO & content marketing with AI",
          "Customer support automation",
          "Analytics & iteration",
        ],
      },
      {
        week: "Week 12",
        title: "Demo Day & Credential Issuance",
        shipOutcome: "Verifiable credential issued with your shipped-product link.",
        topics: [
          "Product demo & shipped-product review",
          "Mentor scoring session",
          "Credential issuance via certs.intelliforge.tech",
          "Share your win on share.intelliforge.tech",
        ],
      },
    ],
  },
];

export const PRICING = {
  perSprint: {
    name: "Per sprint",
    price: "₹4,999",
    unit: "per 2-week sprint",
    features: [
      "Live weekend sessions (Sat & Sun, 7:30–10 AM IST)",
      "Something deployed to production by the end of every sprint",
      "Full course access on learning.intelliforge.tech",
      "Direct founder mentorship from Girish",
      "Pay as you go: no commitment beyond the sprint you buy",
    ],
  },
  fullProgramme: {
    name: "All 6 sprints",
    price: "₹29,994",
    unit: "6 × ₹4,999, paid one sprint at a time",
    features: [
      "Everything in each sprint, across all 12 weeks",
      "Build-alongside eligibility on live IntelliForge products",
      "Verifiable credential with shipped-product link",
      "Mentor score on your shipped work",
      "Lifetime LMS access and community membership",
    ],
  },
};

export const FAQ_ITEMS = [
  {
    question: "What makes IntelliForge different from other AI bootcamps?",
    answer:
      "Most bootcamps hand you a portfolio project and a certificate of attendance. We staff top performers on real IntelliForge products — you ship to a live repo, get scored by a mentor who watched you work, and receive a verifiable credential at certs.intelliforge.tech with your shipped-product link. Ask any bootcamp for the repo you'll contribute to. We'll show you ours.",
  },
  {
    question: "What is build-alongside?",
    answer:
      "Top performers in the cohort get staffed on a real IntelliForge product and ship contributions to a live repo — tracked on the same system our intern cohort runs. Slots are limited by studio capacity, not marketing. Everyone gets the full curriculum; build-alongside is the premium path for those who earn it.",
  },
  {
    question: "What is the verifiable credential?",
    answer:
      "A public URL issued via certs.intelliforge.tech containing your name, cohort, completion date, the live URL of what you shipped, and your mentor score. Recruiters can click to verify — it's not an 'attended' badge.",
  },
  {
    question: "Do I need prior AI/ML experience?",
    answer:
      "No ML/AI experience required, but you should be comfortable with basic Python programming and have a general understanding of APIs. We start from LLM fundamentals in Week 1 and progressively build up to advanced multi-agent systems.",
  },
  {
    question: "What's the time commitment?",
    answer:
      "Live sessions are on Saturdays and Sundays, 7:30–10:00 AM IST (2.5 hours per day). Plan for an additional 5–8 hours of project work during the week. Total: approximately 10–13 hours per week for 12 weeks.",
  },
  {
    question: "How does the 12-week bootcamp relate to the sprints?",
    answer:
      "The 12-week bootcamp is six 2-week sprints, and you pay ₹4,999 per sprint, ₹29,994 in all. Stop whenever you like. Finish all six to earn the verifiable credential, mentor score, and build-alongside eligibility. Start with the free live demo to see if it fits.",
  },
  {
    question: "What's the refund policy?",
    answer:
      "Each sprint is refundable in full until its first class. After that, that sprint's payment is non-refundable. You only ever pay for one sprint at a time.",
  },
  {
    question: "How is content delivered after the bootcamp?",
    answer:
      "All recordings, materials, and project resources are on learning.intelliforge.tech. You get lifetime access, including future curriculum updates.",
  },
];

export const TRUST_SIGNALS = {
  hero: [
    { icon: "Clock", label: "2 live URLs in 14 days" },
    { icon: "ShieldCheck", label: "Recruiter-checkable credential" },
    { icon: "User", label: "Founder-taught by Girish" },
  ],
  finalCta: [
    { icon: "Shield", label: "Refundable until each sprint's first class" },
    { icon: "Video", label: "Live weekend sessions on Zoom" },
    { icon: "Award", label: "Verifiable shipped-product credential" },
  ],
} as const;

/** Cohort 2 launch details. Enrolment opens on launch weekend; the waitlist hears first. */
export const COHORT_2 = {
  slug: "cohort-2",
  name: "Cohort 2",
  waitlistHref: "/waitlist",
  launchWeekend: "5–6 December 2026",
  launchWeekendShort: "5–6 Dec",
  firstClass: "Saturday, 6 February 2027",
  firstClassShort: "6 Feb 2027",
  /** 7:30 AM IST on the first class. */
  firstClassIso: "2027-02-06T02:00:00.000Z",
  /**
   * Waitlist early access: once enrolment opens, only buyers whose email is on
   * the waitlist can check out until this time (9 AM IST, Sun 6 Dec). null
   * opens checkout to everyone the moment SPRINT_ENROLLMENT_OPEN is turned on.
   */
  earlyAccessEndsIso: null as string | null,
  format:
    "Six 2-week sprints over 12 weeks, live on Zoom every Saturday and Sunday, 7:30–10 AM IST.",
  /** Free self-paced setup course waitlisters are pointed at while they wait. */
  prepCourse: {
    // The LMS course is titled for freshers; working engineers are the audience
    // here, so it is presented as the setup guide it is.
    name: "Pre-Requisite Setup Guide",
    url: `${SITE_CONFIG.lms}/courses/fresher-prerequisite-setup`,
  },
  /** Direct chat with the founder. Never a class group: those are for paid learners only. */
  whatsappUrl: getWhatsAppUrl(
    "Hi Girish! I just joined the IntelliForge AI Cohort 2 waitlist."
  ),
  motivations: [
    { value: "ship-at-work", label: "Ship AI in my current job" },
    { value: "job-move", label: "Prepare for interviews or a job move" },
    { value: "own-product", label: "Build my own product" },
    { value: "other", label: "Something else" },
  ],
  /** Qualifying questions on the waitlist form. Scored in src/lib/lead-score.ts. */
  roles: [
    { value: "software", label: "Software or full-stack developer" },
    { value: "data-ml", label: "Data, ML or analytics" },
    { value: "cloud-devops", label: "Cloud, DevOps or SRE" },
    { value: "qa-security-infra", label: "QA, security or IT infrastructure" },
    { value: "eng-lead", label: "Tech lead, architect or engineering manager" },
    { value: "non-engineering", label: "Product, design or another non-engineering role" },
    { value: "student", label: "Student or looking for my first job" },
  ],
  experience: [
    { value: "0-2", label: "0–2 years" },
    { value: "3-5", label: "3–5 years" },
    { value: "6-10", label: "6–10 years" },
    { value: "11-15", label: "11–15 years" },
    { value: "15+", label: "More than 15 years" },
  ],
  payers: [
    { value: "self", label: "I'm paying myself" },
    { value: "employer", label: "My employer would pay" },
    { value: "undecided", label: "Not sure yet" },
  ],
  /** One-pager for learners whose employer would pay. */
  sponsorHref: "/sponsor",
} as const;

/**
 * UTM convention for every link that points at the waitlist. Keep utm_source
 * to these values so the admin source counts stay comparable:
 *   ?utm_source=<source>&utm_medium=<post|dm|group|email|pdf|referral>&utm_campaign=cohort2
 * Waitlisters' own share links add ref=<their code> and utm_medium=referral.
 * Affiliate partners' links (partnerLink() in src/lib/partner.ts) use
 * utm_source=partner&utm_medium=affiliate and add partner=<slug>.
 */
export const UTM_SOURCES = ["linkedin", "whatsapp", "newsletter", "ifres", "partner"] as const;

/**
 * "Share your spot" copy shown after someone joins the waitlist. The text is
 * prefilled, and the learner can edit it before posting. Paste a version from
 * share.intelliforge.tech here to change it.
 */
export const WAITLIST_SHARE = {
  linkedinPost: (url: string) =>
    `I've joined the waitlist for ${COHORT_2.name} of the IntelliForge AI Bootcamp: 12 weeks of live, build-first sprints where you ship real AI products (a Claude chatbot, RAG, agents) to production. First class ${COHORT_2.firstClassShort}.\n\nIf you're a developer who wants to ship AI at work, join me:\n${url}`,
  whatsappMessage: (url: string) =>
    `I've joined the IntelliForge AI ${COHORT_2.name} waitlist: live AI build sprints, first class ${COHORT_2.firstClassShort}. Join me: ${url}`,
} as const;

/**
 * Sends the tier-specific welcome email (A: personal note, B: standard,
 * C: setup-course first) instead of the one standard email. Off until the
 * tiered copy is approved; while off, every tier gets the standard email.
 */
export const TIERED_WELCOME_EMAILS = false;

/**
 * Whether the site sells seats. Set by hand, not by date: turn it on for the
 * launch weekend, once the seed has run and SPRINT_COHORT_WHATSAPP points at the
 * Cohort 2 group. While closed, every sprint CTA points at the waitlist.
 */
const SPRINT_ENROLLMENT_OPEN: boolean = true;

/**
 * The Cohort 2 programme: six 2-week sprints, one Razorpay checkout each. A slug
 * here must have a Sprint row (prisma/seed.ts) with the same price and dates.
 * Classes are Sat & Sun, 7:30–10:00 AM IST (02:00–04:30 UTC). startIso is the first class and
 * endIso the last.
 */
export const COHORT_2_SPRINTS = [
  {
    number: 1,
    slug: "ai-sprint-c2-s1",
    title: "Chatbot + RAG",
    weeks: "Weeks 1–2",
    ships: "A Claude chatbot and a RAG system, both deployed to production.",
    dates: "6–14 Feb 2027",
    firstClass: "Saturday, 06/02/2027",
    startIso: "2027-02-06T02:00:00.000Z",
    endIso: "2027-02-14T02:00:00.000Z",
  },
  {
    number: 2,
    slug: "ai-sprint-c2-s2",
    title: "Tool Calling & Agent Workflows",
    weeks: "Weeks 3–4",
    ships: "A working AI agent with tool calling on a live endpoint.",
    dates: "20–28 Feb 2027",
    firstClass: "Saturday, 20/02/2027",
    startIso: "2027-02-20T02:00:00.000Z",
    endIso: "2027-02-28T02:00:00.000Z",
  },
  {
    number: 3,
    slug: "ai-sprint-c2-s3",
    title: "Multi-Agent Systems & Integration",
    weeks: "Weeks 5–6",
    ships: "A multi-agent system wired into enterprise integration patterns.",
    dates: "6–14 Mar 2027",
    firstClass: "Saturday, 06/03/2027",
    startIso: "2027-03-06T02:00:00.000Z",
    endIso: "2027-03-14T02:00:00.000Z",
  },
  {
    number: 4,
    slug: "ai-sprint-c2-s4",
    title: "Production & Workflow Automation",
    weeks: "Weeks 7–8",
    ships: "A production deployment and an automated AI workflow.",
    dates: "20–28 Mar 2027",
    firstClass: "Saturday, 20/03/2027",
    startIso: "2027-03-20T02:00:00.000Z",
    endIso: "2027-03-28T02:00:00.000Z",
  },
  {
    number: 5,
    slug: "ai-sprint-c2-s5",
    title: "Vibe Coding & Your Micro-SaaS",
    weeks: "Weeks 9–10",
    ships: "The first working version of your own AI micro-SaaS.",
    dates: "3–11 Apr 2027",
    firstClass: "Saturday, 03/04/2027",
    startIso: "2027-04-03T02:00:00.000Z",
    endIso: "2027-04-11T02:00:00.000Z",
  },
  {
    number: 6,
    slug: "ai-sprint-c2-s6",
    title: "Launch & Demo Day",
    weeks: "Weeks 11–12",
    ships: "Your launched product, plus Demo Day and credential issuance.",
    dates: "17–25 Apr 2027",
    firstClass: "Saturday, 17/04/2027",
    startIso: "2027-04-17T02:00:00.000Z",
    endIso: "2027-04-25T02:00:00.000Z",
  },
] as const;

/** The closed Cohort 1 run. Kept so its orders still confirm and fulfil. */
export const COHORT_1_SPRINT_SLUG = "ai-sprint-jun-2026";

export const SPRINT_PRICE_IN_PAISE = 499900;

export function findCohort2Sprint(slug: string | null | undefined) {
  return COHORT_2_SPRINTS.find((sprint) => sprint.slug === slug);
}

/**
 * Answer-first facts: the questions people put to search and AI assistants
 * ("how much is…", "when does… start"). Each answer opens with the fact and
 * repeats the programme's name so it still makes sense quoted on its own.
 * Built from the constants above, so they never disagree with the pages.
 */
export const FACT_FAQ_ITEMS = [
  {
    question: "How much does the IntelliForge AI Bootcamp cost?",
    answer: `${PRICING.perSprint.price} per 2-week sprint. The full 12-week IntelliForge AI Bootcamp is six sprints, ${PRICING.fullProgramme.price} in all, paid one sprint at a time with no upfront plan, so you can stop after any sprint.`,
  },
  {
    question: `When does ${COHORT_2.name} of the IntelliForge AI Bootcamp start?`,
    answer: `${SPRINT_ENROLLMENT_OPEN ? `Enrolment for ${COHORT_2.name} is open now` : `Enrolment for ${COHORT_2.name} opens ${COHORT_2.launchWeekend}`}, and the first class is ${COHORT_2.firstClass}. The six sprints run until ${new Intl.DateTimeFormat("en-IN", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Kolkata" }).format(new Date(COHORT_2_SPRINTS[COHORT_2_SPRINTS.length - 1].endIso))}, live on Zoom every Saturday and Sunday, 7:30–10 AM IST, so you can join from anywhere.`,
  },
  {
    question: "Who is the IntelliForge AI Bootcamp for?",
    answer: `Working engineers, typically with 5–15 years of experience in software, data, cloud or DevOps, or technical leadership, who want to ship AI features in the job they already have. You need basic Python and a working knowledge of APIs; no prior ML or AI experience is required. Each sprint ends with something deployed to production, such as a Claude chatbot, a RAG system or a tool-calling agent.`,
  },
];

export const CTA_MICRO_TRUST = {
  freeDemo: "Live demo · No signup · See the curriculum before you pay",
  sprint: SPRINT_ENROLLMENT_OPEN
    ? "Two live deploy URLs in 14 days · Razorpay checkout · Built for working engineers"
    : `Enrolment opens ${COHORT_2.launchWeekendShort} · First class ${COHORT_2.firstClassShort} · Free to join`,
  freeClass: "No payment · No commitment · Real curriculum preview",
} as const;

export const SPRINT_CONFIG = {
  name: "2-Week AI Sprint",
  priceDisplay: "₹4,999",
  session1Date: COHORT_2_SPRINTS[0].firstClass,
  cohortStartDate: "06/02/2027",
  cohortEndDate: "14/02/2027",
  /** The sprint /sprint sells. Other sprints are bought from /sprint/all. */
  slug: COHORT_2_SPRINTS[0].slug,
  seatsTotal: 30,
  href: "/sprint",
  enrollmentOpen: SPRINT_ENROLLMENT_OPEN,
  ctaHref: SPRINT_ENROLLMENT_OPEN ? "/sprint" : COHORT_2.waitlistHref,
  ctaLabel: SPRINT_ENROLLMENT_OPEN
    ? "Ship Proof in 14 Days — ₹4,999"
    : `Join the ${COHORT_2.name} waitlist`,
  ctaLabelShort: SPRINT_ENROLLMENT_OPEN
    ? "Ship in 14 Days — ₹4,999"
    : "Join the waitlist",
  urgencyLine:
    "Built for engineers with a pitch, client demo or review on the calendar — not 'someday' learners.",
  liveScheduleSummary:
    "Live on Zoom every Saturday & Sunday — 7:30–10 AM IST",
};

/** Shared by the contact form and its API route. */
export const CONTACT_FORM_LIMITS = {
  name: 120,
  email: 254,
  phone: 20,
  message: 2000,
} as const;

export const NAV_LINKS = [
  { label: "Build-Alongside", href: "#build-alongside" },
  { label: "Credential", href: "#credential" },
  { label: "Curriculum", href: "#curriculum" },
  { label: "Free Demo", href: "#free-preview" },
  { label: "CCAR-F Prep", href: "/claude" },
  { label: "Pricing", href: "#pricing" },
  { label: "FAQ", href: "#faq" },
  { label: "Contact", href: "#contact" },
];

export const FUNNEL_STEPS = [
  {
    step: 1,
    label: "Try the free demo",
    description: "Watch a live session — no signup",
    href: FREE_LIVE_DEMO_URL,
    external: true,
  },
  {
    step: 2,
    label: SPRINT_CONFIG.enrollmentOpen
      ? "Join the 2-Week Sprint"
      : SPRINT_CONFIG.ctaLabel,
    description: SPRINT_CONFIG.enrollmentOpen
      ? "₹4,999 · two live AI products in 14 days"
      : `Enrolment opens ${COHORT_2.launchWeekendShort}`,
    href: SPRINT_CONFIG.ctaHref,
    external: false,
  },
  {
    step: 3,
    label: "Share your verified win",
    description: "Graduates post shipped-product links",
    href: SITE_CONFIG.share,
    external: true,
  },
];

type OptionValue<T extends readonly { value: string }[]> = T[number]["value"];

/**
 * Homepage copy. The hero is the waitlist form written as one sentence the
 * visitor completes, so each option needs a phrase that reads inside it. The
 * values are the ones /api/waitlist accepts, so the sentence can't drift from
 * the lead score.
 */
export const HOME = {
  headline: "Ship AI in the job you already have.",
  subhead:
    "Twelve weekends of live, build-first sprints for working engineers. You leave with AI running in production, not a certificate of attendance.",
  sentence: {
    roles: {
      software: "software development",
      "data-ml": "data, ML or analytics",
      "cloud-devops": "cloud, DevOps or SRE",
      "qa-security-infra": "QA, security or IT infra",
      "eng-lead": "engineering leadership",
      "non-engineering": "product, design or another role",
      student: "nothing yet, I'm a student",
    } satisfies Record<OptionValue<typeof COHORT_2.roles>, string>,
    experience: {
      "0-2": "0–2 years",
      "3-5": "3–5 years",
      "6-10": "6–10 years",
      "11-15": "11–15 years",
      "15+": "15+ years",
    } satisfies Record<OptionValue<typeof COHORT_2.experience>, string>,
    motivations: {
      "ship-at-work": "ship AI in my current job",
      "job-move": "prepare for a job move",
      "own-product": "build my own product",
      other: "do something else with AI",
    } satisfies Record<OptionValue<typeof COHORT_2.motivations>, string>,
    payers: {
      self: "I'd pay for it myself",
      employer: "my employer would pay",
      undecided: "I'm not sure who'd pay",
    } satisfies Record<OptionValue<typeof COHORT_2.payers>, string>,
  },
  shipsHeading: "Twelve weekends. Six things you ship.",
  demoLine: "Not sure yet? Sit in on a free demo class",
} as const;

/**
 * Homepage look inside the LMS course every sprint unlocks. Lesson titles and
 * lengths are copied from the public outline at LMS_UPSKILL_ROADMAP_URL, so
 * re-check them there when the course changes. The LMS numbers its modules by
 * week and those weeks don't line up with the sprints, so the numbers are left
 * off, as are course-wide lesson counts, which grow with every recording.
 */
export const LMS_PEEK = {
  heading: "Where it runs",
  title: "Everything outside class lives in one course.",
  body: "Classes are live on Zoom. The reading, the build briefs and the recordings are on our learning platform, and any sprint unlocks the whole course. Here are three modules from it.",
  modules: [
    {
      title: "AI & LLM Foundations",
      lessons: [
        { kind: "Read", title: "Core Topics: How LLMs Actually Work", minutes: 25 },
        { kind: "Build", title: "CLI Chatbot with 3 Prompt Patterns", minutes: 60 },
        { kind: "Watch", title: "AI/ML Fundamentals", minutes: 110 },
        { kind: "Watch", title: "Prompting Techniques - 01", minutes: 60 },
        { kind: "Watch", title: "Claude and Multi Turn AI ChatBot", minutes: 124 },
      ],
    },
    {
      title: "RAG Systems Architecture",
      lessons: [
        { kind: "Read", title: "Core Topics: Production RAG Pipelines", minutes: 30 },
        { kind: "Build", title: "Research-to-Deck Generator", minutes: 180 },
        { kind: "Watch", title: "RAG Architecture 01", minutes: 192 },
        { kind: "Watch", title: "RAG Architecture 02", minutes: 193 },
        { kind: "Watch", title: "RAG System Fine Tuning and Techniques", minutes: 195 },
      ],
    },
    {
      title: "AI Agent Design Patterns",
      lessons: [
        { kind: "Read", title: "Core Topics: From LLM Calls to Autonomous Agents", minutes: 30 },
        { kind: "Build", title: "Compliance Sentinel Agent", minutes: 240 },
        { kind: "Watch", title: "Let's Build AI Agents", minutes: 185 },
        { kind: "Watch", title: "Deploy AI Agents", minutes: 184 },
        { kind: "Watch", title: "Evolve with AI Agents", minutes: 190 },
      ],
    },
  ],
  linkLabel: "See the full course outline",
} as const;
