import type {
  CapabilityItem,
  CommunityItem,
  EducationItem,
  FaqItem,
  LabItem,
  ProcessStep,
  Project,
  RecognitionItem,
  SiteConfig,
  TestimonialItem,
} from '../types/portfolio';

/**
 * Authentic portfolio data for Sriram Kumar (Shree).
 * Update personal links, availability, projects, or shots here — every section reads from this single source.
 */
export const SITE_CONFIG: SiteConfig = {
  name: 'Sriram Kumar',
  nickname: 'Shree',
  displayName: 'Sriram Kumar (Shree)',
  wordmark: 'shree.',
  role: 'B.Tech AI & DS · Systems, AI & Visual Builder',
  tagline: 'Software, from systems to screen.',
  location: 'Salem, Tamil Nadu',
  coordinates: '11.66° N · 78.15° E',
  availability: 'Open to remote, part-time internships',
  email: 'shree.prof.oz@gmail.com',
  resumeUrl: '/assets/Sriram_Kumar_Resume.pdf',
  drivePhotosUrl:
    'https://drive.google.com/drive/folders/1yYzlCDctVVEM1MGWtIilyjEvL0kNcN3H?usp=sharing',
  portrait: '/assets/portrait-shree.jpg',
  socials: [
    { label: 'GitHub', href: 'https://github.com/sriram-codezz' },
    { label: 'LinkedIn', href: 'https://www.linkedin.com/in/sriram-kumar-1178a7454' },
    { label: 'Velora', href: 'https://velora-ide.vercel.app/' },
    {
      label: 'Photography Drive',
      href: 'https://drive.google.com/drive/folders/1yYzlCDctVVEM1MGWtIilyjEvL0kNcN3H?usp=sharing',
    },
    { label: 'Résumé', href: '/assets/Sriram_Kumar_Resume.pdf' },
  ],
};

