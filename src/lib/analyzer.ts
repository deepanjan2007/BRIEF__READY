/* BriefReady deterministic browser-side brief analyzer.
   Zero external APIs, zero uploads, zero guesswork. */

export type FindingStatus = 'confirmed' | 'unclear' | 'missing';

export interface TextSpan {
  s: number;
  e: number;
  x: string;
}

export interface AuditFinding {
  id: string;
  label: string;
  pr: 1 | 2 | 3;
  q: string;
  st: FindingStatus;
  ev?: TextSpan[];
  v?: string;
  why?: string;
  vague?: boolean;
  userAnswer?: string;
}

export interface SampleRequest {
  id: string;
  label: string;
  shortDesc: string;
  accent: string;
  text: string;
}

export interface BriefCheckpointMeta {
  id: string;
  label: string;
  priority: 'High' | 'Medium' | 'Low';
  summary: string;
  example: string;
}

export const TBC = 'To be confirmed';

export const SAMPLES: SampleRequest[] = [
  {
    id: 'vague',
    label: 'Vague request',
    shortDesc: 'Bakery site with "modern" and "ASAP"',
    accent: '#f1f5f9',
    text: "Hi! We need a modern website for our bakery ASAP. It should be clean and simple, with an online ordering option. We’ll send the photos later. Let me know what you need.",
  },
  {
    id: 'detailed',
    label: 'Detailed request',
    shortDesc: '5-page WordPress build with deadline & budget',
    accent: '#f1f5f9',
    text: 'Please build a 5-page website (Home, About, Services, Gallery, Contact) with a contact form and WhatsApp button. Content and logo will be provided by us. Deadline is 20 December. Budget is $800. Two rounds of revisions included, delivered on WordPress.',
  },
  {
    id: 'app',
    label: 'App idea',
    shortDesc: 'Student homework app with flexible budget',
    accent: '#f1f5f9',
    text: 'Looking for someone to make an app for our students to track homework. It needs to be user-friendly and fast. We want to launch soon and the budget is flexible.',
  },
  {
    id: 'ecommerce',
    label: 'Store redesign',
    shortDesc: 'Shopify store with checkout & analytics',
    accent: '#f1f5f9',
    text: 'We want an online store on Shopify for our local coffee customers with checkout, reviews, and newsletter sign-up. Target launch is 15 March with a $2,400 budget. We have our brand colours and logo ready, and need 3 pages (Home, Shop, Contact).',
  },
];

export const CHECKPOINTS_META: BriefCheckpointMeta[] = [
  {
    id: 'type',
    label: 'Deliverable',
    priority: 'High',
    summary: 'Confirms whether you are building a website, mobile app, store, or branding.',
    example: 'e-commerce store, 5-page website, mobile app',
  },
  {
    id: 'pages',
    label: 'Pages or screens',
    priority: 'High',
    summary: 'Captures exact page counts or named screens before scope creeps.',
    example: '5 pages (Home, About, Services, Gallery, Contact)',
  },
  {
    id: 'feat',
    label: 'Key features',
    priority: 'Medium',
    summary: 'Extracts concrete functionality like booking, payments, or forms.',
    example: 'online ordering, contact form, WhatsApp button',
  },
  {
    id: 'content',
    label: 'Content & assets',
    priority: 'High',
    summary: 'Flags who supplies copy, photos, and logos—and spots "send later" traps.',
    example: 'Content and logo will be provided by us',
  },
  {
    id: 'date',
    label: 'Exact deadline',
    priority: 'High',
    summary: 'Separates real calendar dates from risky words like "ASAP" or "soon".',
    example: 'Deadline is 20 December',
  },
  {
    id: 'budget',
    label: 'Budget range',
    priority: 'Medium',
    summary: 'Looks for explicit figures and warns when budget is left "flexible".',
    example: '$800, $2,400, INR 45,000',
  },
  {
    id: 'tech',
    label: 'Platform & hosting',
    priority: 'Medium',
    summary: 'Identifies required stacks like WordPress, Shopify, React, or Flutter.',
    example: 'delivered on WordPress, Shopify',
  },
  {
    id: 'aud',
    label: 'Target audience',
    priority: 'Low',
    summary: 'Checks whether end users are named so UX decisions have an anchor.',
    example: 'for our students, for local coffee customers',
  },
  {
    id: 'done',
    label: 'Definition of done',
    priority: 'High',
    summary: 'Verifies revision counts, sign-off rules, and acceptance criteria.',
    example: 'Two rounds of revisions included',
  },
  {
    id: 'brand',
    label: 'Brand references',
    priority: 'Low',
    summary: 'Finds existing logos, hex colours, fonts, or reference sites.',
    example: 'brand colours and logo ready',
  },
];

