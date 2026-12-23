import { useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowUpRight, Plus } from 'lucide-react';
import { FAQ_ITEMS } from '../../data/portfolio';
import type { CursorMode } from '../../types/portfolio';

interface FaqSectionProps {
  setCursor: (mode: CursorMode, label?: string) => void;
}

export function FaqSection({ setCursor }: FaqSectionProps) {
  const [openId, setOpenId] = useState<string | null>(
    FAQ_ITEMS[0]?.id ?? null
  );

  const toggleItem = (id: string) => {
    setOpenId((prev) => (prev === id ? null : id));
  };

  return (
    <section
      id="faq"
      className="relative w-full border-t border-white/10 bg-[#08080A] py-24 text-[#F4F3EF] sm:py-32"
    >
      <div className="mx-auto max-w-[1440px] px-6 sm:px-10 lg:px-14">
        <div className="grid grid-cols-1 gap-14 lg:grid-cols-12 lg:gap-12">
          {/* Left Sticky Editorial Column */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.18 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
            className="will-change-transform lg:col-span-4"
          >
            <div className="lg:sticky lg:top-28">
              <p className="mb-3 font-mono text-[11px] uppercase tracking-[0.22em] text-white/45">
                06 — FREQUENTLY ASKED
              </p>
              <h2 className="font-sans text-4xl font-semibold tracking-[-0.035em] text-[#F4F3EF] sm:text-5xl lg:leading-[1.05]">
                Questions &amp;{' '}
                <span className="font-serif font-light italic tracking-[-0.015em] text-white/80">
                  context.
                </span>
              </h2>
              <p className="mt-5 max-w-sm text-sm leading-relaxed text-white/60 sm:text-[15px]">
                Quick answers on internships, Velora, Vela, VelFlow, and
                photography.
              </p>

              <a
                href="#contact"
                onMouseEnter={() => setCursor('pointer', 'ASK')}
                onMouseLeave={() => setCursor('default')}
                className="group mt-8 inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-sm font-medium text-white/90 transition-all duration-200 hover:border-white/30 hover:bg-white/10 active:scale-[0.97]"
              >
                <span>Reach out directly</span>
                <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5" />
              </a>
            </div>
          </motion.div>

          {/* Right Crisp Accordion Column */}
          <div className="lg:col-span-8">
            <div className="divide-y divide-white/10 border-y border-white/10">
              {FAQ_ITEMS.map((item, index) => {
                const isOpen = openId === item.id;
                return (
                  <motion.div
                    key={item.id}
                    initial={{ opacity: 0, y: 16 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, amount: 0.18 }}
                    transition={{
                      duration: 0.55,
                      delay: index * 0.05,
                      ease: [0.22, 1, 0.36, 1],
                    }}
                    className="group will-change-transform"
                  >
                    <button
                      type="button"
                      onClick={() => toggleItem(item.id)}
                      onMouseEnter={() => setCursor('pointer')}
                      onMouseLeave={() => setCursor('default')}
                      aria-expanded={isOpen}
                      aria-controls={`faq-panel-${item.id}`}
                      className="flex w-full items-start justify-between gap-6 py-7 text-left transition-colors active:scale-[0.99] sm:py-8"
                    >
                      <div className="flex items-baseline gap-4 sm:gap-7">
                        <span className="font-mono text-[11px] uppercase tracking-[0.2em] text-white/35">
                          0{index + 1}
                        </span>
                        <span
                          className={`font-sans text-lg font-medium tracking-[-0.02em] transition-colors sm:text-xl ${
                            isOpen
                              ? 'text-white'
                              : 'text-white/80 group-hover:text-white'
                          }`}
                        >
                          {item.question}
                        </span>
                      </div>

                      <span
                        className={`mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border transition-all duration-300 ${
                          isOpen
                            ? 'border-white/30 bg-white text-[#08080A]'
                            : 'border-white/15 bg-white/5 text-white/75 group-hover:border-white/30'
                        }`}
                      >
                        <motion.span
                          animate={{ rotate: isOpen ? 45 : 0 }}
                          transition={{
                            duration: 0.35,
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          className="flex items-center justify-center"
                        >
                          <Plus className="h-4 w-4" />
                        </motion.span>
                      </span>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          id={`faq-panel-${item.id}`}
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{
                            duration: 0.42,
                            ease: [0.16, 1, 0.3, 1],
                          }}
                          className="overflow-hidden"
                        >
                          <div className="pb-8 pl-8 pr-4 sm:pl-14 sm:pr-14">
                            <p className="max-w-2xl text-sm leading-[1.8] text-white/65 sm:text-[15px]">
                              {item.answer}
                            </p>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