export const PROJECTS: Project[] = [
  {
    id: 'velora',
    slug: 'velora',
    index: '01',
    title: 'VELORA',
    subtitle: 'Cloud IDE & Compiler for 28 Languages',
    category: 'AI · Cloud IDE',
    year: '2026',
    role: 'Creator & Full-Stack Builder',
    client: 'Open Source · Web Flagship',
    summary:
      'A browser-native cloud IDE and compiler running 28 languages inside a warm @vercel/sandbox Linux PTY terminal with live stdin streaming, Monaco Editor IntelliSense, and Gemini 2.5 Flash AI copilot workflows.',
    challenge:
      'Most online compilers either feel sluggish on cold starts, break on interactive stdin prompts like C scanf() or Python input(), or lock smart code diagnostics behind paid API keys.',
    approach:
      'I built Velora around a warm @vercel/sandbox execution backend with a real Linux PTY terminal streamed over SSE, paired with Monaco Editor ghost-text completions, a Gemini 2.5 Flash Copilot (Spot / Explain / Fix / Assist), a zero-key offline diagnostic engine, live HTML/CSS/JS preview, 10 themes, 5 animated cursors, and tactile Touch EFX.',
    heroImage: '/assets/proj-velora.png',
    galleryImages: [
      '/assets/proj-velora.png',
      '/assets/proj-ollama.png',
      '/assets/proj-vela.png',
      '/assets/proj-velflow.png',
    ],
    accentColor: '#7DD3FC',
    metrics: [
      { value: '28', label: 'Compiled & Script Languages' },
      { value: 'PTY + SSE', label: 'Interactive Live Terminal' },
      { value: '10', label: 'Curated Editor Themes' },
      { value: '0-Key', label: 'Offline Diagnostic Fallback' },
    ],
    deliverables: [
      'Warm @vercel/sandbox Execution Engine',
      'Monaco Editor + Ghost-Text IntelliSense',
      'Gemini 2.5 Flash Spot / Explain / Fix / Assist',
      '10 Themes, 5 Animated Cursors & Touch EFX',
    ],
    tools: [
      'React',
      'TypeScript',
      'Vite',
      'Express',
      'Monaco Editor',
      'Vercel Sandbox',
      'Gemini 2.5 Flash',
    ],
    motionHighlight:
      'Paired zero-latency SSE terminal streaming with 5 custom animated editor cursors, Touch EFX ripple feedback, and instant live HTML/CSS/JS split previews so coding in the browser feels native and tactile.',
    liveUrl: 'https://velora-ide.vercel.app/',
    sourceUrl: 'https://github.com/sriram-codezz/velora',
  },
  {
    id: 'vela',
    slug: 'vela',
    index: '02',
    title: 'VELA',
    subtitle: 'Offline English + Tanglish Voice AI',
    category: 'Local AI · Voice',
    year: '2026',
    role: 'Systems & Local AI Engineer',
    client: 'Open Source · Desktop App',
    summary:
      'A privacy-first offline voice assistant running dual speech recognition (English + Tanglish) entirely on ONNX Runtime with zero PyTorch overhead, a monochrome plasma orb interface, and owner voiceprint verification.',
    challenge:
      'Desktop voice assistants usually upload every microphone sample to cloud APIs or pull multi-gigabyte PyTorch runtimes that drain laptop RAM and struggle with natural English + Tamil code-switching.',
    approach:
      'I engineered Vela around pure ONNX Runtime combining Whisper-base.en and IndicConformer Tamil for bilingual STT, Piper for crisp local English TTS, and a WeSpeaker ONNX owner voiceprint safety gate—wrapped in a calm PySide6 monochrome plasma orb UI shipping as Windows .exe and Linux .deb installers.',
    heroImage: '/assets/proj-vela.png',
    galleryImages: [
      '/assets/proj-vela.png',
      '/assets/proj-ollama.png',
      '/assets/proj-velora.png',
      '/assets/proj-velflow.png',
    ],
    accentColor: '#E5E7EB',
    metrics: [
      { value: '<=150 MB', label: 'Idle Memory Footprint' },
      { value: '<=3%', label: 'Idle CPU Overhead' },
      { value: '0 Cloud', label: 'Audio Uploads (100% Local)' },
      { value: 'EN + TA', label: 'Dual-STT Tanglish Support' },
    ],
    deliverables: [
      'Whisper-base.en + IndicConformer ONNX Pipeline',
      'WeSpeaker Owner Voiceprint Safety Gate',
      'PySide6 Monochrome Plasma Orb Interface',
      'Windows .exe & Linux .deb Installers',
    ],
    tools: [
      'Python',
      'ONNX Runtime',
      'Whisper',
      'IndicConformer',
      'Piper TTS',
      'WeSpeaker',
      'PySide6',
    ],
    motionHighlight:
      'Built a custom monochrome plasma orb visualizer in PySide6 that reacts fluidly to microphone amplitude, wake-word locks, and local Piper TTS synthesis states while staying under 3% idle CPU.',
    liveUrl: 'https://github.com/sriram-codezz/vela/releases/latest',
    sourceUrl: 'https://github.com/sriram-codezz/vela',
  },
  {
    id: 'velflow',
    slug: 'velflow',
    index: '03',
    title: 'VELFLOW',
    subtitle: '120 fps Vulkan Motion & HDR Plugin',
    category: 'Systems · C & Vulkan',
    year: '2026',
    role: 'Systems & Graphics Programmer',
    client: 'Open Source · VLC 3.0.x Plugin',
    summary:
      'A native C and Vulkan video filter plugin for VLC 3.0.x delivering real-time GPU optical-flow motion interpolation up to 120 fps, dedicated anime cadence handling, and HDR10/HLG-to-SDR tone-mapping.',
    challenge:
      'High-refresh-rate laptop and desktop displays reveal judder on 24 fps cinema and anime, yet cross-platform real-time optical flow and accurate HDR10/HLG tone-mapping inside VLC typically require proprietary Windows-only stacks.',
    approach:
      'I wrote a native C + Vulkan compute filter plugin for VLC 3.0.x running locally on GPU across Windows, macOS (MoltenVK), and Linux—matching display refresh up to 120 fps with an anime-aware interpolation mode and live HDR10/HLG -> SDR tone-mapping controls.',
    heroImage: '/assets/proj-velflow.png',
    galleryImages: [
      '/assets/proj-velflow.png',
      '/assets/proj-velora.png',
      '/assets/proj-ollama.png',
      '/assets/proj-vela.png',
    ],
    accentColor: '#38BDF8',
    metrics: [
      { value: '120 FPS', label: 'Display-Matched Interpolation' },
      { value: '3 OS', label: 'Windows · macOS · Linux' },
      { value: 'Vulkan', label: 'Native GPU Compute Pipeline' },
      { value: 'HDR->SDR', label: 'HDR10 & HLG Tone-Mapping' },
    ],
    deliverables: [
      'Native C + Vulkan VLC 3.0.x Video Filter',
      'GPU Optical-Flow Motion Interpolation',
      'Anime Cadence Mode & Artifact Guard',
      'HDR10 / HLG to SDR Tone-Mapping',
    ],
    tools: ['C', 'Vulkan', 'GLSL Compute', 'MoltenVK', 'VLC 3.0 SDK', 'Linux / Windows'],
    motionHighlight:
      'Uses Vulkan optical-flow motion vectors to synthesize intermediate frames smoothly up to 120 Hz while preserving crisp linework in anime mode and balanced highlight roll-off during HDR10 -> SDR tone-mapping.',
    sourceUrl: 'https://github.com/sriram-codezz/VelFlow',
  },
  {
    id: 'local-ollama',
    slug: 'local-ollama',
    index: '04',
    title: 'LOCAL AI · OLLAMA',
    subtitle: 'Private On-Device LLM Workflows',
    category: 'Local AI · Systems',
    year: '2026',
    role: 'Local AI & Systems Tinkerer',
    client: 'Personal Systems Lab',
    summary:
      'Quantized open-weight LLM workflows running 100% locally with Ollama—pairing llama3.2:3b (2.0 GB) and llama3.2:1b (1.3 GB) across an RTX 4050 laptop and a CPU-only machine for fast daily tasks and offline automations.',
    challenge:
      'Relying solely on hosted LLM endpoints adds network latency, usage limits, and privacy trade-offs when drafting notes, testing prompts, or wiring lightweight developer utilities offline.',
    approach:
      'I benchmarked and configured quantized Llama 3.2 weights under Ollama across both GPU (RTX 4050) and CPU-only Linux/Windows environments, tuning context budgets and prompt templates for responsive local summarization, code helpers, and automation scripts with zero cloud calls.',
    heroImage: '/assets/proj-ollama.png',
    galleryImages: [
      '/assets/proj-ollama.png',
      '/assets/proj-vela.png',
      '/assets/proj-velora.png',
      '/assets/proj-velflow.png',
    ],
    accentColor: '#A3E635',
    metrics: [
      { value: '2.0 GB', label: 'llama3.2:3b Quantized Footprint' },
      { value: '1.3 GB', label: 'llama3.2:1b CPU-Friendly Build' },
      { value: '100%', label: 'Private On-Device Inference' },
      { value: 'GPU + CPU', label: 'RTX 4050 & CPU-Only Tuned' },
    ],
    deliverables: [
      'Quantized llama3.2:3b & 1b Local Profiles',
      'RTX 4050 + CPU-Only Benchmark Setups',
      'Offline Daily-Task Prompt Workflows',
      'Zero-Cloud Local API Automations',
    ],
    tools: ['Ollama', 'Llama 3.2', 'Linux', 'Windows', 'Shell / CLI', 'Local APIs'],
    motionHighlight:
      'Streamlines local token generation into instant terminal and editor loops—balancing quantized memory footprints so everyday inference stays snappy even on CPU-only hardware.',
  },
  {
    id: 'photography-design',
    slug: 'photography-design',
    index: '05',
    title: 'PHOTOGRAPHY & DESIGN',
    subtitle: 'Visual Work · 11 Original Shots',
    category: 'Visual Work · Creative',
    year: '2026',
    role: 'Photographer & Visual Designer',
    client: 'Original Visual Archive',
    summary:
      'A curated collection of 11 original photographs and visual edits—spanning portraits, golden-hour dusk streets, macro botanicals, South Indian temple architecture, long-exposure starry skies, and luminous composite edits.',
    challenge:
      'Translating quiet everyday light around Salem—from backlit jasmine petals to warm lantern dusk—into cohesive visual frames with clean color balance and editorial mood.',
    approach:
      'Shot on natural light and long exposures, then graded and composited across Lightroom, Photoshop, Canva, and CapCut to preserve texture, shadow depth, and atmospheric warmth.',
    heroImage: '/assets/photos/shot-07.webp',
    galleryImages: [
      '/assets/photos/shot-07.webp',
      '/assets/photos/shot-06.webp',
      '/assets/photos/shot-05.webp',
      '/assets/photos/shot-11.webp',
      '/assets/photos/shot-03.webp',
      '/assets/photos/shot-01.webp',
    ],
    accentColor: '#F5B971',
    metrics: [
      { value: '11', label: 'Curated Original Frames' },
      { value: '8', label: 'Visual Themes & Studies' },
      { value: '4', label: 'Creative Tools Used' },
      { value: '3D Globe', label: 'Interactive Archive View' },
    ],
    deliverables: [
      'Portraits & Natural Light Frames',
      'Golden-Hour & Long-Exposure Night Shots',
      'Macro Botanical & Architecture Series',
      'Photoshop Double-Exposure & Composites',
    ],
    tools: ['Photoshop', 'Lightroom', 'Canva', 'CapCut'],
    motionHighlight:
      'Every photograph in this series also orbits inside the interactive 3D Photography World below—paired with full-frame lightbox inspection and direct access to the complete Google Drive archive.',
    liveUrl:
      'https://drive.google.com/drive/folders/1yYzlCDctVVEM1MGWtIilyjEvL0kNcN3H?usp=sharing',
  },
];

