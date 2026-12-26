import { useEffect, useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Lock,
  Mail,
  MapPin,
  Phone,
  ShieldCheck,
  Sparkles,
  UserRound,
} from 'lucide-react';
import type {
  Order,
  ScheduleSlotWithCleaner,
  ServicePackage,
  UserProfile,
} from '../types.ts';
import {
  apiFetch,
  formatIndonesianDate,
  formatRupiah,
  formatShortDayTab,
} from '../lib/format.ts';
import { usePreferences } from '../contexts/PreferencesContext.tsx';
import { ResilientImage } from './ResilientImage.tsx';
import { PackageArtwork } from './PackageArtwork.tsx';
import { PrivateZonePhotos } from './PrivateZonePhotos.tsx';

interface BookingFlowProps {
  packages: ServicePackage[];
  slots: ScheduleSlotWithCleaner[];
  currentUser: UserProfile | null;
  verifiedPhone: string | null;
  isAuthenticated?: boolean;
  selectedPkgIds?: string[];
  onSelectedPkgIdsChange?: (ids: string[]) => void;
  onRequireAuth?: () => void;
  onOrderCreated: (order: Order, user: UserProfile) => void;
  onNavigateToOrders: () => void;
  onSwitchAccount?: () => void;
}

const PRIVACY_SUGGESTIONS = [
  'Meja kerja & laptop jangan disentuh',
  'Laci lemari tidak perlu dibuka',
  'Barang teman di sudut jangan dipindah',
];

const PACKAGE_VISUALS: Record<
  string,
  {
    panelBg: string;
    glowBg: string;
    selectedBorder: string;
    selectedBg: string;
    accentText: string;
    checkBg: string;
    hoverBorder: string;
    stripBg: string;
  }
> = {
  'sapu-pel': {
    panelBg: 'bg-gradient-to-br from-teal-50 via-emerald-50 to-teal-100/90',
    glowBg: 'bg-teal-300/35',
    selectedBorder: 'border-teal-600',
    selectedBg: 'bg-teal-50/85',
    accentText: 'text-teal-700',
    checkBg: 'bg-teal-600 border-teal-600',
    hoverBorder: 'hover:border-teal-300',
    stripBg: 'bg-teal-600',
  },
  'rapi-rapi': {
    panelBg: 'bg-gradient-to-br from-amber-50 via-orange-50 to-amber-100/90',
    glowBg: 'bg-amber-300/35',
    selectedBorder: 'border-amber-500',
    selectedBg: 'bg-amber-50/85',
    accentText: 'text-amber-700',
    checkBg: 'bg-amber-500 border-amber-500',
    hoverBorder: 'hover:border-amber-300',
    stripBg: 'bg-amber-500',
  },
  'deep-clean': {
    panelBg: 'bg-gradient-to-br from-sky-50 via-cyan-50 to-indigo-100/85',
    glowBg: 'bg-sky-300/35',
    selectedBorder: 'border-sky-600',
    selectedBg: 'bg-sky-50/85',
    accentText: 'text-sky-700',
    checkBg: 'bg-sky-600 border-sky-600',
    hoverBorder: 'hover:border-sky-300',
    stripBg: 'bg-sky-600',
  },
};

const DEFAULT_PACKAGE_VISUAL = PACKAGE_VISUALS['sapu-pel'];

