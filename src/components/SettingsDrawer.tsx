import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Bell,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  Compass,
  Globe,
  Layers,
  LogOut,
  Mail,
  MapPin,
  Moon,
  Palette,
  Phone,
  RotateCcw,
  ShieldCheck,
  Sparkles,
  Sun,
  Trash2,
  Type,
  UserRound,
  X,
} from 'lucide-react';
import type { AuthRole, UserProfile } from '../types.ts';
import { apiFetch } from '../lib/format.ts';
import {
  THEME_PRESETS,
  usePreferences,
  type AppFontSize,
  type AppLanguage,
  type AppMode,
} from '../contexts/PreferencesContext.tsx';

type SettingsPage =
  | 'home'
  | 'account'
  | 'personal'
  | 'appearance'
  | 'language'
  | 'privacy';

interface SettingsDrawerProps {
  open: boolean;
  onClose: () => void;
  authRole: AuthRole | null;
  currentUser: UserProfile | null;
  verifiedPhone: string | null;
  adminEmail: string | null;
  onProfileUpdated: (user: UserProfile) => void;
  onLogout: () => void;
  onOpenGuide: () => void;
}

function compressAvatarImage(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxSize = 512;
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(img.width * scale));
        canvas.height = Math.max(1, Math.round(img.height * scale));
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result || ''));
          return;
        }
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.onerror = () => reject(new Error('Gagal memproses foto profil.'));
      img.src = String(reader.result || '');
    };
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });
}

function SwitchRow({
  title,
  hint,
  checked,
  onToggle,
}: {
  title: string;
  hint: string;
  checked: boolean;
  onToggle: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={onToggle}
      className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left cursor-pointer hover:bg-slate-500/[0.04] transition-colors"
    >
      <div className="min-w-0">
        <p className="text-sm font-bold text-slate-900">{title}</p>
        <p className="text-[11px] text-slate-500">{hint}</p>
      </div>
      <span
        className={`w-11 h-6 rounded-full p-0.5 transition-colors shrink-0 flex items-center ${
          checked ? 'brand-gradient justify-end' : 'bg-slate-300 justify-start'
        }`}
      >
        <motion.span
          layout
          transition={{ type: 'spring', stiffness: 500, damping: 32 }}
          className="w-5 h-5 rounded-full bg-white shadow-sm"
        />
      </span>
    </button>
  );
}