const cap = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : '');

const grab = (t: string, re: RegExp): TextSpan[] =>
  [...t.matchAll(new RegExp(re.source, 'gi'))].map((m) => ({
    s: m.index ?? 0,
    e: (m.index ?? 0) + m[0].length,
    x: m[0],
  }));

const uq = (a: TextSpan[]) =>
  a.filter(
    (m, i) => a.findIndex((o) => o.x.toLowerCase() === m.x.toLowerCase()) === i
  );

const ok = (ev: TextSpan[], v?: string) => ({
  st: 'confirmed' as const,
  ev,
  v: v ?? ev.map((a) => a.x).join(', '),
});
const no = (why: string) => ({ st: 'missing' as const, why });
const hm = (ev: TextSpan[], why: string) => ({
  st: 'unclear' as const,
  ev,
  why,
});

/* ---------- patterns ---------- */
const MON = '(?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*';
const DATE = `(?:\\d{1,2}(?:st|nd|rd|th)?\\s+(?:of\\s+)?${MON}|${MON}\\.?\\s+\\d{1,2}(?:st|nd|rd|th)?|(?:mon|tues|wednes|thurs|fri|satur|sun)day|tomorrow|next\\s+(?:week|month)|end\\s+of\\s+(?:the\\s+)?(?:week|month|year)|\\d{1,2}[/.-]\\d{1,2}(?:[/.-]\\d{2,4})?)`;
const DL = new RegExp(
  `\\b(?:(?:by|before|until|on|due(?:\\s+on)?|deadline(?:\\s+is)?(?:\\s+on)?|target\\s+launch(?:\\s+is)?)\\s+(?:the\\s+)?${DATE}|(?:within|in)\\s+(?:\\d+|one|two|three|four|five|six|seven|ten|a\\s+couple\\s+of)\\s+(?:days?|weeks?|months?))`
);
const WORD =
  '(?:content|copy|text|photos?|images?|pictures?|videos?|logo|assets?)';
const CR = new RegExp(
  `\\b(?:(?:we|i|you|they|client)(?:['’]ll|\\s+will|\\s+can)?\\s+(?:provide|send|supply|share|write)[^.!?]{0,40}?${WORD}|${WORD}[^.!?]{0,30}?(?:provided|supplied|sent|written)\\s+by\\s+\\w+)`
);

interface FieldRule {
  id: string;
  label: string;
  pr: 1 | 2 | 3;
  q: string;
  rule: (t: string) => {
    st: FindingStatus;
    ev?: TextSpan[];
    v?: string;
    why?: string;
  };
}