export function BookingFlow({
  packages,
  slots,
  currentUser,
  verifiedPhone,
  isAuthenticated,
  selectedPkgIds: controlledPkgIds,
  onSelectedPkgIdsChange,
  onRequireAuth,
  onOrderCreated,
  onNavigateToOrders,
  onSwitchAccount,
}: BookingFlowProps) {
  const isCustomer = isAuthenticated ?? Boolean(verifiedPhone);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [localPkgIds, setLocalPkgIds] = useState<string[]>([]);
  const selectedPkgIds = controlledPkgIds ?? localPkgIds;
  const setSelectedPkgIds = (updater: string[] | ((prev: string[]) => string[])) => {
    const next = typeof updater === 'function' ? updater(selectedPkgIds) : updater;
    if (onSelectedPkgIdsChange) {
      onSelectedPkgIdsChange(next);
    } else {
      setLocalPkgIds(next);
    }
  };
  const [packageNotice, setPackageNotice] = useState<string | null>(null);

  const uniqueDates = useMemo(() => {
    const set = new Set<string>();
    slots.forEach((s) => set.add(s.date));
    return Array.from(set).sort();
  }, [slots]);

  const { t } = usePreferences();
  const [selectedDate, setSelectedDate] = useState<string>('');
  const [selectedSlotId, setSelectedSlotId] = useState<string>('');
  const [privateZoneNote, setPrivateZoneNote] = useState<string>('');
  const [privateZonePhotos, setPrivateZonePhotos] = useState<string[]>([]);

  const [userName, setUserName] = useState<string>(currentUser?.name || '');
  const [userPhone, setUserPhone] = useState<string>(
    verifiedPhone || currentUser?.phone || '',
  );
  const [address, setAddress] = useState<string>(currentUser?.address || '');

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [confirmedOrder, setConfirmedOrder] = useState<Order | null>(null);

  useEffect(() => {
    if (!selectedDate && uniqueDates.length > 0) {
      setSelectedDate(uniqueDates[0]);
    }
  }, [uniqueDates, selectedDate]);

  useEffect(() => {
    if (currentUser) {
      setUserName(currentUser.name);
      setUserPhone(currentUser.phone);
      setAddress(currentUser.address);
    } else if (verifiedPhone) {
      setUserPhone(verifiedPhone);
    }
  }, [currentUser, verifiedPhone]);

  const selectedPackages = useMemo(
    () => packages.filter((p) => selectedPkgIds.includes(p.id)),
    [packages, selectedPkgIds],
  );

  const totalPrice = useMemo(
    () => selectedPackages.reduce((sum, p) => sum + p.price, 0),
    [selectedPackages],
  );

  const totalDuration = useMemo(
    () => selectedPackages.reduce((sum, p) => sum + p.durationMinutes, 0),
    [selectedPackages],
  );

  const slotsForDate = useMemo(
    () => slots.filter((s) => s.date === selectedDate),
    [slots, selectedDate],
  );

  const selectedSlot = useMemo(
    () => slots.find((s) => s.id === selectedSlotId) || null,
    [slots, selectedSlotId],
  );

  const canSubmitOrder =
    !submitting &&
    Boolean(selectedSlotId) &&
    Boolean(userName.trim()) &&
    Boolean(address.trim());

  const firstName = userName.trim().split(/\s+/)[0] || 'Penghuni Kos';

  const handleTogglePackage = (pkgId: string) => {
    setPackageNotice(null);
    const isSelected = selectedPkgIds.includes(pkgId);

    if (isSelected) {
      setSelectedPkgIds((prev) => prev.filter((id) => id !== pkgId));
      return;
    }

    if (pkgId === 'sapu-pel' && selectedPkgIds.includes('deep-clean')) {
      setPackageNotice(
        'Paket Sapu-Pel sudah termasuk di dalam Deep Clean.',
      );
      return;
    }

    if (pkgId === 'deep-clean' && selectedPkgIds.includes('sapu-pel')) {
      setSelectedPkgIds((prev) => [
        ...prev.filter((id) => id !== 'sapu-pel'),
        'deep-clean',
      ]);
      setPackageNotice(
        'Sapu-Pel otomatis diganti ke Deep Clean karena sudah tercakup.',
      );
      return;
    }

    setSelectedPkgIds((prev) => [...prev, pkgId]);
  };

  const handleAppendSuggestion = (text: string) => {
    setPrivateZoneNote((prev) => {
      const trimmed = prev.trim();
      if (!trimmed) return text;
      if (trimmed.toLowerCase().includes(text.toLowerCase())) return prev;
      return `${trimmed}. ${text}`;
    });
  };

  const handleConfirmBooking = async () => {
    setSubmitError(null);
    if (!selectedSlot) {
      setSubmitError('Pilih slot jadwal terlebih dahulu.');
      return;
    }
    if (!userName.trim() || !address.trim()) {
      setSubmitError('Nama lengkap dan alamat kos wajib diisi.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await apiFetch<{ order: Order; user: UserProfile }>(
        '/api/orders',
        {
          method: 'POST',
          body: JSON.stringify({
            userName: userName.trim(),
            address: address.trim(),
            slotId: selectedSlot.id,
            packageIds: selectedPkgIds,
            privateZoneNote: privateZoneNote.trim(),
            privateZonePhotos,
          }),
        },
      );
      setConfirmedOrder(res.order);
      onOrderCreated(res.order, res.user);
    } catch (err) {
      setSubmitError(
        err instanceof Error ? err.message : 'Gagal membuat pesanan.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetFlow = () => {
    setConfirmedOrder(null);
    setStep(1);
    setSelectedPkgIds([]);
    setSelectedSlotId('');
    setPrivateZoneNote('');
    setPrivateZonePhotos([]);
    setSubmitError(null);
  };

  // Digital Receipt Screen
  if (confirmedOrder) {
    return (
      <motion.section
        initial={{ opacity: 0, y: 18, scale: 0.97 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.34, ease: [0.16, 1, 0.3, 1] }}
        className="max-w-xl mx-auto py-1"
      >
        <div className="card-luminous rounded-3xl overflow-hidden">
          {/* Ticket Header */}
          <div className="relative overflow-hidden brand-gradient px-6 py-6 text-white">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-10 -right-8 w-40 h-40 rounded-full bg-cyan-300/25 blur-2xl"
            />
            <div className="relative flex items-center gap-4">
              <motion.div
                initial={{ scale: 0.5, rotate: -16 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 360, damping: 18 }}
                className="w-13 h-13 rounded-2xl bg-white/18 backdrop-blur-sm border border-white/25 flex items-center justify-center shrink-0"
              >
                <CheckCircle2 className="w-7 h-7 text-amber-300" />
              </motion.div>
              <div className="space-y-0.5 min-w-0">
                <div className="flex items-center gap-2 text-xs text-cyan-100">
                  <span className="font-mono font-bold tracking-wide text-white">
                    {confirmedOrder.orderCode}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="font-semibold text-amber-200">
                    {confirmedOrder.status}
                  </span>
                </div>
                <h2 className="text-xl sm:text-2xl font-extrabold tracking-tight flex items-center gap-2">
                  Pesanan Siap!
                  <Sparkles className="w-4 h-4 text-amber-300 animate-sparkle shrink-0" />
                </h2>
              </div>
            </div>
          </div>

          {/* Perforated Ticket Seam */}
          <div className="relative flex items-center" aria-hidden="true">
            <span className="w-5 h-5 rounded-full bg-[#EEF6F6] -ml-2.5 shrink-0" />
            <div className="flex-1 border-t-2 border-dashed border-slate-200" />
            <span className="w-5 h-5 rounded-full bg-[#EEF6F6] -mr-2.5 shrink-0" />
          </div>

          <div className="p-5 sm:p-7 pt-4 space-y-5">
            <div className="divide-y divide-slate-100 text-sm">
              <div className="py-3.5 flex items-center justify-between gap-3">
                <span className="text-xs text-slate-500">Jadwal</span>
                <span className="font-bold text-slate-900 text-right tabular-nums">
                  {formatIndonesianDate(confirmedOrder.date)} ·{' '}
                  {confirmedOrder.timeLabel} WIB
                </span>
              </div>

              <div className="py-3.5 flex items-center justify-between gap-3">
                <span className="text-xs text-slate-500">Petugas</span>
                <div className="flex items-center gap-2.5">
                  <ResilientImage
                    src={confirmedOrder.cleanerPhotoUrl}
                    alt={confirmedOrder.cleanerName}
                    fallbackType="avatar"
                    className="w-9 h-9 rounded-xl object-cover shrink-0 ring-2 ring-teal-100"
                  />
                  <div className="text-right">
                    <p className="text-xs font-bold text-slate-900">
                      {confirmedOrder.cleanerName}
                    </p>
                    <p className="inline-flex items-center gap-1 text-[11px] font-medium text-[#0F766E]">
                      <ShieldCheck className="w-3 h-3" />
                      KTP Verified
                    </p>
                  </div>
                </div>
              </div>

              <div className="py-3.5 space-y-1">
                <p className="text-xs text-slate-500">Alamat</p>
                <p className="text-xs sm:text-sm font-medium text-slate-900">
                  {confirmedOrder.address}
                </p>
              </div>

              {(confirmedOrder.privateZoneNote ||
                (confirmedOrder.privateZonePhotos &&
                  confirmedOrder.privateZonePhotos.length > 0)) && (
                <div className="py-3.5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <p className="font-bold text-amber-800 inline-flex items-center gap-1.5">
                      <Lock className="w-3.5 h-3.5 text-amber-500" />
                      Zona Privat
                    </p>
                    {confirmedOrder.privateZonePhotos &&
                      confirmedOrder.privateZonePhotos.length > 0 && (
                        <span className="font-mono tabular-nums text-slate-500">
                          {confirmedOrder.privateZonePhotos.length} foto
                        </span>
                      )}
                  </div>
                  {confirmedOrder.privateZoneNote && (
                    <p className="text-xs sm:text-sm text-slate-800">
                      {confirmedOrder.privateZoneNote}
                    </p>
                  )}
                  {confirmedOrder.privateZonePhotos &&
                    confirmedOrder.privateZonePhotos.length > 0 && (
                      <PrivateZonePhotos
                        photos={confirmedOrder.privateZonePhotos}
                        compact
                      />
                    )}
                </div>
              )}

              <div className="py-3.5 space-y-1.5">
                {confirmedOrder.packages.map((pkg) => (
                  <div
                    key={pkg.id}
                    className="flex items-center justify-between text-xs text-slate-600"
                  >
                    <span>Paket {pkg.name}</span>
                    <span className="font-mono tabular-nums text-slate-900 font-medium">
                      {formatRupiah(pkg.price)}
                    </span>
                  </div>
                ))}
                <div className="flex items-center justify-between pt-2.5">
                  <span className="text-sm font-bold text-slate-900">
                    {t.home.payOnSite}
                  </span>
                  <span className="text-xl font-extrabold font-mono tabular-nums brand-text-gradient">
                    {formatRupiah(confirmedOrder.totalPrice)}
                  </span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onNavigateToOrders}
                className="min-h-[48px] px-5 py-2.5 rounded-2xl magic-cta text-white text-sm font-bold cursor-pointer"
              >
                {t.home.viewInProfile}
              </button>
              <button
                type="button"
                onClick={handleResetFlow}
                className="min-h-[48px] px-5 py-2.5 rounded-2xl border border-slate-200 bg-white/80 text-slate-700 text-sm font-semibold hover:bg-white transition-colors cursor-pointer"
              >
                {t.home.orderAgain}
              </button>
            </div>
          </div>
        </div>
      </motion.section>
    );
  }

  return (
    <div className="space-y-5">
      {/* Compact Greeting Row */}
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 truncate flex items-center gap-2">
            <span>
              {isCustomer ? `${t.home.helloUser} ${firstName}` : t.home.helloGuest}
            </span>
            <Sparkles className="w-5 h-5 text-amber-500 animate-sparkle shrink-0" />
          </h1>
          <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-0.5">
            <MapPin className="w-3.5 h-3.5 text-[var(--apjb-mid)] shrink-0" />
            <span className="truncate">
              {isCustomer
                ? address || t.home.setRoomAddress
                : t.home.loginToBook}
            </span>
          </div>
        </div>
        {isCustomer && onSwitchAccount && (
          <button
            type="button"
            onClick={onSwitchAccount}
            className="min-h-[38px] px-3.5 py-1.5 rounded-xl card-luminous text-xs font-semibold text-slate-700 hover:text-[var(--apjb-deep)] whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.home.switchAccount}
          </button>
        )}
      </div>

      {/* Cinema-Grade Visual Hero Card */}
      <motion.section
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
        className="card-luminous rounded-3xl overflow-hidden"
      >
        <div className="relative h-48 sm:h-60 overflow-hidden group">
          <ResilientImage
            src="/src/assets/images/apjb_kos_clean_hero_1795448446147.jpg"
            alt="Kamar kos bersih, rapi, dan terang oleh layanan APJB"
            className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#052929]/90 via-[#052929]/25 to-transparent flex flex-col justify-end p-5 sm:p-7">
            <div className="flex items-end justify-between gap-4">
              <div className="space-y-1">
                <p className="text-[11px] font-semibold tracking-wider uppercase text-cyan-200">
                  {t.home.heroTag}
                </p>
                <h2 className="text-xl sm:text-3xl font-extrabold text-white leading-tight tracking-tight">
                  {t.home.heroTitleLine1}
                  <br className="sm:hidden" /> {t.home.heroTitleLine2}
                </h2>
              </div>
              <div className="text-right shrink-0">
                <span className="block text-[10px] uppercase tracking-wider text-cyan-200/90">
                  {t.home.startFrom}
                </span>
                <span className="font-mono text-sm sm:text-lg font-extrabold text-amber-300 tabular-nums whitespace-nowrap">
                  Rp 20 rb
                </span>
              </div>
            </div>
          </div>
        </div>

        {/* 3 Icon Trust Strip */}
        <div className="grid grid-cols-3 divide-x divide-slate-200/60 bg-white/60 text-center">
          <div className="py-3 px-2 flex flex-col sm:flex-row items-center justify-center gap-1.5">
            <div className="w-6 h-6 rounded-lg bg-[var(--apjb-mid)]/12 text-[var(--apjb-mid)] flex items-center justify-center shrink-0">
              <ShieldCheck className="w-3.5 h-3.5" />
            </div>
            <span className="text-[11px] sm:text-xs font-bold text-slate-800 truncate">
              {t.home.trustKtp}
            </span>
          </div>
          <div className="py-3 px-2 flex flex-col sm:flex-row items-center justify-center gap-1.5">
            <div className="w-6 h-6 rounded-lg bg-amber-500/15 text-amber-600 flex items-center justify-center shrink-0">
              <Lock className="w-3.5 h-3.5" />
            </div>
            <span className="text-[11px] sm:text-xs font-bold text-slate-800 truncate">
              {t.home.trustPrivate}
            </span>
          </div>
          <div className="py-3 px-2 flex flex-col sm:flex-row items-center justify-center gap-1.5">
            <div className="w-6 h-6 rounded-lg bg-sky-500/15 text-sky-600 flex items-center justify-center shrink-0">
              <Camera className="w-3.5 h-3.5" />
            </div>
            <span className="text-[11px] sm:text-xs font-bold text-slate-800 truncate">
              {t.home.trustProof}
            </span>
          </div>
        </div>
      </motion.section>

      {/* Spring Sliding Stepper */}
      <nav aria-label="Langkah pemesanan" className="glass-surface rounded-2xl p-1.5 shadow-sm">
        <div className="grid grid-cols-3 gap-1">
          {[
            { num: 1 as const, label: t.home.stepPackage },
            { num: 2 as const, label: t.home.stepSchedule },
            { num: 3 as const, label: t.home.stepConfirm },
          ].map((item) => {
            const isCurrent = step === item.num;
            const isCompleted = step > item.num;
            const canJump =
              item.num === 1 ||
              !isCustomer ||
              (item.num === 2 && selectedPkgIds.length > 0) ||
              (item.num === 3 &&
                selectedPkgIds.length > 0 &&
                Boolean(selectedSlotId));

            return (
              <button
                key={item.num}
                type="button"
                disabled={!canJump}
                onClick={() => {
                  if (item.num > 1 && !isCustomer) {
                    onRequireAuth?.();
                    return;
                  }
                  if (canJump) setStep(item.num);
                }}
                className={`relative min-h-[42px] px-2.5 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap ${
                  isCurrent
                    ? 'text-white'
                    : isCompleted
                    ? 'text-[var(--apjb-mid)] bg-[var(--apjb-mid)]/10 cursor-pointer'
                    : !isCustomer
                    ? 'text-slate-600 hover:text-slate-900 cursor-pointer'
                    : 'text-slate-400 cursor-not-allowed'
                }`}
              >
                {isCurrent && (
                  <motion.span
                    layoutId="bookingStepPill"
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    className="absolute inset-0 rounded-xl brand-gradient shadow-sm"
                  />
                )}
                <span className="relative z-10 inline-flex items-center gap-1.5 truncate">
                  {isCompleted && <Check className="w-3.5 h-3.5 shrink-0" />}
                  {item.label}
                </span>
              </button>
            );
          })}
        </div>
        {/* Animated Booking Progress Bar */}
        <div className="mt-2 px-1 flex items-center gap-2.5">
          <div className="flex-1 h-1.5 rounded-full bg-slate-200/75 overflow-hidden">
            <motion.div
              initial={false}
              animate={{
                width:
                  step === 1
                    ? selectedPkgIds.length > 0
                      ? '38%'
                      : '18%'
                    : step === 2
                    ? selectedSlotId
                      ? '74%'
                      : '56%'
                    : '100%',
              }}
              transition={{ type: 'spring', stiffness: 280, damping: 28 }}
              className="h-full rounded-full brand-gradient"
            />
          </div>
          <span className="font-mono text-[10px] font-bold tabular-nums text-[var(--apjb-deep)] shrink-0">
            {step === 1
              ? selectedPkgIds.length > 0
                ? '38%'
                : '18%'
              : step === 2
              ? selectedSlotId
                ? '74%'
                : '56%'
              : '100%'}
          </span>
        </div>
      </nav>

      {/* Main Content Grid (Single-Column Touch Flow on Mobile, 2-Column on Desktop) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-8">
          <AnimatePresence mode="wait">
            {/* STEP 1: PILIH PAKET */}
            {step === 1 && (
              <motion.div
                key="step-1"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-3.5"
              >
                <div className="flex items-center justify-between">
                  <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
                    Pilih Paket
                  </h2>
                  {selectedPkgIds.length > 0 && (
                    <span className="text-xs font-bold text-[#0F766E] tabular-nums">
                      {selectedPkgIds.length} dipilih
                    </span>
                  )}
                </div>

                <AnimatePresence>
                  {packageNotice && (
                    <motion.div
                      initial={{ opacity: 0, y: -6 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: -6 }}
                      role="status"
                      className="p-3 rounded-2xl bg-sky-50/90 border border-sky-200 text-xs font-medium text-sky-900"
                    >
                      {packageNotice}
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="space-y-3.5">
                  {packages.map((pkg, idx) => {
                    const isSelected = selectedPkgIds.includes(pkg.id);
                    const isBlockedByDeepClean =
                      pkg.id === 'sapu-pel' &&
                      selectedPkgIds.includes('deep-clean');
                    const theme =
                      PACKAGE_VISUALS[pkg.id] || DEFAULT_PACKAGE_VISUAL;

                    return (
                      <motion.button
                        key={pkg.id}
                        type="button"
                        initial={{ opacity: 0, y: 14 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.28, delay: idx * 0.055 }}
                        whileHover={{ y: isBlockedByDeepClean ? 0 : -2 }}
                        whileTap={{ scale: 0.985 }}
                        onClick={() => handleTogglePackage(pkg.id)}
                        aria-pressed={isSelected}
                        className={`group relative w-full text-left rounded-3xl border overflow-hidden transition-all cursor-pointer ${
                          isSelected
                            ? `${theme.selectedBorder} ${theme.selectedBg} selected-glow`
                            : isBlockedByDeepClean
                            ? 'border-slate-200 bg-slate-50/80 opacity-65'
                            : `card-luminous hover-lift ${theme.hoverBorder}`
                        }`}
                      >
                        {isSelected && (
                          <span
                            aria-hidden="true"
                            className="absolute left-0 top-0 bottom-0 w-1.5 brand-gradient z-10"
                          />
                        )}
                        <div className="flex flex-col sm:flex-row items-stretch">
                          <div
                            className={`relative sm:w-44 min-h-[124px] overflow-hidden ${theme.panelBg} flex items-center justify-center p-4 shrink-0 select-none`}
                          >
                            <div
                              aria-hidden="true"
                              className={`w-32 h-32 rounded-full blur-2xl absolute ${theme.glowBg}`}
                            />
                            <PackageArtwork
                              packageId={pkg.id}
                              isSelected={isSelected}
                            />
                          </div>

                          <div className="flex-1 p-4 sm:p-5 flex flex-col justify-between gap-2.5">
                            <div className="flex items-start justify-between gap-3">
                              <div className="space-y-1 min-w-0">
                                <div className="flex items-center gap-1.5 text-[11px] text-slate-500">
                                  <span
                                    className={`font-bold ${theme.accentText}`}
                                  >
                                    {pkg.kicker}
                                  </span>
                                  <span aria-hidden="true">·</span>
                                  <span className="tabular-nums font-mono">
                                    ~{pkg.durationMinutes} mnt
                                  </span>
                                </div>
                                <h3 className="text-base sm:text-lg font-extrabold text-slate-900">
                                  {pkg.name}
                                </h3>
                              </div>

                              <div className="flex flex-col items-end gap-2 shrink-0">
                                <span className="text-base sm:text-lg font-extrabold font-mono tabular-nums text-slate-900">
                                  {formatRupiah(pkg.price)}
                                </span>
                                <motion.div
                                  animate={{ scale: isSelected ? [1, 1.18, 1] : 1 }}
                                  transition={{ duration: 0.25 }}
                                  className={`w-7 h-7 rounded-full border flex items-center justify-center transition-colors ${
                                    isSelected
                                      ? `${theme.checkBg} text-white shadow-sm`
                                      : 'bg-white border-slate-300 text-transparent'
                                  }`}
                                >
                                  <Check className="w-4 h-4" />
                                </motion.div>
                              </div>
                            </div>

                            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-2.5 border-t border-slate-200/60 text-xs text-slate-600">
                              {pkg.scopeItems.slice(0, 3).map((item, sIdx) => (
                                <li
                                  key={sIdx}
                                  className="flex items-center gap-1.5 truncate"
                                >
                                  <Check
                                    className={`w-3.5 h-3.5 shrink-0 ${theme.accentText}`}
                                  />
                                  <span className="truncate">{item}</span>
                                </li>
                              ))}
                            </ul>

                            {isSelected && (
                              <p
                                className={`inline-flex items-center gap-1 text-xs font-bold ${theme.accentText}`}
                              >
                                <Sparkles className="w-3.5 h-3.5 animate-sparkle" />
                                Terpilih
                              </p>
                            )}
                            {isBlockedByDeepClean && (
                              <p className="text-xs font-medium text-sky-800">
                                Termasuk dalam Deep Clean.
                              </p>
                            )}
                          </div>
                        </div>
                      </motion.button>
                    );
                  })}
                </div>

                {/* Inline Luminous Checkout Card */}
                <div className="card-luminous rounded-3xl p-4 sm:p-5 space-y-3">
                  {!isCustomer && (
                    <div className="px-3.5 py-2 rounded-2xl bg-amber-50/90 border border-amber-200/80 text-xs font-medium text-amber-900">
                      Login dulu untuk menjadwalkan layanan.
                    </div>
                  )}
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-[11px] font-medium text-slate-500">
                        Total · {totalDuration} mnt
                      </p>
                      <p className="text-xl font-extrabold font-mono tabular-nums brand-text-gradient truncate">
                        {formatRupiah(totalPrice)}
                      </p>
                    </div>
                    {isCustomer ? (
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        disabled={selectedPkgIds.length === 0}
                        onClick={() => setStep(2)}
                        className="inline-flex items-center justify-center gap-2 min-h-[48px] px-6 py-2.5 rounded-2xl magic-cta text-white text-sm font-bold disabled:bg-none disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none disabled:cursor-not-allowed whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {t.home.nextSchedule}
                        <ArrowRight className="w-4 h-4" />
                      </motion.button>
                    ) : (
                      <motion.button
                        type="button"
                        whileTap={{ scale: 0.97 }}
                        onClick={() => onRequireAuth?.()}
                        className="inline-flex items-center justify-center gap-2 min-h-[48px] px-5 py-2.5 rounded-2xl magic-cta text-white text-xs sm:text-sm font-bold whitespace-nowrap shrink-0 cursor-pointer"
                      >
                        {t.home.loginToOrder}
                        <ArrowRight className="w-4 h-4" />
                      </motion.button>
                    )}
                  </div>
                </div>
              </motion.div>
            )}

            {/* STEP 2: JADWAL & ZONA PRIVAT */}
            {step === 2 && (
              <motion.div
                key="step-2"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-4"
              >
                <div className="card-luminous rounded-3xl p-4 sm:p-5 space-y-4">
                  <h2 className="text-base font-extrabold text-slate-900">
                    Pilih Jadwal
                  </h2>

                  {/* Horizontal Date Scroller */}
                  {uniqueDates.length === 0 ? (
                    <p className="text-sm text-slate-500">
                      Belum ada slot tersedia.
                    </p>
                  ) : (
                    <div className="flex items-center gap-2.5 overflow-x-auto no-scrollbar snap-x pb-1">
                      {uniqueDates.map((dateStr) => {
                        const info = formatShortDayTab(dateStr);
                        const isActive = selectedDate === dateStr;
                        const availableCount = slots.filter(
                          (s) =>
                            s.date === dateStr &&
                            s.status === 'available' &&
                            s.cleaner?.ktpVerified,
                        ).length;

                        return (
                          <motion.button
                            key={dateStr}
                            type="button"
                            whileTap={{ scale: 0.95 }}
                            onClick={() => setSelectedDate(dateStr)}
                            className={`snap-start min-w-[88px] min-h-[70px] px-3 py-2.5 rounded-2xl border text-center transition-all shrink-0 cursor-pointer ${
                              isActive
                                ? 'border-transparent brand-gradient text-white shadow-md'
                                : 'border-slate-200/80 bg-white/80 text-slate-800 hover:border-[var(--apjb-mid)]'
                            }`}
                          >
                            <div
                              className={`text-[11px] font-medium ${
                                isActive ? 'text-cyan-100' : 'text-slate-500'
                              }`}
                            >
                              {info.weekday}
                            </div>
                            <div className="text-sm font-extrabold tabular-nums">
                              {info.dayNum} {info.monthLabel}
                            </div>
                            <div
                              className={`text-[10px] mt-0.5 tabular-nums font-medium ${
                                isActive ? 'text-amber-200' : 'text-[#0F766E]'
                              }`}
                            >
                              {availableCount} slot
                            </div>
                          </motion.button>
                        );
                      })}
                    </div>
                  )}

                  {/* Slot Chips */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {slotsForDate.map((slot) => {
                      const hasVerifiedCleaner = Boolean(
                        slot.cleaner && slot.cleaner.ktpVerified,
                      );
                      const isAvailable =
                        slot.status === 'available' && hasVerifiedCleaner;
                      const isChosen = selectedSlotId === slot.id;

                      let statusLabel = 'Tersedia';
                      if (slot.status === 'booked') statusLabel = 'Terisi';
                      else if (slot.status === 'closed') statusLabel = 'Tutup';
                      else if (!hasVerifiedCleaner) statusLabel = 'Menunggu';

                      return (
                        <button
                          key={slot.id}
                          type="button"
                          disabled={!isAvailable}
                          onClick={() => isAvailable && setSelectedSlotId(slot.id)}
                          className={`group relative p-3.5 rounded-2xl border text-left transition-all min-h-[64px] flex items-center justify-between gap-2.5 overflow-hidden ${
                            isChosen
                              ? 'selected-glow bg-[var(--apjb-surface)]'
                              : isAvailable
                              ? 'card-luminous hover-lift hover:border-[var(--apjb-mid)]/60 cursor-pointer active:scale-[0.98]'
                              : 'border-slate-200/60 bg-slate-50/70 text-slate-400 cursor-not-allowed'
                          }`}
                        >
                          {isChosen && (
                            <span
                              aria-hidden="true"
                              className="absolute left-0 top-0 bottom-0 w-1 brand-gradient"
                            />
                          )}
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <Clock
                                className={`w-3.5 h-3.5 shrink-0 ${
                                  isAvailable
                                    ? 'text-[var(--apjb-mid)]'
                                    : 'text-slate-400'
                                }`}
                              />
                              <span className="font-mono text-xs sm:text-sm font-bold tabular-nums text-slate-900">
                                {slot.timeLabel}
                              </span>
                            </div>
                            <p className="text-[11px] text-slate-500 pl-5 truncate">
                              {isAvailable && slot.cleaner
                                ? slot.cleaner.name
                                : statusLabel}
                            </p>
                          </div>

                          {isChosen ? (
                            <span className="w-6 h-6 rounded-full brand-gradient text-white flex items-center justify-center shrink-0 shadow-sm">
                              <Check className="w-3.5 h-3.5" />
                            </span>
                          ) : (
                            <span
                              className={`text-xs font-bold shrink-0 ${
                                isAvailable
                                  ? 'text-slate-500 group-hover:text-[var(--apjb-mid)] transition-colors'
                                  : 'text-slate-400'
                              }`}
                            >
                              {statusLabel}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Zona Privat (Warm Sunlit Amber Surface) */}
                <div className="rounded-3xl border border-amber-200/90 bg-gradient-to-br from-amber-50/90 via-white/95 to-orange-50/60 shadow-[0_10px_30px_-18px_rgba(217,119,6,0.22)] p-4 sm:p-5 space-y-3">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-sm flex items-center justify-center shrink-0">
                      <Lock className="w-4 h-4" />
                    </div>
                    <div>
                      <label
                        htmlFor="private-zone-note"
                        className="block text-sm font-extrabold text-slate-900"
                      >
                        Zona Privat
                      </label>
                      <p className="text-xs text-slate-500">
                        Area yang jangan disentuh
                      </p>
                    </div>
                  </div>

                  <textarea
                    id="private-zone-note"
                    rows={2}
                    value={privateZoneNote}
                    onChange={(e) => setPrivateZoneNote(e.target.value)}
                    placeholder="Contoh: Meja kerja & laptop jangan disentuh."
                    className="w-full rounded-2xl border border-amber-200/80 bg-white/90 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-500 focus:bg-white focus:outline-none"
                  />

                  <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5">
                    {PRIVACY_SUGGESTIONS.map((item) => (
                      <button
                        key={item}
                        type="button"
                        onClick={() => handleAppendSuggestion(item)}
                        className="px-3 py-1.5 rounded-xl border border-amber-200 bg-white/85 hover:bg-amber-100/70 text-xs font-semibold text-amber-900 whitespace-nowrap shrink-0 min-h-[36px] cursor-pointer"
                      >
                        + {item}
                      </button>
                    ))}
                  </div>

                  {/* Foto Barang / Area Zona Privat (Unlimited) */}
                  <div className="pt-3 border-t border-amber-200/60 space-y-2">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-bold text-slate-800">
                        <Camera className="w-3.5 h-3.5 text-amber-600" />
                        Foto Barang Privat
                      </span>
                      <span className="font-mono tabular-nums text-slate-500">
                        {privateZonePhotos.length} foto
                      </span>
                    </div>
                    <PrivateZonePhotos
                      photos={privateZonePhotos}
                      editable
                      onAddPhotos={(urls) =>
                        setPrivateZonePhotos((prev) => [...prev, ...urls])
                      }
                      onRemovePhoto={(idx) =>
                        setPrivateZonePhotos((prev) =>
                          prev.filter((_, i) => i !== idx),
                        )
                      }
                    />
                  </div>
                </div>

                {/* Step 2 Navigation Bar */}
                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(1)}
                    className="min-h-[48px] px-4 rounded-2xl card-luminous text-slate-700 text-sm font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Paket
                  </button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    disabled={!selectedSlotId}
                    onClick={() => setStep(3)}
                    className="flex-1 min-h-[48px] px-5 rounded-2xl magic-cta text-white text-sm font-bold inline-flex items-center justify-center gap-2 disabled:bg-none disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none disabled:cursor-not-allowed cursor-pointer"
                  >
                    Konfirmasi
                    <ArrowRight className="w-4 h-4" />
                  </motion.button>
                </div>
              </motion.div>
            )}

            {/* STEP 3: PETUGAS & KONFIRMASI */}
            {step === 3 && (
              <motion.div
                key="step-3"
                initial={{ opacity: 0, y: 12 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -10 }}
                transition={{ duration: 0.24, ease: [0.16, 1, 0.3, 1] }}
                className="space-y-4"
              >
                {/* Petugas Spotlight */}
                <div className="card-luminous rounded-3xl p-4 sm:p-5 space-y-3">
                  <h2 className="text-sm font-extrabold text-slate-900">
                    Petugas
                  </h2>

                  {selectedSlot?.cleaner ? (
                    <div className="flex items-center gap-3.5 p-3.5 rounded-2xl bg-gradient-to-r from-teal-50/90 to-cyan-50/70 border border-teal-100">
                      <ResilientImage
                        src={selectedSlot.cleaner.photoUrl}
                        alt={selectedSlot.cleaner.name}
                        fallbackType="avatar"
                        className="w-16 h-16 rounded-2xl object-cover shrink-0 ring-2 ring-white shadow-sm"
                      />
                      <div className="min-w-0 space-y-0.5">
                        <h3 className="text-base font-extrabold text-slate-900 truncate">
                          {selectedSlot.cleaner.name}
                        </h3>
                        <p className="inline-flex items-center gap-1 text-xs font-bold text-[#0F766E]">
                          <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                          KTP Verified
                        </p>
                        <p className="text-xs text-slate-500 truncate">
                          {selectedSlot.cleaner.cityArea}
                        </p>
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-amber-700">
                      Slot belum memiliki petugas.
                    </p>
                  )}
                </div>

                {/* Data Pemesan */}
                <div className="card-luminous rounded-3xl p-4 sm:p-5 space-y-3.5">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-extrabold text-slate-900">
                      Data Pemesan
                    </h3>
                    <span className="text-[11px] font-semibold text-[#0F766E]">
                      Dari profil
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div className="space-y-1">
                      <label
                        htmlFor="booking-name"
                        className="block text-xs font-medium text-slate-600"
                      >
                        Nama
                      </label>
                      <div className="relative">
                        <UserRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                        <input
                          id="booking-name"
                          type="text"
                          value={userName}
                          onChange={(e) => setUserName(e.target.value)}
                          className="w-full min-h-[44px] pl-10 pr-3.5 rounded-2xl border border-slate-200 bg-white/90 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="booking-phone-locked"
                        className="block text-xs font-medium text-slate-600"
                      >
                        WhatsApp
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                        <input
                          id="booking-phone-locked"
                          type="tel"
                          readOnly
                          value={userPhone}
                          className="w-full min-h-[44px] pl-10 pr-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/80 font-mono text-sm text-slate-600"
                        />
                      </div>
                    </div>
                  </div>

                  {currentUser?.email && (
                    <div className="space-y-1">
                      <label
                        htmlFor="booking-email-locked"
                        className="block text-xs font-medium text-slate-600"
                      >
                        Email
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                        <input
                          id="booking-email-locked"
                          type="email"
                          readOnly
                          value={currentUser.email}
                          className="w-full min-h-[44px] pl-10 pr-3.5 rounded-2xl border border-slate-200/80 bg-slate-50/80 text-sm text-slate-600"
                        />
                      </div>
                    </div>
                  )}

                  <div className="space-y-1">
                    <label
                      htmlFor="booking-address"
                      className="block text-xs font-medium text-slate-600"
                    >
                      Alamat Kos
                    </label>
                    <div className="relative">
                      <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                      <textarea
                        id="booking-address"
                        rows={2}
                        value={address}
                        onChange={(e) => setAddress(e.target.value)}
                        className="w-full pl-10 pr-3.5 py-2.5 rounded-2xl border border-slate-200 bg-white/90 text-sm text-slate-900 focus:border-teal-600 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                {/* Ringkasan Zona Privat */}
                {(privateZoneNote.trim() || privateZonePhotos.length > 0) && (
                  <div className="rounded-3xl border border-amber-200/80 bg-gradient-to-br from-amber-50/85 to-white p-4 sm:p-5 space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="inline-flex items-center gap-1.5 font-extrabold text-slate-900">
                        <Lock className="w-3.5 h-3.5 text-amber-600" />
                        Zona Privat
                      </span>
                      <span className="font-mono tabular-nums text-slate-500">
                        {privateZonePhotos.length} foto
                      </span>
                    </div>
                    {privateZoneNote.trim() && (
                      <p className="text-xs sm:text-sm text-slate-700 bg-white/80 rounded-xl px-3.5 py-2 border border-amber-100">
                        {privateZoneNote.trim()}
                      </p>
                    )}
                    {privateZonePhotos.length > 0 && (
                      <PrivateZonePhotos photos={privateZonePhotos} compact />
                    )}
                  </div>
                )}

                {/* Bayar di Tempat Bar */}
                <div className="card-luminous rounded-2xl p-4 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-xs font-bold text-slate-900">
                      Bayar di Tempat
                    </p>
                    <p className="text-[11px] text-slate-500">
                      Setelah selesai
                    </p>
                  </div>
                  <span className="text-xl font-extrabold font-mono tabular-nums brand-text-gradient">
                    {formatRupiah(totalPrice)}
                  </span>
                </div>

                {submitError && (
                  <div
                    role="alert"
                    className="p-3.5 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-800"
                  >
                    {submitError}
                  </div>
                )}

                <div className="flex items-center gap-3">
                  <button
                    type="button"
                    onClick={() => setStep(2)}
                    className="min-h-[48px] px-4 rounded-2xl card-luminous text-slate-700 text-sm font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Jadwal
                  </button>
                  <motion.button
                    type="button"
                    whileTap={{ scale: 0.98 }}
                    disabled={!canSubmitOrder}
                    onClick={handleConfirmBooking}
                    className="flex-1 min-h-[48px] px-5 rounded-2xl magic-cta text-white text-sm font-bold disabled:bg-none disabled:bg-slate-200 disabled:text-slate-400 disabled:shadow-none disabled:cursor-not-allowed cursor-pointer"
                  >
                    {submitting ? 'Memproses...' : 'Pesan Sekarang'}
                  </motion.button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Desktop Summary Card */}
        <aside className="hidden lg:block lg:col-span-4 lg:sticky lg:top-6">
          <div className="card-luminous rounded-3xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200/70 pb-3">
              <h3 className="text-sm font-extrabold text-slate-900">Ringkasan</h3>
              {totalDuration > 0 && (
                <span className="text-xs font-mono font-bold text-[#0F766E] tabular-nums">
                  ~{totalDuration} mnt
                </span>
              )}
            </div>

            {selectedPackages.length === 0 ? (
              <p className="text-xs text-slate-400 py-2">
                Belum ada paket dipilih.
              </p>
            ) : (
              <div className="space-y-2">
                {selectedPackages.map((pkg) => (
                  <div
                    key={pkg.id}
                    className="flex items-center justify-between text-xs"
                  >
                    <span className="text-slate-700 font-semibold">
                      {pkg.name}
                    </span>
                    <span className="font-mono tabular-nums font-bold text-slate-900">
                      {formatRupiah(pkg.price)}
                    </span>
                  </div>
                ))}
              </div>
            )}

            {selectedSlot && (
              <div className="pt-3 border-t border-slate-200/70 space-y-1 text-xs">
                <div className="flex items-center gap-2 text-slate-800 font-medium">
                  <CalendarDays className="w-3.5 h-3.5 text-[#0F766E]" />
                  <span>{formatIndonesianDate(selectedSlot.date)}</span>
                </div>
                <div className="flex items-center gap-2 text-slate-700 font-mono tabular-nums">
                  <Clock className="w-3.5 h-3.5 text-[#0F766E]" />
                  <span>{selectedSlot.timeLabel} WIB</span>
                </div>
              </div>
            )}

            {selectedSlot?.cleaner && (
              <div className="pt-3 border-t border-slate-200/70 flex items-center gap-2.5">
                <ResilientImage
                  src={selectedSlot.cleaner.photoUrl}
                  alt={selectedSlot.cleaner.name}
                  fallbackType="avatar"
                  className="w-9 h-9 rounded-xl object-cover shrink-0 ring-2 ring-teal-100"
                />
                <div className="min-w-0">
                  <p className="text-xs font-bold text-slate-900 truncate">
                    {selectedSlot.cleaner.name}
                  </p>
                  <p className="text-[11px] font-medium text-[#0F766E]">KTP Verified</p>
                </div>
              </div>
            )}

            <div className="pt-3 border-t border-slate-200/70 flex items-baseline justify-between">
              <span className="text-xs font-bold text-slate-600">Total</span>
              <span className="text-xl font-extrabold font-mono tabular-nums brand-text-gradient">
                {formatRupiah(totalPrice)}
              </span>
            </div>

            {!isCustomer && onRequireAuth && (
              <button
                type="button"
                onClick={onRequireAuth}
                className="w-full min-h-[46px] px-4 py-2 rounded-2xl magic-cta text-white text-xs font-bold cursor-pointer"
              >
                Daftar / Masuk
              </button>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