export function SettingsDrawer({
  open,
  onClose,
  authRole,
  currentUser,
  verifiedPhone,
  adminEmail,
  onProfileUpdated,
  onLogout,
  onOpenGuide,
}: SettingsDrawerProps) {
  const { prefs, t, updatePrefs, resetPrefs } = usePreferences();
  const [page, setPage] = useState<SettingsPage>('home');
  const [resetNotice, setResetNotice] = useState(false);
  const [confirmLogout, setConfirmLogout] = useState(false);

  // Account & personal form state
  const [editName, setEditName] = useState('');
  const [editPhone, setEditPhone] = useState('');
  const [editAddress, setEditAddress] = useState('');
  const [saving, setSaving] = useState(false);
  const [avatarSaving, setAvatarSaving] = useState(false);
  const [feedback, setFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  const isCustomer = authRole === 'customer' && Boolean(currentUser);

  useEffect(() => {
    if (open) {
      setPage('home');
      setFeedback(null);
      setConfirmLogout(false);
      setEditName(currentUser?.name || '');
      setEditPhone(currentUser?.phone || verifiedPhone || '');
      setEditAddress(currentUser?.address || '');
    }
  }, [open, currentUser, verifiedPhone]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (page !== 'home') {
          setPage('home');
          setFeedback(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, page, onClose]);

  const handleSaveName = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editName.trim()) return;
    setFeedback(null);
    setSaving(true);
    try {
      const res = await apiFetch<{ ok: boolean; user: UserProfile }>(
        '/api/auth/profile',
        {
          method: 'PATCH',
          body: JSON.stringify({ name: editName.trim() }),
        },
      );
      onProfileUpdated(res.user);
      setFeedback({ type: 'ok', text: t.settings.savedOk });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal menyimpan nama.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleSavePersonal = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSaving(true);
    try {
      const res = await apiFetch<{ ok: boolean; user: UserProfile }>(
        '/api/auth/profile',
        {
          method: 'PATCH',
          body: JSON.stringify({
            phone: editPhone.trim(),
            address: editAddress.trim(),
          }),
        },
      );
      onProfileUpdated(res.user);
      setFeedback({ type: 'ok', text: t.settings.savedOk });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal menyimpan data.',
      });
    } finally {
      setSaving(false);
    }
  };

  const handleAvatarUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setFeedback({ type: 'err', text: 'Pilih file gambar yang valid.' });
      return;
    }
    setFeedback(null);
    setAvatarSaving(true);
    try {
      const dataUrl = await compressAvatarImage(file);
      const res = await apiFetch<{ ok: boolean; user: UserProfile }>(
        '/api/auth/profile',
        {
          method: 'PATCH',
          body: JSON.stringify({ avatarUrl: dataUrl }),
        },
      );
      onProfileUpdated(res.user);
      setFeedback({ type: 'ok', text: t.settings.savedOk });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal mengunggah foto.',
      });
    } finally {
      setAvatarSaving(false);
    }
  };

  const handleRemoveAvatar = async () => {
    setFeedback(null);
    setAvatarSaving(true);
    try {
      const res = await apiFetch<{ ok: boolean; user: UserProfile }>(
        '/api/auth/profile',
        {
          method: 'PATCH',
          body: JSON.stringify({ avatarUrl: '' }),
        },
      );
      onProfileUpdated(res.user);
      setFeedback({ type: 'ok', text: t.settings.savedOk });
    } catch (err) {
      setFeedback({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal menghapus foto.',
      });
    } finally {
      setAvatarSaving(false);
    }
  };

  const handleReset = () => {
    resetPrefs();
    setResetNotice(true);
    window.setTimeout(() => setResetNotice(false), 2200);
  };

  const displayName =
    authRole === 'admin' ? 'Admin APJB' : currentUser?.name || 'Pengguna';
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || '')
    .join('');

  const activeThemeLabel =
    THEME_PRESETS.find((p) => p.id === prefs.theme)?.labelId || 'Lagoon';

  const pageTitle =
    page === 'account'
      ? t.settings.editAccount
      : page === 'personal'
      ? t.settings.personalData
      : page === 'appearance'
      ? t.settings.themeAndMode
      : page === 'language'
      ? t.settings.language
      : page === 'privacy'
      ? t.settings.privacy
      : t.settings.title;

  const languages: { id: AppLanguage; label: string; flag: string }[] = [
    { id: 'id', label: 'Bahasa Indonesia', flag: 'ID' },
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
          aria-label={pageTitle}
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            className="absolute inset-0 bg-slate-950/40 backdrop-blur-[4px]"
          />

          {/* Responsive Drawer */}
          <motion.aside
            initial={{ opacity: 0, y: 40, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 32, scale: 0.98 }}
            transition={{ type: 'spring', stiffness: 360, damping: 32 }}
            className="relative z-10 w-full sm:w-[420px] sm:h-full max-h-[90vh] sm:max-h-full glass-surface rounded-t-3xl sm:rounded-t-none sm:rounded-l-3xl shadow-2xl border-t sm:border-t-0 sm:border-l border-[var(--apjb-border)] flex flex-col overflow-hidden"
          >
            {/* Mobile Drag Handle */}
            <div className="sm:hidden pt-3 flex justify-center shrink-0">
              <span className="w-10 h-1.5 rounded-full bg-slate-300/90" />
            </div>

            {/* Header */}
            <div className="px-5 pt-4 pb-3.5 flex items-center justify-between gap-3 border-b border-slate-200/60 shrink-0">
              <div className="flex items-center gap-2 min-w-0">
                {page !== 'home' && (
                  <button
                    type="button"
                    onClick={() => {
                      setPage('home');
                      setFeedback(null);
                    }}
                    aria-label={t.settings.back}
                    className="w-9 h-9 -ml-1 rounded-xl bg-slate-100/85 hover:bg-slate-200 text-slate-700 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
                  >
                    <ChevronLeft className="w-5 h-5" />
                  </button>
                )}
                <div className="min-w-0">
                  <h2 className="text-lg font-extrabold tracking-tight text-slate-900 flex items-center gap-1.5 truncate">
                    <span className="truncate">{pageTitle}</span>
                    {page === 'home' && (
                      <Sparkles className="w-4 h-4 text-amber-500 animate-sparkle shrink-0" />
                    )}
                  </h2>
                  {page === 'home' && (
                    <p className="text-[11px] text-slate-500 truncate">
                      {t.settings.subtitle}
                    </p>
                  )}
                </div>
              </div>

              <button
                type="button"
                onClick={onClose}
                aria-label={t.settings.close}
                className="w-9 h-9 rounded-xl bg-slate-100/85 hover:bg-slate-200 text-slate-700 flex items-center justify-center shrink-0 cursor-pointer transition-colors"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Animated Multi-View Body */}
            <div className="flex-1 overflow-y-auto px-5 py-4 pb-safe">
              <AnimatePresence mode="wait">
                {/* HOME MENU */}
                {page === 'home' && (
                  <motion.div
                    key="settings-home"
                    initial={{ opacity: 0, x: -12 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -12 }}
                    transition={{ duration: 0.18 }}
                    className="space-y-5"
                  >
                    {/* Account Hero Card */}
                    <button
                      type="button"
                      onClick={() => isCustomer && setPage('account')}
                      className={`w-full card-luminous rounded-3xl p-4 flex items-center gap-3.5 text-left ${
                        isCustomer ? 'hover-lift cursor-pointer' : 'cursor-default'
                      }`}
                    >
                      <div className="w-14 h-14 rounded-2xl brand-gradient text-white ring-2 ring-white/80 shadow-md flex items-center justify-center text-lg font-extrabold overflow-hidden shrink-0">
                        {authRole === 'admin' ? (
                          <ShieldCheck className="w-6 h-6" />
                        ) : currentUser?.avatarUrl ? (
                          <img
                            src={currentUser.avatarUrl}
                            alt={displayName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          initials || <UserRound className="w-6 h-6" />
                        )}
                      </div>
                      <div className="min-w-0 flex-1 space-y-0.5">
                        <p className="text-base font-extrabold text-slate-900 truncate">
                          {displayName}
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {authRole === 'admin'
                            ? adminEmail || 'admin@apjb.id'
                            : currentUser?.phone || currentUser?.email}
                        </p>
                      </div>
                      {isCustomer && (
                        <ChevronRight className="w-5 h-5 text-slate-400 shrink-0" />
                      )}
                    </button>

                    {/* Section: Account (Customer Only) */}
                    {isCustomer && (
                      <div className="space-y-2">
                        <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 px-1">
                          {t.settings.secAccount}
                        </h3>
                        <div className="card-luminous rounded-2xl divide-y divide-slate-200/60 overflow-hidden">
                          <button
                            type="button"
                            onClick={() => {
                              setFeedback(null);
                              setPage('account');
                            }}
                            className="w-full px-4 py-3.5 flex items-center gap-3 text-left hover:bg-slate-500/[0.04] transition-colors cursor-pointer"
                          >
                            <span className="w-9 h-9 rounded-xl brand-gradient text-white flex items-center justify-center shrink-0 shadow-sm">
                              <UserRound className="w-4 h-4" />
                            </span>
                            <span className="flex-1 min-w-0">
                              <span className="block text-sm font-bold text-slate-900 truncate">
                                {t.settings.editAccount}
                              </span>
                              <span className="block text-[11px] text-slate-500 truncate">
                                {t.settings.editAccountHint}
                              </span>
                            </span>
                            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setFeedback(null);
                              setPage('personal');
                            }}
                            className="w-full px-4 py-3.5 flex items-center gap-3 text-left hover:bg-slate-500/[0.04] transition-colors cursor-pointer"
                          >
                            <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-sky-400 to-cyan-500 text-white flex items-center justify-center shrink-0 shadow-sm">
                              <Phone className="w-4 h-4" />
                            </span>
                            <span className="flex-1 min-w-0">
                              <span className="block text-sm font-bold text-slate-900 truncate">
                                {t.settings.personalData}
                              </span>
                              <span className="block text-[11px] text-slate-500 truncate">
                                {t.settings.personalDataHint}
                              </span>
                            </span>
                            <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Section: Preferences */}
                    <div className="space-y-2">
                      <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 px-1">
                        {t.settings.secPrefs}
                      </h3>
                      <div className="card-luminous rounded-2xl divide-y divide-slate-200/60 overflow-hidden">
                        <button
                          type="button"
                          onClick={() => setPage('appearance')}
                          className="w-full px-4 py-3.5 flex items-center gap-3 text-left hover:bg-slate-500/[0.04] transition-colors cursor-pointer"
                        >
                          <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-violet-400 to-fuchsia-400 text-white flex items-center justify-center shrink-0 shadow-sm">
                            <Palette className="w-4 h-4" />
                          </span>
                          <span className="flex-1 min-w-0">
                            <span className="block text-sm font-bold text-slate-900 truncate">
                              {t.settings.themeAndMode}
                            </span>
                            <span className="block text-[11px] text-slate-500 truncate">
                              {activeThemeLabel} ·{' '}
                              {prefs.mode === 'dark' ? t.settings.dark : t.settings.light}
                            </span>
                          </span>
                          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setPage('language')}
                          className="w-full px-4 py-3.5 flex items-center gap-3 text-left hover:bg-slate-500/[0.04] transition-colors cursor-pointer"
                        >
                          <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-emerald-400 to-teal-500 text-white flex items-center justify-center shrink-0 shadow-sm">
                            <Globe className="w-4 h-4" />
                          </span>
                          <span className="flex-1 min-w-0">
                            <span className="block text-sm font-bold text-slate-900 truncate">
                              {t.settings.language}
                            </span>
                            <span className="block text-[11px] text-slate-500 truncate">
                              {prefs.language === 'en' ? 'English' : 'Bahasa Indonesia'}
                            </span>
                          </span>
                          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                        </button>

                        <button
                          type="button"
                          onClick={() => setPage('privacy')}
                          className="w-full px-4 py-3.5 flex items-center gap-3 text-left hover:bg-slate-500/[0.04] transition-colors cursor-pointer"
                        >
                          <span className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-400 to-orange-400 text-white flex items-center justify-center shrink-0 shadow-sm">
                            <Bell className="w-4 h-4" />
                          </span>
                          <span className="flex-1 min-w-0">
                            <span className="block text-sm font-bold text-slate-900 truncate">
                              {t.settings.privacy}
                            </span>
                            <span className="block text-[11px] text-slate-500 truncate">
                              {t.settings.privacyHint}
                            </span>
                          </span>
                          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                        </button>
                      </div>
                    </div>

                    {/* Section: More */}
                    <div className="space-y-2">
                      <h3 className="text-[11px] font-bold uppercase tracking-wider text-slate-500 px-1">
                        {t.settings.secMore}
                      </h3>
                      <div className="card-luminous rounded-2xl divide-y divide-slate-200/60 overflow-hidden">
                        <button
                          type="button"
                          onClick={() => {
                            onClose();
                            onOpenGuide();
                          }}
                          className="w-full px-4 py-3.5 flex items-center gap-3 text-left hover:bg-slate-500/[0.04] transition-colors cursor-pointer"
                        >
                          <span className="w-9 h-9 rounded-xl bg-slate-200/80 text-slate-700 flex items-center justify-center shrink-0">
                            <Compass className="w-4 h-4" />
                          </span>
                          <span className="flex-1 min-w-0">
                            <span className="block text-sm font-bold text-slate-900 truncate">
                              {t.settings.guideHelp}
                            </span>
                            <span className="block text-[11px] text-slate-500 truncate">
                              {t.settings.guideHelpHint}
                            </span>
                          </span>
                          <ChevronRight className="w-4 h-4 text-slate-400 shrink-0" />
                        </button>

                        <button
                          type="button"
                          onClick={handleReset}
                          className="w-full px-4 py-3.5 flex items-center gap-3 text-left hover:bg-slate-500/[0.04] transition-colors cursor-pointer"
                        >
                          <span className="w-9 h-9 rounded-xl bg-slate-200/80 text-slate-700 flex items-center justify-center shrink-0">
                            <RotateCcw className="w-4 h-4" />
                          </span>
                          <span className="flex-1 text-sm font-bold text-slate-900">
                            {t.settings.reset}
                          </span>
                        </button>
                      </div>

                      <AnimatePresence>
                        {resetNotice && (
                          <motion.p
                            initial={{ opacity: 0, y: -4 }}
                            animate={{ opacity: 1, y: 0 }}
                            exit={{ opacity: 0 }}
                            role="status"
                            className="text-center text-xs font-semibold text-[var(--apjb-mid)] pt-1"
                          >
                            {t.settings.resetDone}
                          </motion.p>
                        )}
                      </AnimatePresence>
                    </div>

                    {/* Logout Control with Confirmation */}
                    <div className="pt-1">
                      {!confirmLogout ? (
                        <button
                          type="button"
                          onClick={() => setConfirmLogout(true)}
                          className="w-full min-h-[48px] px-4 rounded-2xl border border-red-200/80 bg-red-50/70 hover:bg-red-100/80 text-red-700 text-sm font-bold inline-flex items-center justify-center gap-2 cursor-pointer transition-colors"
                        >
                          <LogOut className="w-4 h-4" />
                          {t.settings.logout}
                        </button>
                      ) : (
                        <div className="p-3.5 rounded-2xl border border-red-200 bg-red-50/90 space-y-2.5">
                          <p className="text-xs font-bold text-red-800 text-center">
                            {t.settings.logoutConfirm}
                          </p>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              type="button"
                              onClick={() => setConfirmLogout(false)}
                              className="min-h-[40px] rounded-xl bg-white border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
                            >
                              {t.settings.cancel}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setConfirmLogout(false);
                                onClose();
                                onLogout();
                              }}
                              className="min-h-[40px] rounded-xl bg-red-600 hover:bg-red-700 text-xs font-bold text-white cursor-pointer"
                            >
                              {t.settings.logout}
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  </motion.div>
                )}

                {/* SUB-PAGE: ACCOUNT & PHOTO */}
                {page === 'account' && isCustomer && (
                  <motion.form
                    key="settings-account"
                    onSubmit={handleSaveName}
                    initial={{ opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 16 }}
                    transition={{ duration: 0.18 }}
                    className="space-y-5"
                  >
                    <div className="card-luminous rounded-3xl p-5 flex flex-col items-center gap-3.5">
                      <div className="relative">
                        <div className="w-24 h-24 rounded-3xl brand-gradient text-white ring-4 ring-white shadow-lg flex items-center justify-center text-3xl font-extrabold overflow-hidden">
                          {currentUser?.avatarUrl ? (
                            <img
                              src={currentUser.avatarUrl}
                              alt={displayName}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            initials || <UserRound className="w-10 h-10" />
                          )}
                        </div>
                        <label
                          aria-label={t.settings.changePhoto}
                          className={`absolute -bottom-1 -right-1 w-9 h-9 rounded-xl bg-white border border-slate-200 text-[var(--apjb-deep)] shadow-md flex items-center justify-center cursor-pointer hover:bg-slate-50 transition-colors ${
                            avatarSaving ? 'opacity-60 pointer-events-none' : ''
                          }`}
                        >
                          <Camera className="w-4 h-4" />
                          <input
                            type="file"
                            accept="image/*"
                            disabled={avatarSaving}
                            className="sr-only"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (file) await handleAvatarUpload(file);
                              e.target.value = '';
                            }}
                          />
                        </label>
                      </div>

                      <div className="flex items-center gap-3 text-xs">
                        <label className="font-bold text-[var(--apjb-deep)] hover:underline cursor-pointer">
                          {avatarSaving ? t.settings.saving : t.settings.changePhoto}
                          <input
                            type="file"
                            accept="image/*"
                            disabled={avatarSaving}
                            className="sr-only"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (file) await handleAvatarUpload(file);
                              e.target.value = '';
                            }}
                          />
                        </label>
                        {currentUser?.avatarUrl && (
                          <button
                            type="button"
                            disabled={avatarSaving}
                            onClick={handleRemoveAvatar}
                            className="inline-flex items-center gap-1 font-semibold text-red-600 hover:underline cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            {t.settings.removePhoto}
                          </button>
                        )}
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="settings-edit-name"
                        className="block text-xs font-bold text-slate-600 px-1"
                      >
                        {t.settings.fullName}
                      </label>
                      <input
                        id="settings-edit-name"
                        type="text"
                        required
                        value={editName}
                        onChange={(e) => setEditName(e.target.value)}
                        className="w-full min-h-[46px] px-4 rounded-2xl border border-slate-200 bg-white/85 text-sm font-medium text-slate-900 focus:border-[var(--apjb-mid)] focus:outline-none focus:ring-2 focus:ring-[var(--apjb-mid)]/20"
                      />
                    </div>

                    {feedback && (
                      <p
                        role="status"
                        className={`text-xs font-semibold px-1 ${
                          feedback.type === 'ok'
                            ? 'text-[var(--apjb-mid)]'
                            : 'text-red-600'
                        }`}
                      >
                        {feedback.text}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={saving}
                      className="w-full min-h-[48px] rounded-2xl magic-cta text-white text-sm font-bold cursor-pointer disabled:opacity-60"
                    >
                      {saving ? t.settings.saving : t.settings.save}
                    </button>
                  </motion.form>
                )}

                {/* SUB-PAGE: PERSONAL DATA */}
                {page === 'personal' && isCustomer && (
                  <motion.form
                    key="settings-personal"
                    onSubmit={handleSavePersonal}
                    initial={{ opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 16 }}
                    transition={{ duration: 0.18 }}
                    className="space-y-4"
                  >
                    <div className="space-y-1.5">
                      <label
                        htmlFor="settings-edit-phone"
                        className="block text-xs font-bold text-slate-600 px-1"
                      >
                        {t.settings.whatsapp}
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
                        <input
                          id="settings-edit-phone"
                          type="tel"
                          required
                          value={editPhone}
                          onChange={(e) => setEditPhone(e.target.value)}
                          placeholder="0812xxxxxxxx"
                          className="w-full min-h-[46px] pl-11 pr-4 rounded-2xl border border-slate-200 bg-white/85 font-mono text-sm tabular-nums text-slate-900 focus:border-[var(--apjb-mid)] focus:outline-none focus:ring-2 focus:ring-[var(--apjb-mid)]/20"
                        />
                      </div>
                    </div>

                    {currentUser?.email && (
                      <div className="space-y-1.5">
                        <label
                          htmlFor="settings-email-ro"
                          className="block text-xs font-bold text-slate-600 px-1"
                        >
                          {t.settings.email}
                        </label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
                          <input
                            id="settings-email-ro"
                            type="email"
                            readOnly
                            value={currentUser.email}
                            className="w-full min-h-[46px] pl-11 pr-4 rounded-2xl border border-slate-200/70 bg-slate-100/80 text-sm text-slate-500"
                          />
                        </div>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <label
                        htmlFor="settings-edit-address"
                        className="block text-xs font-bold text-slate-600 px-1"
                      >
                        {t.settings.address}
                      </label>
                      <div className="relative">
                        <MapPin className="w-4 h-4 text-slate-400 absolute left-4 top-3.5" />
                        <textarea
                          id="settings-edit-address"
                          rows={3}
                          required
                          value={editAddress}
                          onChange={(e) => setEditAddress(e.target.value)}
                          className="w-full pl-11 pr-4 py-3 rounded-2xl border border-slate-200 bg-white/85 text-sm text-slate-900 focus:border-[var(--apjb-mid)] focus:outline-none focus:ring-2 focus:ring-[var(--apjb-mid)]/20"
                        />
                      </div>
                    </div>

                    {feedback && (
                      <p
                        role="status"
                        className={`text-xs font-semibold px-1 ${
                          feedback.type === 'ok'
                            ? 'text-[var(--apjb-mid)]'
                            : 'text-red-600'
                        }`}
                      >
                        {feedback.text}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={saving}
                      className="w-full min-h-[48px] rounded-2xl magic-cta text-white text-sm font-bold cursor-pointer disabled:opacity-60"
                    >
                      {saving ? t.settings.saving : t.settings.save}
                    </button>
                  </motion.form>
                )}

                {/* SUB-PAGE: APPEARANCE */}
                {page === 'appearance' && (
                  <motion.div
                    key="settings-appearance"
                    initial={{ opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 16 }}
                    transition={{ duration: 0.18 }}
                    className="space-y-6"
                  >
                    {/* Color Theme */}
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

                    {/* Light / Dark Mode */}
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

                    {/* Font Size */}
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
                              className={`relative min-h-[46px] rounded-xl font-bold flex flex-col items-center justify-center transition-colors cursor-pointer ${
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

                    {/* Visual Effects */}
                    <section className="space-y-2.5">
                      <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-[var(--apjb-mid)]" />
                        {t.settings.visualEffects}
                      </h3>
                      <div className="card-luminous rounded-2xl divide-y divide-slate-200/60 overflow-hidden">
                        <SwitchRow
                          title={t.settings.animations}
                          hint={t.settings.animationsHint}
                          checked={prefs.animations}
                          onToggle={() => updatePrefs({ animations: !prefs.animations })}
                        />
                        <SwitchRow
                          title={t.settings.glassEffect}
                          hint={t.settings.glassHint}
                          checked={prefs.glass}
                          onToggle={() => updatePrefs({ glass: !prefs.glass })}
                        />
                      </div>
                    </section>
                  </motion.div>
                )}

                {/* SUB-PAGE: LANGUAGE */}
                {page === 'language' && (
                  <motion.div
                    key="settings-language"
                    initial={{ opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 16 }}
                    transition={{ duration: 0.18 }}
                    className="space-y-2.5"
                  >
                    <div className="card-luminous rounded-2xl divide-y divide-slate-200/60 overflow-hidden">
                      {languages.map((lang) => {
                        const active = prefs.language === lang.id;
                        return (
                          <button
                            key={lang.id}
                            type="button"
                            onClick={() => updatePrefs({ language: lang.id })}
                            className={`w-full px-4 py-4 flex items-center justify-between gap-3 text-left transition-colors cursor-pointer ${
                              active ? 'bg-[var(--apjb-mid)]/8' : 'hover:bg-slate-500/[0.04]'
                            }`}
                          >
                            <div className="flex items-center gap-3">
                              <span
                                className={`w-9 h-9 rounded-xl font-mono text-xs font-extrabold flex items-center justify-center ${
                                  active
                                    ? 'brand-gradient text-white shadow-sm'
                                    : 'bg-slate-100 text-slate-600'
                                }`}
                              >
                                {lang.flag}
                              </span>
                              <span className="text-sm font-bold text-slate-900">
                                {lang.label}
                              </span>
                            </div>
                            {active && (
                              <span className="w-6 h-6 rounded-full brand-gradient text-white flex items-center justify-center shrink-0">
                                <Check className="w-3.5 h-3.5" />
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </motion.div>
                )}

                {/* SUB-PAGE: NOTIFICATIONS & PRIVACY */}
                {page === 'privacy' && (
                  <motion.div
                    key="settings-privacy"
                    initial={{ opacity: 0, x: 16 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 16 }}
                    transition={{ duration: 0.18 }}
                    className="space-y-3"
                  >
                    <div className="card-luminous rounded-2xl divide-y divide-slate-200/60 overflow-hidden">
                      <SwitchRow
                        title={t.settings.notifySchedule}
                        hint={t.settings.notifyScheduleHint}
                        checked={prefs.notifySchedule}
                        onToggle={() =>
                          updatePrefs({ notifySchedule: !prefs.notifySchedule })
                        }
                      />
                      <SwitchRow
                        title={t.settings.notifyPromo}
                        hint={t.settings.notifyPromoHint}
                        checked={prefs.notifyPromo}
                        onToggle={() =>
                          updatePrefs({ notifyPromo: !prefs.notifyPromo })
                        }
                      />
                      <SwitchRow
                        title={t.settings.blurPreview}
                        hint={t.settings.blurPreviewHint}
                        checked={prefs.blurPreview}
                        onToggle={() =>
                          updatePrefs({ blurPreview: !prefs.blurPreview })
                        }
                      />
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </motion.aside>
        </div>
      )}
    </AnimatePresence>
  );
}