export const LAB_ITEMS: LabItem[] = [
  {
    id: 'shot-01',
    index: '01',
    title: 'Morning Jasmine',
    subtitle: 'Morning Jasmine — Light & Sky',
    tag: 'Flora',
    year: '2026',
    image: '/assets/photos/shot-01.webp',
    description: 'White jasmine flower framed against morning blue sky.',
    tools: ['Lightroom', 'Natural Light'],
  },
  {
    id: 'shot-02',
    index: '02',
    title: 'Sunlit Vine',
    subtitle: 'Sunlit Vine — Backlit Foliage',
    tag: 'Nature',
    year: '2026',
    image: '/assets/photos/shot-02.webp',
    description: 'White flower and green vines backlit by sunlight.',
    tools: ['Lightroom', 'Backlit Study'],
  },
  {
    id: 'shot-03',
    index: '03',
    title: 'Starry Night',
    subtitle: 'Night Sky — Long Exposure',
    tag: 'Night',
    year: '2026',
    image: '/assets/photos/shot-03.webp',
    description: 'Deep teal starry night sky captured on long exposure.',
    tools: ['Long Exposure', 'Lightroom'],
  },
  {
    id: 'shot-04',
    index: '04',
    title: 'Dew Bloom',
    subtitle: 'Dew Bloom — Shallow Depth',
    tag: 'Macro',
    year: '2026',
    image: '/assets/photos/shot-04.webp',
    description: 'Delicate white blossom in soft morning light.',
    tools: ['Macro', 'Lightroom'],
  },
  {
    id: 'shot-05',
    index: '05',
    title: 'Temple Pavilion',
    subtitle: 'Temple Pavilion — Architecture',
    tag: 'Architecture',
    year: '2026',
    image: '/assets/photos/shot-05.webp',
    description: 'Traditional South Indian temple pavilion against clear sky.',
    tools: ['Architecture', 'Lightroom'],
  },
  {
    id: 'shot-06',
    index: '06',
    title: 'Golden Hour Street',
    subtitle: 'Golden Hour Street — Dusk',
    tag: 'Street',
    year: '2026',
    image: '/assets/photos/shot-06.webp',
    description: 'Street silhouetted under a golden-hour sunset sky.',
    tools: ['Dusk Grade', 'Lightroom'],
  },
  {
    id: 'shot-07',
    index: '07',
    title: 'Sunset Lantern',
    subtitle: 'Sunset Lantern — Warm Glow',
    tag: 'Featured',
    year: '2026',
    image: '/assets/photos/shot-07.webp',
    description: 'Glowing lantern lamppost against pastel sunset clouds.',
    tools: ['Featured Frame', 'Lightroom'],
  },
  {
    id: 'shot-08',
    index: '08',
    title: 'Stone Steps',
    subtitle: 'Stone Steps Portrait — Natural Light',
    tag: 'Portrait',
    year: '2026',
    image: '/assets/photos/shot-08.webp',
    description: 'Ginger and white cat looking upward on stone steps.',
    tools: ['Portrait', 'Lightroom'],
  },
  {
    id: 'shot-09',
    index: '09',
    title: 'Evening Blossom',
    subtitle: 'Evening Blossom — Botanical',
    tag: 'Macro',
    year: '2026',
    image: '/assets/photos/shot-09.webp',
    description: 'Pale blossom nestled in dark evening foliage.',
    tools: ['Macro', 'Lightroom'],
  },
  {
    id: 'shot-10',
    index: '10',
    title: 'Scarlet Ixora',
    subtitle: 'Scarlet Ixora — Garden Frame',
    tag: 'Botanical',
    year: '2026',
    image: '/assets/photos/shot-10.webp',
    description: 'Red Ixora cluster framed by deep garden leaves.',
    tools: ['Botanical', 'Lightroom'],
  },
  {
    id: 'shot-11',
    index: '11',
    title: 'Light in Hand',
    subtitle: 'Light in Hand — Composite Edit',
    tag: 'Composite',
    year: '2026',
    image: '/assets/photos/shot-11.webp',
    description: 'Composite edit of a hand holding a glowing orb over dark water.',
    tools: ['Photoshop', 'Composite'],
  },
];

