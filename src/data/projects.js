// Projects shown in "Selected work".
//
// Optional case-study fields (a card or dialog without them looks as before):
//   metrics      up to three { value, label } shown under the card summary
//   role         one line that says plainly what my part was (contributors)
//   scale        { scope, items: [{ value, label }] } stat tiles in the dialog;
//                scope says whose numbers they are ("Platform · team-wide", "Sole developer")
//   impact       { text, label, before, after, unit } my measured improvement
//   engineering  { challenge, approach, tradeoff }
//   source       where the numbers come from, and when
//
// Every number here is real and dated. Platform totals are labelled team-wide.

export const highlights = {
  items: [
    { value: '320+', label: 'pharmacies in Ghana run software I build features for' },
    { value: '1.75', unit: 'M', label: 'pharmacy receipts synced to the cloud' },
    { value: '60', unit: 'M', label: 'records synced a month, peaking near 1,700 a second' },
    { value: '3.2', unit: '×', label: 'faster inventory sync after my fix (70 s to 22 s)' },
  ],
  source: 'Production data, December 2026',
  scope: 'Platform totals are team-wide; the speed-up is mine',
}

export const projects = [
  {
    id: 13,
    featured: true,
    contributor: true,
    title: 'RigelOS',
    image: '/projects/rigelos.jpg',
    imageAlt: 'RigelOS sales activity report with sales totals, busiest day, peak hour and a sales-by-day chart (demo data)',
    imageNote: 'Demo data',
    frameLabel: 'RigelOS · pharmacy till',
    summary: 'Offline-first point-of-sale and inventory software that runs in over 320 pharmacies across Ghana. Since July I have shipped features across it: supplier sourcing, consultations and prescriptions, payments, reports, and the sync to the cloud.',
    role: 'Developer on the team since July 2026: sourcing, consultations, payments, reports and sync',
    problem: 'A pharmacy has to keep selling when the internet drops, then get every sale, stock change and payment to the cloud without losing or duplicating anything.',
    stack: ['Nuxt', 'Vue', 'Chart.js'],
    metrics: [
      { value: '320+', label: 'pharmacies' },
      { value: '1.75M', label: 'receipts synced' },
      { value: '70→22s', label: 'inventory sync' },
    ],
    scale: {
      scope: 'Platform · team-wide',
      items: [
        { value: '320+', label: 'pharmacies run it' },
        { value: '1.75M', label: 'receipts synced to the cloud' },
        { value: 'GH₵354M', label: 'in sales recorded in the cloud' },
        { value: '2M', label: 'records synced a day' },
      ],
    },
    impact: {
      label: 'Inventory sync, one full pass',
      before: 70,
      after: 22,
      unit: 's',
      text: 'I found that a full inventory sync spent most of its time waiting on cloud round trips, one data type after another, and re-ran the Cloud Till import up to four times. I ran the work in parallel lanes and made the import run once per sync.',
    },
    engineering: {
      challenge: 'Each data type (sales, purchases, returns, insurance) has its own till endpoint, cloud table and sync cursor, and they were synced one after another. Sales items still have to arrive after their sales headers.',
      approach: 'I grouped the types into three lanes that run side by side and kept the order inside each lane, so headers still land before their items. A clean Cloud Till import is reused for two minutes; one with failures is never reused, so failed sales are retried.',
      tradeoff: 'Running lanes at once loads the cloud API harder in short bursts, and the lanes share one status, so I settle the result once at the end. Otherwise a lane that finished early could report "done" while another was still failing.',
    },
    features: [
      'Built supplier and marketplace sourcing: pharmacies request stock from suppliers, track the shared request queue alongside purchase orders, and load a sent order straight into a purchase invoice',
      'Built the consultation-to-till prescription handoff: a prescriber sends a prescription to the till, dosage is required, and prescriptions can be edited and resent',
      'Reworked payments and credit: split payment methods with subtypes and dates, credit-date access levels, wallet balances on statements and customer balances on receipts',
      'Added a shared date filter across all report tabs and a per-user, server-backed idle auto-logout',
      'Built the Cloud Till sync with attention reporting, sale-header sync for Accounts, and payables sync with in-button progress',
      'Made sales sync fetch payment details in bulk per window, falling back to one request per receipt when totals do not match',
    ],
    source: 'Cloud figures from the production database, 22 Dec 2026. Offline-only pharmacies are not included in them.',
    github: null,
    demo: null,
  },
  {
    id: 12,
    featured: true,
    title: 'SafeRx Hub',
    image: '/projects/saferx.jpg',
    imageAlt: 'SafeRx Hub sign-in screen with a sample disposal certificate',
    summary: 'Platform for pharmacies and facilities to register, submit expired products for safe disposal, pay, and receive disposal certificates. I built it end to end.',
    role: 'Sole developer',
    problem: 'Expired-medicine disposal needed one place for facility registration, itemised submissions, verified payments, admin review, and certificate delivery.',
    stack: ['React', 'Vite', 'Firebase', 'Cloud Functions', 'TanStack Query', 'Paystack'],
    metrics: [
      { value: '20', label: 'facilities' },
      { value: 'GH₵26.5k', label: 'verified payments' },
      { value: '3,701', label: 'items logged' },
    ],
    scale: {
      scope: 'Sole developer',
      items: [
        { value: '20', label: 'facilities registered' },
        { value: 'GH₵26.5k', label: 'in verified payments' },
        { value: '27', label: 'paid transactions' },
        { value: '3,701', label: 'expired items recorded' },
      ],
    },
    engineering: {
      challenge: 'Taking real money from facilities without double charges, lost payments or a price changing halfway through checkout.',
      approach: 'Every Paystack payment is checked on the server against the expected amount before anything is activated. A payment already marked paid is never processed twice, webhooks are signature-checked, and the price is locked when checkout starts.',
      tradeoff: 'Firebase and Cloud Functions mean no servers to run and automatic scaling. In return, complex reporting queries are harder, and cost grows with usage.',
    },
    features: [
      'Built the facility and admin consoles: registration, disposal sessions, submissions review, reports, user management, and fee and promo settings',
      'Implemented Paystack and bank-transfer payments, verified server-side in Cloud Functions before a facility is activated',
      'Wired Cloud Functions errors and logs into Hawkeye for production monitoring',
    ],
    source: 'Production database, 22 Dec 2026, since launch in May 2026.',
    github: null,
    demo: 'https://safe-rx-hub.vercel.app',
  },
  {
    id: 1,
    featured: true,
    title: 'UGMC-Canteen / Mayrit Cuisines',
    image: '/projects/mayrit.jpg',
    imageAlt: 'Mayrit Cuisines sign-in screen',
    summary: 'Hospital inventory and meal ordering platform with separate admin, kitchen, and nurse portals, in a pilot at the University of Ghana Medical Centre.',
    problem: 'Healthcare meal and stock workflows needed a reliable system spanning ward orders, stores operations, kitchen coordination, role-based access, and reporting.',
    stack: ['React', 'Vite', 'Firebase', 'React Router', 'Tailwind CSS', 'Recharts'],
    metrics: [
      { value: '2', label: 'wards live' },
      { value: '3', label: 'role portals' },
      { value: 'Pilot', label: 'at UGMC' },
    ],
    scale: {
      scope: 'Pilot',
      items: [
        { value: '2', label: 'wards live: Internal Medicine A and B' },
        { value: '3', label: 'portals: stores admin, kitchen, nurse' },
        { value: 'Next', label: 'rollout to every ward once approved' },
      ],
    },
    engineering: {
      challenge: 'Nurses, kitchen staff and stores need different access, and one ward must never see another ward\'s orders.',
      approach: 'Roles and ward assignments are enforced in the database security rules, not just hidden in the interface, so a nurse can only read their own ward\'s meal orders.',
      tradeoff: 'Starting with two wards is slower than a hospital-wide launch, but real workflow problems surface while they are cheap to fix.',
    },
    features: [
      'Built separate portals for inventory admins, kitchen staff, and nurse ward-ordering workflows',
      'Implemented stock operations, reporting, audit visibility, and menu or order management flows',
      'Added import, PDF export, and SMS delivery infrastructure for live hospital operations',
    ],
    github: null,
    demo: 'https://order.mayritcuisines.com',
  },
  {
    id: 10,
    featured: true,
    title: 'Hawkeye',
    image: '/projects/hawkeye.jpg',
    imageAlt: 'Hawkeye issues dashboard showing unresolved errors, event volume and recent issues',
    summary: 'Internal, self-hosted error tracker we use to monitor our production projects: issues, uptime checks, performance and logs, built on the open-source GlitchTip core.',
    problem: 'We wanted Sentry-style error tracking on our own server, with a modern interface and admin tools to operate it safely.',
    stack: ['React 19', 'TypeScript', 'TanStack Query', 'Django', 'PostgreSQL', 'Docker'],
    features: [
      'Built a new React 19 interface for issues, uptime monitors, performance traces, logs with live tail, settings, and 2FA sign-in',
      'Added an operator console and API to manage organisations, pause ingest, and deactivate users',
      'Fixed the admin exposing API tokens and issue content, and shipped a Docker Compose deployment for a VPS',
    ],
    github: 'https://github.com/Dominic62q/HawkeyeFrontendMain',
    demo: 'http://13.140.136.228:8090/',
  },
  {
    id: 7,
    contributor: true,
    title: 'MedsGH',
    image: '/projects/medsgh.jpg',
    imageAlt: 'MedsGH home page with sign-in',
    summary: 'The cloud platform RigelOS pharmacies sync into, and the e-pharmacy where customers order from them online. I work on the sync backend and the Cloud Till.',
    role: 'Contributor on a team platform: Cloud Till, sync and payables',
    problem: 'Hundreds of pharmacies push sales, stock, purchases and credit records all day, often in bursts after their internet comes back.',
    stack: ['Node.js', 'Express', 'MySQL', 'Redis', 'Nuxt 3', 'Vue'],
    metrics: [
      { value: '60M', label: 'records / month' },
      { value: '1.7k/s', label: 'peak sync' },
      { value: '150+', label: 'pharmacies syncing' },
    ],
    scale: {
      scope: 'Platform · team-wide',
      items: [
        { value: '150+', label: 'pharmacies syncing' },
        { value: '60M', label: 'records synced in 30 days' },
        { value: '1.7k/s', label: 'peak records per second' },
        { value: '0.3s', label: 'average sync run' },
      ],
    },
    engineering: {
      challenge: 'Pharmacy payables were rewritten on every sync even when nothing had changed, adding database writes for no reason.',
      approach: 'Before applying an invoice snapshot, the backend compares it field by field (amounts, balance, supplier, invoice numbers) with the stored payable and skips it when nothing would change.',
      tradeoff: 'Skipping writes is only safe if the comparison is complete, so it checks every field that can change instead of trusting a timestamp. That costs more code but avoids silently missing an update.',
    },
    features: [
      'Built the pharmacy Cloud Till backend and its mobile point-of-sale view',
      'Made payables sync skip unchanged invoice snapshots and flag sales that arrive without payment details',
      'Added API key expiry extension and fixed credit-limit and pesewas-to-cedis bugs in the admin',
    ],
    source: 'Production database, 22 Dec 2026 (last 30 days).',
    github: 'https://github.com/Ciraq-Inc/ajv',
    demo: 'https://medsgh.com',
  },
  {
    id: 2,
    staging: true,
    desktopOnly: true,
    title: 'AssetTrack Pro',
    image: '/projects/assettrack.jpg',
    imageAlt: 'AssetTrack Pro landing page with the asset register',
    summary: 'Multi-tenant asset, maintenance, repairs, consumables, and QR tracking platform, built alone and now in staging with the product manager.',
    problem: 'Operational teams needed a scalable system for asset records, maintenance history, QR-code workflows, repairs, stores, and reporting.',
    stack: ['Django/DRF', 'PostgreSQL', 'React', 'Celery', 'Redis', 'RBAC'],
    features: [
      'Built modules for asset registration, QR tracking, transfers, maintenance, repairs, and consumables',
      'Defined multi-tenant roles, audit trails, reporting flows, and permission boundaries',
      'Shaped the ERD, backend-first modules, API workflows, and the staging deployment',
    ],
    github: null,
    demo: 'http://13.140.136.228:8080/',
  },
  {
    id: 11,
    title: 'CopyDock',
    cover: {
      kind: 'terminal',
      lines: [
        '$ copydock inspect ./myapp',
        '$ copydock package ./myapp --platform linux/amd64',
        '# on the server, no internet needed',
        '$ ./install.sh',
      ],
    },
    summary: 'Python CLI that packages a Docker Compose app into one sealed bundle and installs it on a Linux server with no internet access.',
    problem: 'Deploying to air-gapped or offline servers meant manually exporting images, copying configs, and hoping nothing was missing on the other side.',
    stack: ['Python', 'Docker', 'Docker Compose', 'Bash', 'pytest'],
    features: [
      'Inspects a Compose project and flags anything that cannot be packaged safely, such as external volumes or secrets',
      'Builds a checksummed bundle per CPU type with every image included and pulls disabled',
      'Generates an install script that checks Docker, disk, CPU and ports, collects settings, and never deletes volumes',
    ],
    github: 'https://github.com/Dominic62q/copydock',
    demo: null,
  },
  {
    id: 5,
    contributor: true,
    title: 'Navigatr',
    image: '/projects/navigatr.jpg',
    imageAlt: 'Navigatr landing page with a live map of Accra',
    summary: 'Open-source mapping SDK by capeku for routing, geocoding, ETA and live tracking on open map data, without paid map APIs.',
    role: 'Open-source contributor. My part: travel modes (walking, driving, biking)',
    problem: 'Developers needed a lower-cost location platform for routing and live-tracking use cases without vendor lock-in or API billing pressure.',
    stack: ['TypeScript', 'MapLibre', 'Valhalla', 'Nominatim', 'Photon'],
    features: [
      'Added travel-mode support (walking, driving, biking) across the SDK and the demo app',
      'Documented the travel modes in the project\'s top-level docs',
    ],
    github: 'https://github.com/capeku/navigatr',
    demo: 'https://navigatr-chi.vercel.app/',
  },
]