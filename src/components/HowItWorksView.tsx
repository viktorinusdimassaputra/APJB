import { motion } from 'motion/react';
import {
  ArrowRight,
  Camera,
  Lock,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { usePreferences } from '../contexts/PreferencesContext.tsx';
import { BeforeAfterViewer } from './BeforeAfterViewer.tsx';
import { StepArtwork } from './StepArtwork.tsx';

interface HowItWorksViewProps {
  onStartBooking: () => void;
}

export function HowItWorksView({ onStartBooking }: HowItWorksViewProps) {
  const { t } = usePreferences();

  const steps = [
    {
      step: '01',
      stepId: 'choose-package' as const,
      title: t.guide.step1Title,
      desc: t.guide.step1Desc,
      panelBg: 'bg-gradient-to-br from-teal-100/80 via-emerald-50 to-cyan-100/70',
      glowBg: 'bg-teal-300/45',
      accent: 'text-[var(--apjb-mid)]',
    },
    {
      step: '02',
      stepId: 'schedule-privacy' as const,
      title: t.guide.step2Title,
      desc: t.guide.step2Desc,
      panelBg: 'bg-gradient-to-br from-amber-100/80 via-orange-50 to-yellow-100/70',
      glowBg: 'bg-amber-300/45',
      accent: 'text-amber-600',
    },
    {
      step: '03',
      stepId: 'verify-confirm' as const,
      title: t.guide.step3Title,
      desc: t.guide.step3Desc,
      panelBg: 'bg-gradient-to-br from-sky-100/80 via-cyan-50 to-indigo-100/75',
      glowBg: 'bg-sky-300/45',
      accent: 'text-sky-600',
    },
  ];

  const guarantees = [
    {
      title: t.guide.g1Title,
      desc: t.guide.g1Desc,
      icon: ShieldCheck,
      well: 'brand-gradient',
    },
    {
      title: t.guide.g2Title,
      desc: t.guide.g2Desc,
      icon: Lock,
      well: 'bg-gradient-to-br from-amber-500 to-orange-500',
    },
    {
      title: t.guide.g3Title,
      desc: t.guide.g3Desc,
      icon: Camera,
      well: 'bg-gradient-to-br from-sky-500 to-cyan-600',
    },
    {
      title: t.guide.g4Title,
      desc: t.guide.g4Desc,
      icon: Wallet,
      well: 'bg-gradient-to-br from-emerald-500 to-teal-600',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 flex items-center gap-2">
            {t.guide.title}
            <Sparkles className="w-5 h-5 text-amber-500 animate-sparkle shrink-0" />
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {t.guide.subtitle}
          </p>
        </div>
      </div>

      {/* Interactive Before-After Slider Showcase */}
      <motion.section
        initial={{ opacity: 0, y: 14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.32, ease: [0.16, 1, 0.3, 1] }}
        className="card-luminous rounded-3xl p-4 sm:p-5 space-y-3"
      >
        <BeforeAfterViewer
          beforePhotos={['/src/assets/images/kos_before_1795095758138.jpg']}
          afterPhotos={['/src/assets/images/kos_after_1795095757994.jpg']}
          orderCode="Demo"
        />
      </motion.section>

      {/* 3 Visual Step Cards */}
      <section className="flex md:grid md:grid-cols-3 gap-3.5 overflow-x-auto no-scrollbar snap-x pb-1">
        {steps.map((item, idx) => (
          <motion.div
            key={item.step}
            initial={{ opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.28, delay: 0.05 + idx * 0.06 }}
            whileHover={{ y: -3 }}
            className="snap-start min-w-[228px] md:min-w-0 flex-1 card-luminous hover-lift rounded-3xl overflow-hidden flex flex-col"
          >
            <div
              className={`relative aspect-[4/3] overflow-hidden ${item.panelBg} flex items-center justify-center p-5 select-none`}
            >
              <div
                aria-hidden="true"
                className={`w-32 h-32 rounded-full blur-2xl absolute ${item.glowBg}`}
              />
              <StepArtwork stepId={item.stepId} />
            </div>
            <div className="p-4 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <h2 className="text-sm sm:text-base font-bold text-slate-900 truncate">
                  {item.title}
                </h2>
                <p className="text-xs text-slate-500 mt-0.5 truncate">
                  {item.desc}
                </p>
              </div>
              <span
                className={`font-mono text-lg font-extrabold tabular-nums opacity-85 shrink-0 ${item.accent}`}
              >
                {item.step}
              </span>
            </div>
          </motion.div>
        ))}
      </section>

      {/* 2x2 Luminous Guarantee Tiles */}
      <section className="grid grid-cols-2 gap-3">
        {guarantees.map((g, idx) => {
          const Icon = g.icon;
          return (
            <motion.div
              key={g.title}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.24, delay: 0.12 + idx * 0.04 }}
              className="card-luminous hover-lift rounded-2xl p-3.5 sm:p-4 flex items-center gap-3"
            >
              <div
                className={`w-10 h-10 rounded-xl ${g.well} text-white shadow-sm flex items-center justify-center shrink-0`}
              >
                <Icon className="w-[18px] h-[18px]" />
              </div>
              <div className="min-w-0">
                <h3 className="text-xs sm:text-sm font-bold text-slate-900 truncate">
                  {g.title}
                </h3>
                <p className="text-[11px] text-slate-500 truncate">
                  {g.desc}
                </p>
              </div>
            </motion.div>
          );
        })}
      </section>

      <motion.button
        type="button"
        whileTap={{ scale: 0.985 }}
        onClick={onStartBooking}
        className="w-full min-h-[52px] px-5 py-3 rounded-2xl magic-cta text-white text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer"
      >
        {t.guide.cta}
        <ArrowRight className="w-4 h-4" />
      </motion.button>
    </div>
  );
}