const FIELDS: FieldRule[] = [
  {
    id: 'type',
    label: 'Deliverable',
    pr: 1,
    q: 'What exactly should we deliver: a website, a web app, branding, something else?',
    rule: (t) => {
      const m = grab(
        t,
        /\b(?:e-?commerce (?:store|site|website)|online (?:store|shop)|landing page|web ?site|web ?app|mobile app|app|portfolio|blog|dashboard|logo|branding|software|platform)\b/
      );
      return m.length
        ? ok([m[0]])
        : no('The request never says what should be delivered.');
    },
  },
  {
    id: 'pages',
    label: 'Pages or screens',
    pr: 1,
    q: 'Which pages or screens are needed, and roughly how many?',
    rule: (t) => {
      const m = grab(
        t,
        /\b(?:\d+|one|two|three|four|five|six|seven|eight|nine|ten)[\s-]*(?:pages?|screens?)\b/
      );
      const n = uq(
        grab(
          t,
          /\b(?:home|about|services?|contact|gallery|pricing|portfolio|shop|faq)\b/
        )
      );
      if (m.length) {
        return ok(
          [...m, ...n],
          m[0].x + (n.length > 1 ? ` (${n.map((a) => a.x).join(', ')})` : '')
        );
      }
      return n.length > 1 ? ok(n) : no('No page count or page list is given.');
    },
  },
  {
    id: 'feat',
    label: 'Key features',
    pr: 2,
    q: 'Which features must be in the first version, and which can wait?',
    rule: (t) => {
      const m = uq(
        grab(
          t,
          /\b(?:contact form|login|sign[- ]?up|payments?|checkout|online ordering|ordering|booking|appointments?|shopping cart|cart|search|admin panel|newsletter|live chat|whatsapp(?: button)?|multi-?language|seo|analytics|notifications?|map|testimonials?|reviews?)\b/
        )
      );
      return m.length ? ok(m) : no('No specific features are listed.');
    },
  },
  {
    id: 'content',
    label: 'Content and assets',
    pr: 1,
    q: 'Who will provide the text, photos and logo, and by what date?',
    rule: (t) => {
      const m = grab(t, CR);
      const w = grab(t, new RegExp(`\\b${WORD}\\b`));
      if (m.length) {
        const e = m[0];
        return /later|soon|eventually|tbd|sometime/i.test(
          t.slice(e.s, e.e + 30)
        )
          ? hm([e], 'Who provides it is stated, but “later” gives no date.')
          : ok([e]);
      }
      return w.length
        ? hm([w[0]], 'Content is mentioned, but not who provides it or when.')
        : no('Nothing says who writes the text or supplies photos and logo.');
    },
  },
  {
    id: 'date',
    label: 'Deadline',
    pr: 1,
    q: 'What is the exact delivery date, and is anything tied to it (a launch, an event)?',
    rule: (t) => {
      const d = grab(t, DL);
      if (d.length) return ok([d[0]]);
      const v = grab(
        t,
        /\b(?:asap|as soon as possible|urgent(?:ly)?|right away|immediately|soon|quick(?:ly)?|rush)\b/
      );
      return v.length
        ? hm(
            [v[0]],
            `“${v[0].x}” is not a date, so people will read it differently.`
          )
        : no('No deadline or timeframe is given.');
    },
  },
  {
    id: 'budget',
    label: 'Budget',
    pr: 2,
    q: 'What is the budget or price range, and how is it paid (fixed price, milestones)?',
    rule: (t) => {
      const m = grab(
        t,
        /(?:[$£€₹]\s?\d[\d,]*(?:\.\d+)?\s?k?|\b(?:usd|inr|eur|gbp|rs\.?)\s?\d[\d,]*(?:\.\d+)?|\b\d[\d,]*\s?(?:dollars|usd|inr|rupees|euros)\b)/
      );
      if (m.length) return ok([m[0]]);
      const b = grab(
        t,
        /\b(?:budget|affordable|cheap|low[- ]cost)\b[^.,;!?]{0,22}/
      );
      return b.length
        ? hm([b[0]], 'A budget is hinted at, but no amount or range is given.')
        : no('No budget or price range is mentioned.');
    },
  },
  {
    id: 'tech',
    label: 'Platform and hosting',
    pr: 2,
    q: 'Is a platform or tool required (WordPress, Shopify, …)? Who owns hosting and the domain?',
    rule: (t) => {
      const m = uq(
        grab(
          t,
          /\b(?:wordpress|shopify|wix|webflow|squarespace|react|angular|vue|next\.?js|django|laravel|flutter|react native|ios|android|html|figma)\b/
        )
      );
      return m.length
        ? ok(m)
        : no('No platform, tech stack or hosting preference is stated.');
    },
  },
  {
    id: 'aud',
    label: 'Target audience',
    pr: 3,
    q: 'Who will use this, and what should they be able to do?',
    rule: (t) => {
      const m = grab(
        t,
        /\b(?:for|target(?:ing)?|aimed at)\s+(?:our|my|the|its|young|local)?\s*(?:[a-z-]+\s+){0,2}?(?:customers|clients|students|users|visitors|members|patients|readers|teachers|parents|shoppers|audience)\b/
      );
      return m.length
        ? ok([m[0]])
        : no('The request does not say who the end users are.');
    },
  },
  {
    id: 'done',
    label: 'Definition of done',
    pr: 1,
    q: 'How will we know it is finished? Who approves it, and how many revision rounds are included?',
    rule: (t) => {
      const m = grab(
        t,
        /\b(?:(?:\d+|one|two|three|four|five|unlimited)\s+(?:rounds?\s+of\s+)?revisions?|sign[- ]?off|acceptance criteria|definition of done)\b/
      );
      return m.length
        ? ok([m[0]])
        : no(
            'Nothing says how completion or approval is decided, a common source of disputes.'
          );
    },
  },
  {
    id: 'brand',
    label: 'Brand and style references',
    pr: 3,
    q: 'Do you have a logo, colours, fonts or example sites we should follow?',
    rule: (t) => {
      const m = uq(
        grab(
          t,
          /\b(?:logo|brand (?:colou?rs|guidelines|kit)|style ?guide|colou?r (?:palette|scheme)|fonts?|reference sites?)\b|#[0-9a-f]{6}\b/
        )
      );
      return m.length
        ? ok(m)
        : no('No logo, colours or style references are mentioned.');
    },
  },
];