export const CAPABILITIES: CapabilityItem[] = [
  {
    id: 'code',
    title: 'Code',
    description:
      'Strong programming fundamentals starting from C, clean semantic web layouts, and disciplined version control.',
    tags: ['C', 'HTML & CSS', 'Git & GitHub'],
    metric: '01 / CODE',
  },
  {
    id: 'ai',
    title: 'AI',
    description:
      'Running quantized local models on device, wiring Gemini API developer workflows, and shipping practical AI-assisted tools.',
    tags: ['Ollama Local LLMs', 'Gemini API', 'AI-Assisted Dev'],
    metric: '02 / AI',
  },
  {
    id: 'systems',
    title: 'Systems',
    description:
      'Comfortable deep inside operating systems—multi-boot Linux setups, Windows workflows, compatibility layers, and native runtime tuning.',
    tags: ['Linux (Ubuntu / Mint / Fedora KDE)', 'Windows', 'Multi-Boot', 'WineHQ & Waydroid'],
    metric: '03 / SYSTEMS',
  },
  {
    id: 'creative',
    title: 'Creative',
    description:
      'Photography, color grading, double-exposure composites, editorial layouts, and short-form motion cuts.',
    tags: ['Photoshop', 'Lightroom', 'Canva', 'CapCut'],
    metric: '04 / CREATIVE',
  },
  {
    id: 'learning',
    title: 'Learning',
    description:
      'Expanding from C fundamentals and static pages into full-stack React and TypeScript web tooling.',
    tags: ['React', 'TypeScript', 'Full-Stack Web Tooling'],
    metric: '05 / LEARNING',
  },
];

