import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Check,
  Globe,
  Moon,
  Palette,
  RotateCcw,
  Sparkles,
  Sun,
  Type,
  Layers,
  X,
} from 'lucide-react';
import {
  THEME_PRESETS,
  usePreferences,
  type AppFontSize,
  type AppLanguage,
  type AppMode,
} from '../contexts/PreferencesContext.tsx';

interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
}

export function SettingsDrawer({ open, onClose }: SettingsDrawerProps) {
  const { prefs, t, updatePrefs, resetPrefs } = usePreferences();
  const [resetNotice, setResetNotice] = useState(false);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, onClose]);

  const handleReset = () => {
    resetPrefs();
    setResetNotice(true);
    window.setTimeout(() => setResetNotice(false), 2200);
  };

  const languages: { id: AppLanguage; label: string; flag: string }[] = [
    { id: 'id', label: 'Indonesia', flag: 'ID' },
    { id: 'en', label: 'English', flag: 'EN' },
  ];

  const modes: { id: AppMode; label: string; icon: typeof Sun }[] = [
    { id: 'light', label: t.settings.light, icon: Sun },
    { id: 'dark', label: t.settings.dark, icon: Moon },
  ];

  const fontSizes: { id: AppFontSize; label: string; sample: string }[] = [
    { id: 'sm', label: t.settings.small, sample: 'A' },
    { id: 'md', label: t.settings.normal, sample: 'A' },
    { id: 'lg', label: t.settings.large, sample: 'A' },
  ];

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-stretch sm:justify-end"
          role="dialog"
          aria-modal="true"
          aria-label={t.settings.title}
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/45 backdrop-blur-[3px]"
          />

          {/* Responsive Drawer: Bottom Sheet on Mobile, Right Panel on Desktop */}
          <motion.aside
            initial={{ opacity: 0, y: 40, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 32, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            className="relative z-10 w-full sm:w-[400px] sm:h-full max-h-[88vh] sm:max-h-full glass-surface rounded-t-3xl sm:rounded-t-none sm:rounded-l-3xl shadow-2xl border-t sm:border-t-0 sm:border-l border-white/60 flex flex-col overflow-hidden"
          >
            {/* Mobile Drag Handle */}
            <div className="sm:hidden pt-3 flex justify-center shrink-0">
              <span className="w-10 h-1.5 rounded-full bg-slate-300/90" />
            </div>

            {/* Header */}
            <div className="px-5 pt-4 pb-4 flex items-start justify-between gap-3 border-b border-slate-200/60 shrink-0">
              <div className="space-y-0.5 min-w-0">
                <h2 className="text-lg font-extrabold tracking-tight text-slate-900 flex items-center gap-2">
                  <span>{t.settings.title}</span>
                  <Sparkles className="w-4 h-4 text-amber-500 animate-sparkle shrink-0" />
                </h2>
                <p className="text-xs text-slate-500">{t.settings.subtitle}</p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label={t.settings.close}
                className="w-9 h-9 rounded-xl bg-slate-100/90 hover:bg-slate-200 text-slate-700 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Body */}
            <div className="flex-1 overflow-y-auto px-5 py-5 space-y-6 pb-safe">
              {/* 1. Language */}
              <section className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-[var(--apjb-mid)]" />
                  {t.settings.language}
                </h3>
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-200/60">
                  {languages.map((lang) => {
                    const active = prefs.language === lang.id;
                    return (
                      <button
                        key={lang.id}
                        type="button"
                        onClick={() => updatePrefs({ language: lang.id })}
                        className={`relative min-h-[42px] rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                          active ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="settingsLangPill"
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                            className="absolute inset-0 rounded-xl brand-gradient shadow-sm"
                          />
                        )}
                        <span className="relative z-10 font-mono text-[11px] opacity-85">
                          {lang.flag}
                        </span>
                        <span className="relative z-10">{lang.label}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 2. Color Theme */}
              <section className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Palette className="w-3.5 h-3.5 text-[var(--apjb-mid)]" />
                  {t.settings.themeColor}
                </h3>
                <div className="grid grid-cols-5 gap-2">
                  {THEME_PRESETS.map((preset) => {
                    const active = prefs.theme === preset.id;
                    const label =
                      prefs.language === 'en' ? preset.labelEn : preset.labelId;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => updatePrefs({ theme: preset.id })}
                        aria-pressed={active}
                        className="group flex flex-col items-center gap-1.5 cursor-pointer"
                      >
                        <motion.span
                          whileTap={{ scale: 0.9 }}
                          style={{ background: preset.swatch }}
                          className={`relative w-12 h-12 rounded-2xl flex items-center justify-center shadow-md transition-all ${
                            active
                              ? 'ring-2 ring-offset-2 ring-slate-900 scale-105'
                              : 'opacity-85 group-hover:opacity-100 group-hover:scale-105'
                          }`}
                        >
                          {active && <Check className="w-5 h-5 text-white drop-shadow" />}
                        </motion.span>
                        <span
                          className={`text-[11px] leading-tight truncate max-w-full ${
                            active ? 'font-bold text-slate-900' : 'font-medium text-slate-500'
                          }`}
                        >
                          {label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 3. Light / Dark Mode */}
              <section className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  {prefs.mode === 'dark' ? (
                    <Moon className="w-3.5 h-3.5 text-[var(--apjb-mid)]" />
                  ) : (
                    <Sun className="w-3.5 h-3.5 text-[var(--apjb-mid)]" />
                  )}
                  {t.settings.appearance}
                </h3>
                <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-200/60">
                  {modes.map((m) => {
                    const Icon = m.icon;
                    const active = prefs.mode === m.id;
                    return (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => updatePrefs({ mode: m.id })}
                        className={`relative min-h-[42px] rounded-xl text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                          active ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="settingsModePill"
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                            className="absolute inset-0 rounded-xl brand-gradient shadow-sm"
                          />
                        )}
                        <Icon className="relative z-10 w-4 h-4" />
                        <span className="relative z-10">{m.label}</span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 4. Font Size */}
              <section className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Type className="w-3.5 h-3.5 text-[var(--apjb-mid)]" />
                  {t.settings.fontSize}
                </h3>
                <div className="grid grid-cols-3 gap-1.5 p-1 rounded-2xl bg-slate-200/60">
                  {fontSizes.map((fs) => {
                    const active = prefs.fontSize === fs.id;
                    const sizeClass =
                      fs.id === 'sm' ? 'text-xs' : fs.id === 'lg' ? 'text-lg' : 'text-sm';
                    return (
                      <button
                        key={fs.id}
                        type="button"
                        onClick={() => updatePrefs({ fontSize: fs.id })}
                        className={`relative min-h-[44px] rounded-xl font-bold flex flex-col items-center justify-center transition-colors cursor-pointer ${
                          active ? 'text-white' : 'text-slate-600 hover:text-slate-900'
                        }`}
                      >
                        {active && (
                          <motion.span
                            layoutId="settingsFontPill"
                            transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                            className="absolute inset-0 rounded-xl brand-gradient shadow-sm"
                          />
                        )}
                        <span className={`relative z-10 leading-none ${sizeClass}`}>
                          {fs.sample}
                        </span>
                        <span className="relative z-10 text-[10px] mt-0.5 opacity-90">
                          {fs.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </section>

              {/* 5. Visual Effects Toggles */}
              <section className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                  <Layers className="w-3.5 h-3.5 text-[var(--apjb-mid)]" />
                  {t.settings.visualEffects}
                </h3>

                <div className="card-luminous rounded-2xl divide-y divide-slate-200/60 overflow-hidden">
                  {/* Animations Toggle */}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={prefs.animations}
                    onClick={() => updatePrefs({ animations: !prefs.animations })}
                    className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-slate-50/50 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900">
                        {t.settings.animations}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {t.settings.animationsHint}
                      </p>
                    </div>
                    <span
                      className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
                        prefs.animations ? 'brand-gradient justify-end' : 'bg-slate-300 justify-start'
                      }`}
                    >
                      <motion.span
                        layout
                        transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                        className="w-5 h-5 rounded-full bg-white shadow-sm"
                      />
                    </span>
                  </button>

                  {/* Glass Toggle */}
                  <button
                    type="button"
                    role="switch"
                    aria-checked={prefs.glass}
                    onClick={() => updatePrefs({ glass: !prefs.glass })}
                    className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-slate-50/50 transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900">
                        {t.settings.glassEffect}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        {t.settings.glassHint}
                      </p>
                    </div>
                    <span
                      className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
                        prefs.glass ? 'brand-gradient justify-end' : 'bg-slate-300 justify-start'
                      }`}
                    >
                      <motion.span
                        layout
                        transition={{ type: 'spring', stiffness: 500, damping: 32 }}
                        className="w-5 h-5 rounded-full bg-white shadow-sm"
                      />
                    </span>
                  </button>
                </div>
              </section>

              {/* Reset */}
              <div className="pt-2 space-y-2">
                <button
                  type="button"
                  onClick={handleReset}
                  className="w-full min-h-[44px] px-4 py-2.5 rounded-2xl border border-slate-200/80 bg-white/75 hover:bg-white text-xs font-semibold text-slate-700 inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  {t.settings.reset}
                </button>
                <AnimatePresence>
                  {resetNotice && (
                    <motion.p
                      initial={{ opacity: 0, y: -4 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      role="status"
                      className="text-center text-xs font-semibold text-[var(--apjb-mid)]"
                    >
                      {t.settings.resetDone}
                    </motion.p>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