const VAGUE_RULES: Array<[RegExp, string, string, 1 | 2 | 3]> = [
  [
    /\b(?:modern|sleek|stylish|stunning|beautiful|attractive|eye-catching|premium|clean|minimal(?:ist)?)\b/,
    'is subjective and can mean many different looks.',
    'Which 2–3 websites or apps do you like, and what do you like about them?',
    2,
  ],
  [
    /\b(?:simple|easy|intuitive|user-friendly|seamless|fast)\b/,
    'cannot be measured as written.',
    'What are the main things a user must do, and what counts as “easy” or “fast” for them?',
    2,
  ],
  [
    /\b(?:quick|quickly|asap|urgent|urgently|soon|rush)\b/,
    'is not a date.',
    'What is the exact deadline?',
    1,
  ],
  [
    /\b(?:professional|high[- ]quality)\b/,
    'sets no standard to build or test against.',
    'What would “done well” look like? Can you share an example?',
    3,
  ],
  [
    /\b(?:flexible|robust|scalable|secure|etc)\b/,
    'leaves the scope open.',
    'Please list exactly what is included, and what is not.',
    2,
  ],
];

export function analyzeBrief(text: string): AuditFinding[] {
  const out: AuditFinding[] = FIELDS.map((f) => ({
    id: f.id,
    label: f.label,
    pr: f.pr,
    q: f.q,
    ...f.rule(text),
  }));

  const used = out.flatMap((o) => o.ev || []);
  const seen = new Set<string>();
  let n = 0;

  VAGUE_RULES.forEach(([re, why, q, pr]) => {
    grab(text, re).forEach((m) => {
      const k = m.x.toLowerCase();
      if (
        seen.has(k) ||
        n >= 6 ||
        used.some((u) => m.s < u.e && m.e > u.s)
      ) {
        return;
      }
      seen.add(k);
      used.push(m);
      n++;
      out.push({
        id: 'v' + n,
        label: `Vague: “${m.x}”`,
        pr,
        q,
        st: 'unclear',
        ev: [m],
        why: `“${m.x}” ${why}`,
        vague: true,
      });
    });
  });

  return out;
}

export function getEffectiveStatus(
  finding: AuditFinding,
  overrides: Record<string, string>
): FindingStatus {
  if (overrides[finding.id]?.trim()) return 'confirmed';
  return finding.st;
}

export function computeReadiness(
  findings: AuditFinding[],
  overrides: Record<string, string> = {}
) {
  let confirmed = 0;
  let unclear = 0;
  let missing = 0;

  for (const r of findings) {
    const st = getEffectiveStatus(r, overrides);
    if (st === 'confirmed') confirmed++;
    else if (st === 'unclear') unclear++;
    else missing++;
  }

  const total = findings.length || 1;
  const score = Math.round(((confirmed + unclear / 2) / total) * 100);
  const verdict =
    score < 40
      ? 'Not ready to start'
      : score < 75
        ? 'A few answers needed'
        : score < 100
          ? 'Nearly ready to build'
          : 'Ready for kick-off';

  return { confirmed, unclear, missing, score, verdict };
}

export interface GeneratedDocs {
  brief: string;
  list: string;
  ask: string;
}

