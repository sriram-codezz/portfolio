import {
  CAPABILITIES,
  COMMUNITY,
  EDUCATION_ITEMS,
  FAQ_ITEMS,
  LAB_ITEMS,
  PROCESS_STEPS,
  PROJECTS,
  RECOGNITION,
  SITE_CONFIG,
} from '../data/portfolio';

interface AccessibleFallbackProps {
  visible: boolean;
}

/**
 * Dual-purpose layer:
 * - Screen-reader semantic structure while WebGL runs (`sr-only`)
 * - Graceful readable fallback if WebGL is unavailable or context is lost
 */
export function AccessibleFallback({ visible }: AccessibleFallbackProps) {
  if (!visible) {
    return (
      <div className="sr-only">
        <h1>{SITE_CONFIG.displayName} — {SITE_CONFIG.tagline}</h1>
        <p>{SITE_CONFIG.role}. {SITE_CONFIG.location} ({SITE_CONFIG.coordinates}). {SITE_CONFIG.availability}.</p>
        <section>
          <h2>Software Builds</h2>
          <ul>
            {PROJECTS.map((p) => (
              <li key={p.id}>
                <h3>{p.title} — {p.subtitle}</h3>
                <p>{p.summary}</p>
                {p.liveUrl && <a href={p.liveUrl}>Live site</a>}
                {p.sourceUrl && <a href={p.sourceUrl}>Source code</a>}
              </li>
            ))}
          </ul>
        </section>
        <section>
          <h2>Photography Archive</h2>
          <ul>
            {LAB_ITEMS.map((item) => (
              <li key={item.id}>{item.title}: {item.description}</li>
            ))}
          </ul>
        </section>
        <section>
          <h2>Contact</h2>
          <a href={`mailto:${SITE_CONFIG.email}`}>{SITE_CONFIG.email}</a>
          {SITE_CONFIG.socials.map((s) => (
            <a key={s.label} href={s.href}>{s.label}</a>
          ))}
        </section>
      </div>
    );
  }

  return (
    <main className="mx-auto min-h-screen max-w-4xl bg-[#ECECE8] px-6 py-16 text-[#111113]">
      <header className="border-b border-black/15 pb-10">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-black/55">
          {SITE_CONFIG.location} · {SITE_CONFIG.coordinates}
        </p>
        <h1 className="mt-3 font-serif text-6xl italic tracking-tight">{SITE_CONFIG.wordmark}</h1>
        <p className="mt-2 text-lg font-medium">{SITE_CONFIG.displayName}</p>
        <p className="mt-1 text-black/65">{SITE_CONFIG.tagline} — {SITE_CONFIG.role}</p>
        <p className="mt-4 rounded-lg border border-black/15 bg-black/5 px-4 py-2 font-mono text-xs text-black/70">
          3D WebGL view is unavailable in this browser; showing the clean accessible edition.
        </p>
      </header>

      <section className="py-10">
        <h2 className="font-serif text-3xl italic">Selected Builds</h2>
        <div className="mt-6 grid gap-6 sm:grid-cols-2">
          {PROJECTS.map((project) => (
            <article key={project.id} className="rounded-xl border border-black/10 bg-white/70 p-5">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-black/50">
                {project.index} · {project.category}
              </p>
              <h3 className="mt-1 font-serif text-2xl">{project.title}</h3>
              <p className="text-sm text-black/70">{project.subtitle}</p>
              <p className="mt-3 text-sm leading-relaxed text-black/75">{project.summary}</p>
              <div className="mt-4 flex flex-wrap gap-3 font-mono text-xs">
                {project.liveUrl && (
                  <a href={project.liveUrl} className="underline">Live ↗</a>
                )}
                {project.sourceUrl && (
                  <a href={project.sourceUrl} className="underline">Source ↗</a>
                )}
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className="border-t border-black/10 py-10">
        <h2 className="font-serif text-3xl italic">Capabilities</h2>
        <div className="mt-5 grid gap-4 sm:grid-cols-3">
          {CAPABILITIES.map((c) => (
            <div key={c.id} className="rounded-lg border border-black/10 bg-white/60 p-4">
              <p className="font-mono text-[10px] tracking-widest text-black/50">{c.metric}</p>
              <h3 className="mt-1 font-semibold">{c.title}</h3>
              <p className="mt-1 text-xs text-black/70">{c.description}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t border-black/10 py-10">
        <h2 className="font-serif text-3xl italic">About & Process</h2>
        <p className="mt-2 font-medium">{RECOGNITION.title} ({RECOGNITION.subtitle})</p>
        <p className="text-sm text-black/70">{COMMUNITY.role} — {COMMUNITY.org}</p>
        <ul className="mt-4 space-y-2 text-sm text-black/80">
          {EDUCATION_ITEMS.map((ed) => (
            <li key={ed.degree}>
              <strong>{ed.degree}</strong> — {ed.institution} ({ed.period})
            </li>
          ))}
        </ul>
        <ol className="mt-6 grid gap-3 sm:grid-cols-2">
          {PROCESS_STEPS.map((s) => (
            <li key={s.number} className="rounded-lg border border-black/10 bg-white/60 p-4">
              <span className="font-mono text-[10px] text-black/50">{s.number}</span>
              <p className="font-medium">{s.title}</p>
              <p className="text-xs text-black/70">{s.description}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="border-t border-black/10 py-10">
        <h2 className="font-serif text-3xl italic">FAQ</h2>
        <div className="mt-4 space-y-4">
          {FAQ_ITEMS.map((item) => (
            <div key={item.id}>
              <h3 className="font-medium">{item.question}</h3>
              <p className="mt-1 text-sm text-black/70">{item.answer}</p>
            </div>
          ))}
        </div>
      </section>

      <footer className="border-t border-black/15 pt-8">
        <p className="font-mono text-xs uppercase tracking-[0.2em] text-black/60">{SITE_CONFIG.availability}</p>
        <div className="mt-3 flex flex-wrap gap-4 text-sm">
          <a href={`mailto:${SITE_CONFIG.email}`} className="underline">{SITE_CONFIG.email}</a>
          {SITE_CONFIG.socials.map((s) => (
            <a key={s.label} href={s.href} className="underline">{s.label}</a>
          ))}
        </div>
      </footer>
    </main>
  );
}
