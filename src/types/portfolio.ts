export type CursorMode = 'default' | 'pointer' | 'view' | 'drag' | 'explore' | 'play';

export interface CursorState {
  mode: CursorMode;
  label?: string;
}

export interface ProjectMetric {
  value: string;
  label: string;
}

export interface Project {
  id: string;
  slug: string;
  index: string;
  title: string;
  subtitle: string;
  category: string;
  year: string;
  role: string;
  client: string;
  summary: string;
  challenge: string;
  approach: string;
  heroImage: string;
  galleryImages: string[];
  accentColor: string;
  metrics: ProjectMetric[];
  deliverables: string[];
  tools: string[];
  motionHighlight: string;
  liveUrl?: string;
  sourceUrl?: string;
}

export interface LabItem {
  id: string;
  index: string;
  title: string;
  subtitle: string;
  tag: string;
  year: string;
  image: string;
  description: string;
  tools: string[];
}

export interface CapabilityItem {
  id: string;
  title: string;
  description: string;
  tags: string[];
  metric: string;
}

export interface EducationItem {
  period: string;
  degree: string;
  institution: string;
  detail: string;
}

export interface RecognitionItem {
  badge: string;
  title: string;
  subtitle: string;
  date: string;
  description: string;
  href: string;
}

export interface CommunityItem {
  role: string;
  org: string;
  year: string;
  description: string;
}

export interface ProcessStep {
  number: string;
  title: string;
  description: string;
  detail: string;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
}

export interface SocialLink {
  label: string;
  href: string;
}

export interface SiteConfig {
  name: string;
  nickname: string;
  displayName: string;
  wordmark: string;
  role: string;
  tagline: string;
  location: string;
  coordinates: string;
  availability: string;
  email: string;
  resumeUrl: string;
  drivePhotosUrl: string;
  portrait: string;
  socials: SocialLink[];
}

export interface TestimonialItem {
  quote: string;
  author: string;
  role: string;
  company: string;
}