export function buildDocuments(
  findings: AuditFinding[],
  originalText: string,
  overrides: Record<string, string> = {}
): GeneratedDocs {
  const core = findings.filter((r) => !r.vague);
  const vag = findings.filter((r) => r.vague);
  const open = findings.filter(
    (r) => getEffectiveStatus(r, overrides) !== 'confirmed'
  );

  const val = (r: AuditFinding) => {
    const manual = overrides[r.id]?.trim();
    if (manual) return `${cap(manual)} (confirmed via follow-up)`;
    return r.st === 'confirmed' ? cap(r.v || '') : TBC;
  };

  const resolvedVague = vag.filter((r) => overrides[r.id]?.trim());
  const openVague = vag.filter((r) => !overrides[r.id]?.trim());

  const brief =
    `PROJECT BRIEF (DRAFT)\nBuilt only from details the client confirmed. Everything else is marked "${TBC}".\n\n` +
    core.map((r) => `${r.label}: ${val(r)}`).join('\n') +
    (resolvedVague.length
      ? `\n\nClarified wording:\n` +
        resolvedVague
          .map((r) => `- ${r.label}: ${cap(overrides[r.id].trim())}`)
          .join('\n')
      : '') +
    (openVague.length
      ? `\n\nVague wording to define with the client: ${openVague
          .map((r) => `“${r.ev?.[0]?.x ?? ''}”`)
          .join(', ')} (${TBC})`
      : '') +
    `\n\nClient’s original request:\n“${originalText}”`;

  const yes = core
    .filter((r) => getEffectiveStatus(r, overrides) === 'confirmed')
    .flatMap((r) => {
      const manual = overrides[r.id]?.trim();
      if (manual) return [`[ ] ${r.label}: ${cap(manual)}`];
      if (r.id === 'feat' && r.ev) {
        return r.ev.map((e) => `[ ] ${cap(e.x)}`);
      }
      return [`[ ] ${r.label}: ${cap(r.v || '')}`];
    });

  const todo = open.map(
    (r) => `[ ] ${r.vague ? 'Define ' + r.label.slice(7) : r.label} (${TBC})`
  );

  const list = `DELIVERABLES CHECKLIST\n\nConfirmed by the client\n${
    yes.join('\n') || 'Nothing confirmed yet'
  }\n\nNeeds the client’s answer\n${todo.join('\n') || 'Nothing outstanding'}`;

  const seen = new Set<string>();
  const qs = open
    .slice()
    .sort((a, b) => a.pr - b.pr)
    .filter((r) => !seen.has(r.q) && (seen.add(r.q), true))
    .slice(0, 8);

  let n = 0;
  const body = ([1, 2, 3] as const)
    .map((p) => {
      const x = qs.filter((r) => r.pr === p);
      return x.length
        ? `${['High', 'Medium', 'Low'][p - 1]} priority\n` +
            x.map((r) => `${++n}. ${r.q}`).join('\n')
        : '';
    })
    .filter(Boolean)
    .join('\n\n');

  const ask = `Hi! Thanks for sending this over. Before we start, could you help with these questions? Most important first.\n\n${
    body || 'Everything we need is already confirmed. Thank you!'
  }\n\nThanks!`;

  return { brief, list, ask };
}

export interface HighlightSegment {
  text: string;
  findingId?: string;
  status?: 'c' | 'u';
}

export function buildHighlightSegments(
  originalText: string,
  findings: AuditFinding[],
  overrides: Record<string, string> = {}
): HighlightSegment[] {
  const ranges = findings
    .filter((r) => r.ev && r.st !== 'missing')
    .flatMap((r) =>
      (r.ev || []).map((e) => ({
        ...e,
        k: (getEffectiveStatus(r, overrides) === 'confirmed' ? 'c' : 'u') as
          | 'c'
          | 'u',
        id: r.id,
      }))
    )
    .sort((a, b) => a.s - b.s);

  const segments: HighlightSegment[] = [];
  let p = 0;

  for (const r of ranges) {
    if (r.s < p) continue;
    if (r.s > p) {
      segments.push({ text: originalText.slice(p, r.s) });
    }
    segments.push({
      text: originalText.slice(r.s, r.e),
      findingId: r.id,
      status: r.k,
    });
    p = r.e;
  }

  if (p < originalText.length) {
    segments.push({ text: originalText.slice(p) });
  }

  return segments;
}
