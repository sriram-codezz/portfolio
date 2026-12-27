import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  ArrowUpRight,
  Check,
  Clock,
  Copy,
  FileText,
  Mail,
  Send,
  Sparkles,
  X,
} from 'lucide-react';
import { SITE_CONFIG } from '../../data/portfolio';
import type { CursorMode } from '../../types/portfolio';

interface ContactFooterProps {
  setCursor: (mode: CursorMode, label?: string) => void;
}

const DISCIPLINES = [
  'Internship / Role',
  'Web / Product Build',
  'Local AI / Tooling',
  'Photography / Design',
];

const ENGAGEMENT_MODES = [
  'Remote Part-Time',
  'Internship',
  'Project Collab',
  'Open-Source',
];
const TIMELINES = ['Starting Now', 'This Month', 'Next Semester', 'Flexible'];

const QUICK_LINKS = [
  { label: 'Top', href: '#top' },
  { label: 'Origin', href: '#manifesto' },
  { label: 'Photos', href: '#photos' },
  { label: 'Builds', href: '#work' },
  { label: 'Skills', href: '#craft' },
  { label: 'About', href: '#about' },
  { label: 'FAQ', href: '#faq' },
];

export function ContactFooter({ setCursor }: ContactFooterProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const [istTime, setIstTime] = useState('');

  // Project / Internship Inquiry Form State
  const [selectedDisciplines, setSelectedDisciplines] = useState<string[]>([
    'Internship / Role',
  ]);
  const [engagement, setEngagement] = useState<string>(ENGAGEMENT_MODES[0]);
  const [timeline, setTimeline] = useState<string>(TIMELINES[0]);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [brief, setBrief] = useState('');
  const [submitted, setSubmitted] = useState(false);
  const [formError, setFormError] = useState('');

  // Live Salem, Tamil Nadu IST Clock
  useEffect(() => {
    const formatter = new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    });

    const updateClock = () => setIstTime(formatter.format(new Date()));
    updateClock();
    const interval = window.setInterval(updateClock, 1000);
    return () => window.clearInterval(interval);
  }, []);

  // Close drawer on Escape & lock scroll cleanly
  useEffect(() => {
    if (!drawerOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);

    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [drawerOpen]);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(SITE_CONFIG.email);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = SITE_CONFIG.email;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2400);
  };

  const toggleDiscipline = (item: string) => {
    setSelectedDisciplines((prev) =>
      prev.includes(item)
        ? prev.length > 1
          ? prev.filter((d) => d !== item)
          : prev
        : [...prev, item]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !email.trim() || !brief.trim()) {
      setFormError('Please fill in your name, email, and message.');
      return;
    }
    setFormError('');
    setSubmitted(true);
  };

  const resetForm = () => {
    setSubmitted(false);
    setName('');
    setEmail('');
    setBrief('');
    setFormError('');
  };

  return (
    <footer
      id="contact"
      className="relative w-full bg-[#ECECE8] px-4 pb-6 pt-24 text-[#111113] sm:px-6 sm:pb-8 sm:pt-32 lg:px-10"
    >
      {/* Floating Copy Toast */}
      <AnimatePresence>
        {copied && (
          <motion.div
            initial={{ opacity: 0, y: 16, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
            className="fixed bottom-6 right-6 z-50 flex items-center gap-2.5 rounded-full border border-white/15 bg-[#111113] px-4 py-2.5 text-xs font-medium text-[#F4F3EF] shadow-[0_14px_36px_rgba(0,0,0,0.28)]"
          >
            <Check className="h-3.5 w-3.5 text-emerald-400" />
            <span>Copied {SITE_CONFIG.email}</span>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Monumental Closing CTA */}
      <div className="mx-auto max-w-[1380px] px-2 pb-20 text-center sm:px-6 sm:pb-24">
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.18 }}
          transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
          className="flex flex-col items-center will-change-transform"
        >
          <div className="mb-8 inline-flex items-center gap-2.5 rounded-full border border-[#111113]/15 bg-white/70 px-4 py-1.5 backdrop-blur-md">
            <span className="relative flex h-2 w-2">
              <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-500 opacity-70" />
              <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600" />
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[#111113]/75 sm:text-[11px]">
              {SITE_CONFIG.availability}
            </span>
          </div>

          <h2 className="max-w-4xl font-sans text-[clamp(2.8rem,7.2vw,6.4rem)] font-semibold leading-[0.95] tracking-[-0.04em] text-[#111113]">
            Let&apos;s build something
            <span className="mt-1 block font-serif font-light italic tracking-[-0.02em] text-[#111113]/85">
              together.
            </span>
          </h2>

          <p className="mt-6 max-w-xl text-sm leading-relaxed text-[#111113]/70 sm:text-base">
            Open to remote, part-time internships, starting now. Always happy to
            talk software, local AI, systems, or photography.
          </p>

          {/* Primary Brief CTA + Direct Mailto + Copy Email */}
          <div className="mt-10 flex flex-wrap items-center justify-center gap-3">
            <motion.button
              type="button"
              whileHover={{ scale: 1.03, y: -2 }}
              whileTap={{ scale: 0.96 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              onClick={() => {
                setSubmitted(false);
                setDrawerOpen(true);
              }}
              onMouseEnter={() => setCursor('pointer', 'BRIEF')}
              onMouseLeave={() => setCursor('default')}
              className="group inline-flex items-center gap-3 rounded-full bg-[#111113] px-7 py-4 text-sm font-medium text-[#F4F3EF] shadow-[0_18px_40px_rgba(17,17,19,0.2)] transition-colors hover:bg-[#222228] active:scale-[0.97] sm:text-[15px]"
            >
              <span>Send a Brief</span>
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-white/15 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5">
                <ArrowUpRight className="h-3.5 w-3.5" />
              </span>
            </motion.button>

            <motion.a
              href={`mailto:${SITE_CONFIG.email}`}
              whileHover={{ scale: 1.02, y: -1 }}
              whileTap={{ scale: 0.96 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              onMouseEnter={() => setCursor('pointer', 'MAIL')}
              onMouseLeave={() => setCursor('default')}
              className="inline-flex items-center gap-2.5 rounded-full border border-[#111113]/15 bg-white/75 px-5 py-4 font-mono text-xs text-[#111113] backdrop-blur-md transition-colors hover:border-[#111113]/35 hover:bg-white active:scale-[0.97] sm:text-[13px]"
            >
              <Mail className="h-3.5 w-3.5 text-[#111113]/65" />
              <span>{SITE_CONFIG.email}</span>
            </motion.a>

            <motion.button
              type="button"
              whileHover={{ scale: 1.02, y: -1 }}
              whileTap={{ scale: 0.96 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              onClick={handleCopyEmail}
              onMouseEnter={() => setCursor('pointer', 'COPY')}
              onMouseLeave={() => setCursor('default')}
              aria-label={`Copy ${SITE_CONFIG.email}`}
              className="inline-flex items-center gap-2 rounded-full border border-[#111113]/15 bg-white/60 px-4 py-4 font-mono text-xs text-[#111113]/80 backdrop-blur-md transition-colors hover:border-[#111113]/35 hover:bg-white hover:text-[#111113] active:scale-[0.97]"
            >
              {copied ? (
                <Check className="h-4 w-4 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>{copied ? 'Copied' : 'Copy'}</span>
            </motion.button>
          </div>
        </motion.div>
      </div>

      {/* Sculpted Rounded Obsidian Footer */}
      <motion.div
        initial={{ opacity: 0, y: 26 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.18 }}
        transition={{ duration: 0.72, ease: [0.22, 1, 0.36, 1] }}
        className="mx-auto max-w-[1400px] overflow-hidden rounded-[32px] border border-white/10 bg-[#0B0B0E] px-6 py-12 text-[#F4F3EF] shadow-[0_30px_80px_rgba(0,0,0,0.22)] will-change-transform sm:px-10 sm:py-16 lg:px-14"
      >
        <div className="grid grid-cols-1 gap-12 border-b border-white/10 pb-12 lg:grid-cols-12">
          {/* Giant Wordmark + Role */}
          <div className="lg:col-span-5">
            <a
              href="#top"
              onMouseEnter={() => setCursor('pointer', 'TOP')}
              onMouseLeave={() => setCursor('default')}
              className="inline-block font-sans text-6xl font-semibold tracking-[-0.06em] text-white transition-all duration-500 hover:tracking-[-0.03em] sm:text-7xl lg:text-8xl"
            >
              {SITE_CONFIG.wordmark}
            </a>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-white/55">
              {SITE_CONFIG.displayName} — {SITE_CONFIG.role}. Based in{' '}
              {SITE_CONFIG.location}.
            </p>
            <a
              href={SITE_CONFIG.resumeUrl}
              target="_blank"
              rel="noopener noreferrer"
              onMouseEnter={() => setCursor('pointer', 'PDF')}
              onMouseLeave={() => setCursor('default')}
              className="group mt-5 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-xs font-medium text-white/85 transition-colors hover:border-white/35 hover:bg-white/10 hover:text-white"
            >
              <FileText className="h-3.5 w-3.5 text-white/70" />
              <span>Résumé PDF</span>
              <ArrowUpRight className="h-3.5 w-3.5 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
            </a>
          </div>

          {/* Quick Anchor Navigation */}
          <div className="lg:col-span-3">
            <p className="mb-4 font-mono text-[10px] uppercase tracking-[0.22em] text-white/40">
              Navigation
            </p>
            <ul className="grid grid-cols-2 gap-y-2.5 text-sm">
              {QUICK_LINKS.map((link) => (
                <li key={link.label}>
                  <a
                    href={link.href}
                    onMouseEnter={() => setCursor('pointer')}
                    onMouseLeave={() => setCursor('default')}
                    className="text-white/70 transition-colors hover:text-white"
                  >
                    {link.label}
                  </a>
                </li>
              ))}
            </ul>
          </div>

          {/* Social Links + Live Salem, TN IST Clock */}
          <div className="flex flex-col justify-between gap-8 lg:col-span-4">
            <div>
              <p className="mb-4 font-mono text-[10px] uppercase tracking-[0.22em] text-white/40">
                Links &amp; Profiles
              </p>
              <div className="flex flex-wrap gap-2">
                {SITE_CONFIG.socials.map((social) => (
                  <a
                    key={social.label}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    onMouseEnter={() => setCursor('pointer', 'OPEN')}
                    onMouseLeave={() => setCursor('default')}
                    className="group inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-3.5 py-1.5 text-xs text-white/75 transition-colors hover:border-white/30 hover:bg-white/10 hover:text-white"
                  >
                    <span>{social.label}</span>
                    <ArrowUpRight className="h-3 w-3 opacity-60 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100" />
                  </a>
                ))}
              </div>
            </div>

            {/* Live Salem, TN IST Clock */}
            <div className="inline-flex w-fit items-center gap-3 rounded-2xl border border-white/10 bg-white/5 px-4 py-2.5">
              <Clock className="h-3.5 w-3.5 text-white/50" />
              <div className="font-mono text-[11px] tracking-[0.12em]">
                <span className="text-white/45">SALEM, TN · IST</span>
                <span className="mx-2 text-white/25">/</span>
                <span className="text-white/90">{istTime || '--:--:--'}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Copyright Strip */}
        <div className="mt-8 flex flex-col items-start justify-between gap-3 text-xs text-white/45 sm:flex-row sm:items-center">
          <p>© 2026 Sriram Kumar (Shree). All rights reserved.</p>
          <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-white/35">
            SOFTWARE, FROM SYSTEMS TO SCREEN
          </p>
        </div>
      </motion.div>

      {/* Interactive Project / Internship Brief Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
            data-lenis-prevent
            className="fixed inset-0 z-50 flex justify-end bg-black/65 backdrop-blur-md"
            onClick={() => setDrawerOpen(false)}
          >
            <motion.div
              initial={{ x: '100%' }}
              animate={{ x: 0 }}
              exit={{ x: '100%' }}
              transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
              onClick={(e) => e.stopPropagation()}
              data-lenis-prevent
              role="dialog"
              aria-modal="true"
              aria-label="Send an inquiry to Sriram Kumar (Shree)"
              className="relative flex h-full w-full max-w-xl flex-col overflow-y-auto border-l border-white/10 bg-[#0D0D10] p-6 text-[#F4F3EF] shadow-2xl sm:p-10"
            >
              {/* Drawer Header */}
              <div className="flex items-start justify-between border-b border-white/10 pb-6">
                <div>
                  <p className="font-mono text-[10px] uppercase tracking-[0.22em] text-white/45">
                    CONNECT — SRIRAM KUMAR (SHREE)
                  </p>
                  <h3 className="mt-2 font-sans text-2xl font-semibold tracking-[-0.03em] sm:text-3xl">
                    Tell me what we&apos;re{' '}
                    <span className="font-serif font-light italic text-white/80">
                      building.
                    </span>
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setDrawerOpen(false)}
                  onMouseEnter={() => setCursor('pointer', 'CLOSE')}
                  onMouseLeave={() => setCursor('default')}
                  aria-label="Close inquiry drawer"
                  className="flex h-10 w-10 items-center justify-center rounded-full border border-white/15 bg-white/5 text-white/80 transition-colors hover:bg-white hover:text-[#0D0D10]"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              {submitted ? (
                <motion.div
                  initial={{ opacity: 0, scale: 0.96, y: 14 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
                  className="my-auto flex flex-col items-center py-12 text-center"
                >
                  <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full border border-emerald-400/30 bg-emerald-400/15 text-emerald-300">
                    <Sparkles className="h-7 w-7" />
                  </div>
                  <h4 className="font-sans text-3xl font-semibold tracking-[-0.03em]">
                    Brief received, {name.split(' ')[0]}.
                  </h4>
                  <p className="mt-3 max-w-md text-sm leading-relaxed text-white/65">
                    Thanks for reaching out. Sriram personally reads every note
                    and will reply to{' '}
                    <span className="text-white">{email}</span> shortly (or
                    email directly at{' '}
                    <a
                      href={`mailto:${SITE_CONFIG.email}`}
                      className="text-white underline underline-offset-4"
                    >
                      {SITE_CONFIG.email}
                    </a>
                    ).
                  </p>

                  <div className="mt-8 w-full rounded-2xl border border-white/10 bg-white/5 p-5 text-left text-xs text-white/65">
                    <div className="flex flex-wrap gap-1.5">
                      {selectedDisciplines.map((d) => (
                        <span
                          key={d}
                          className="rounded-full border border-white/15 bg-white/10 px-2.5 py-1 font-mono text-[10px] text-white"
                        >
                          {d}
                        </span>
                      ))}
                    </div>
                    <p className="mt-3 font-mono text-[11px] text-white/50">
                      {engagement} · {timeline}
                    </p>
                  </div>

                  <div className="mt-8 flex flex-wrap justify-center gap-3">
                    <button
                      type="button"
                      onClick={() => setDrawerOpen(false)}
                      className="rounded-full bg-white px-6 py-3 text-sm font-medium text-[#0D0D10] transition-colors hover:bg-white/90"
                    >
                      Back to portfolio
                    </button>
                    <button
                      type="button"
                      onClick={resetForm}
                      className="rounded-full border border-white/15 px-5 py-3 text-sm text-white/75 transition-colors hover:border-white/30 hover:text-white"
                    >
                      Send another message
                    </button>
                  </div>
                </motion.div>
              ) : (
                <form
                  onSubmit={handleSubmit}
                  className="mt-6 flex flex-1 flex-col gap-6"
                >
                  {/* Topic / Focus Pills */}
                  <div>
                    <span className="mb-2.5 block font-mono text-[10px] uppercase tracking-[0.2em] text-white/50">
                      01 / Focus Area
                    </span>
                    <div className="flex flex-wrap gap-2">
                      {DISCIPLINES.map((item) => {
                        const active = selectedDisciplines.includes(item);
                        return (
                          <button
                            key={item}
                            type="button"
                            onClick={() => toggleDiscipline(item)}
                            className={`rounded-full border px-4 py-2 text-xs font-medium transition-all ${
                              active
                                ? 'border-white bg-white text-[#0D0D10]'
                                : 'border-white/15 bg-white/5 text-white/75 hover:border-white/30'
                            }`}
                          >
                            {item}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Format & Timeline Chips */}
                  <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
                    <div>
                      <span className="mb-2.5 block font-mono text-[10px] uppercase tracking-[0.2em] text-white/50">
                        02 / Collaboration
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {ENGAGEMENT_MODES.map((mode) => (
                          <button
                            key={mode}
                            type="button"
                            onClick={() => setEngagement(mode)}
                            className={`rounded-xl border px-3 py-1.5 font-mono text-[11px] transition-all ${
                              engagement === mode
                                ? 'border-white/40 bg-white/15 text-white'
                                : 'border-white/10 bg-white/5 text-white/60 hover:border-white/25'
                            }`}
                          >
                            {mode}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <span className="mb-2.5 block font-mono text-[10px] uppercase tracking-[0.2em] text-white/50">
                        03 / Timeline
                      </span>
                      <div className="flex flex-wrap gap-1.5">
                        {TIMELINES.map((t) => (
                          <button
                            key={t}
                            type="button"
                            onClick={() => setTimeline(t)}
                            className={`rounded-xl border px-3 py-1.5 font-mono text-[11px] transition-all ${
                              timeline === t
                                ? 'border-white/40 bg-white/15 text-white'
                                : 'border-white/10 bg-white/5 text-white/60 hover:border-white/25'
                            }`}
                          >
                            {t}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Contact Details */}
                  <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <label
                        htmlFor="brief-name"
                        className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.18em] text-white/50"
                      >
                        Your Name
                      </label>
                      <input
                        id="brief-name"
                        type="text"
                        required
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder="Arjun Rao"
                        className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-white/40"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="brief-email"
                        className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.18em] text-white/50"
                      >
                        Email Address
                      </label>
                      <input
                        id="brief-email"
                        type="email"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder="arjun@team.dev"
                        className="w-full rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-white/40"
                      />
                    </div>
                  </div>

                  {/* Message Textarea */}
                  <div>
                    <label
                      htmlFor="brief-notes"
                      className="mb-1.5 block font-mono text-[10px] uppercase tracking-[0.18em] text-white/50"
                    >
                      Role, Project, or Idea
                    </label>
                    <textarea
                      id="brief-notes"
                      rows={4}
                      required
                      value={brief}
                      onChange={(e) => setBrief(e.target.value)}
                      placeholder="Share details about an internship role, product build, local AI project, or photography collaboration..."
                      className="w-full resize-none rounded-xl border border-white/15 bg-white/5 px-4 py-3 text-sm text-white placeholder-white/30 outline-none transition-colors focus:border-white/40"
                    />
                  </div>

                  {formError && (
                    <p className="text-xs text-rose-400">{formError}</p>
                  )}

                  {/* Submit Button */}
                  <div className="mt-auto pt-2">
                    <button
                      type="submit"
                      className="inline-flex w-full items-center justify-center gap-2.5 rounded-full bg-[#F4F3EF] px-6 py-4 text-sm font-semibold text-[#0D0D10] transition-all duration-200 hover:bg-white active:scale-[0.98]"
                    >
                      <span>Send Message</span>
                      <Send className="h-4 w-4" />
                    </button>
                  </div>
                </form>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </footer>
  );
}