export const EDUCATION_ITEMS: EducationItem[] = [
  {
    period: '2026 — 2030',
    degree: 'B.Tech in Artificial Intelligence & Data Science',
    institution: 'V.S.B. Engineering College, Karur',
    detail: 'First Year · Focusing on programming fundamentals, local AI systems, and practical developer tools.',
  },
  {
    period: '2026',
    degree: 'Class XII — Higher Secondary',
    institution: 'GHSS Veeranam',
    detail: 'Tamil Nadu State Board · Built early C, web, and Linux foundations alongside visual photography.',
  },
];

export const RECOGNITION: RecognitionItem = {
  badge: 'Competitive Milestone',
  title: '#1 on the Code Galatta overall leaderboard',
  subtitle: 'As of Dec 2026',
  date: 'Dec 2026',
  description: "Ranked first across Code Galatta's programming and DSA problems.",
  href: 'https://www.codegalatta.com/leaderboard',
};

export const COMMUNITY: CommunityItem = {
  role: 'Volunteer',
  org: 'Salem Youth Team Social Welfare Trust',
  year: '2026',
  description: 'Contributing time and creative support to local community initiatives.',
};

export const PROCESS_STEPS: ProcessStep[] = [
  {
    number: '01',
    title: 'Systems First',
    description: 'Start from what actually runs underneath—compilers, Linux PTYs, ONNX runtimes, or Vulkan compute queues.',
    detail: 'C · Linux · ONNX Runtime · Vulkan',
  },
  {
    number: '02',
    title: 'Local & Fast',
    description: 'Eliminate unnecessary cloud latency and bloat so tools stay responsive, private, and usable on everyday hardware.',
    detail: 'Ollama · Zero-Cloud STT · Low RAM Footprint',
  },
  {
    number: '03',
    title: 'Interface Craft',
    description: 'Translate complex engineering pipelines into clean, tactile screens with deliberate motion and visual clarity.',
    detail: 'Monaco Editor · PySide6 Plasma Orb · React & TypeScript',
  },
  {
    number: '04',
    title: 'Ship Openly',
    description: 'Package real installers, live web demos, and clean repositories anyone can inspect, test, and run.',
    detail: 'Vercel Sandbox · Windows .exe · Linux .deb · GitHub',
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'faq-1',
    question: 'Are you available for remote or part-time internships right now?',
    answer:
      'Yes — I am a first-year B.Tech AI & DS student at V.S.B. Engineering College, Karur, open to remote, part-time internships starting now. Reach me directly at shree.prof.oz@gmail.com or through the contact drawer below.',
  },
  {
    id: 'faq-2',
    question: 'How does Velora Cloud IDE run 28 languages with interactive input?',
    answer:
      'Velora executes code inside a warm @vercel/sandbox container backed by a real Linux PTY terminal streamed over SSE, so interactive stdin like C scanf() or Python input() works cleanly alongside Monaco Editor IntelliSense, Gemini 2.5 Flash Copilot (Spot/Explain/Fix/Assist), and a zero-key offline diagnostic engine.',
  },
  {
    id: 'faq-3',
    question: 'What makes Vela different from cloud voice assistants?',
    answer:
      'Vela runs 100% locally on pure ONNX Runtime with zero PyTorch dependency—combining Whisper-base.en and IndicConformer Tamil for English + Tanglish speech recognition, Piper for local TTS, and a WeSpeaker ONNX owner voiceprint safety gate, all under 150 MB RAM and 3% idle CPU.',
  },
  {
    id: 'faq-4',
    question: 'How does VelFlow achieve 120 fps motion interpolation inside VLC?',
    answer:
      'VelFlow is a native C + Vulkan video filter plugin for VLC 3.0.x that runs GPU optical-flow interpolation locally across Windows, macOS (MoltenVK), and Linux—matching display refresh up to 120 fps with a dedicated anime mode plus HDR10 & HLG to SDR tone-mapping.',
  },
  {
    id: 'faq-5',
    question: 'Where can I view more of your photography and visual design work?',
    answer:
      'All 11 curated shots orbit inside the interactive 3D Photography World right here on this page, and the full high-resolution collection is available on Google Drive via the Photography Drive links.',
  },
];

export const MARQUEE_ITEMS: string[] = [
  'VELORA CLOUD IDE',
  'VELA VOICE AI',
  'VELFLOW 120FPS VULKAN',
  'LOCAL OLLAMA LLMS',
  'LINUX MULTI-BOOT',
  'PHOTOGRAPHY & DESIGN',
  '#1 CODE GALATTA',
  'SYSTEMS TO SCREEN',
];

export const TESTIMONIAL: TestimonialItem = {
  quote:
    "Ranked #1 across Code Galatta's programming and DSA problems — while shipping Velora, Vela, and VelFlow from systems to screen.",
  author: 'Code Galatta Leaderboard',
  role: 'Overall #1 Rank',
  company: 'As of Dec 2026',
};
