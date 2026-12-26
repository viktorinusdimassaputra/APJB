import { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  CalendarDays,
  Check,
  CheckCircle2,
  ClipboardCopy,
  Clock,
  Lock,
  LogOut,
  PackageCheck,
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
  UserCheck,
  Wrench,
} from 'lucide-react';
import type {
  Cleaner,
  Order,
  OrderStatus,
  ScheduleSlotWithCleaner,
  ServicePackage,
} from '../types.ts';
import { apiFetch, formatIndonesianDate, formatRupiah } from '../lib/format.ts';
import { usePreferences } from '../contexts/PreferencesContext.tsx';
import { PackageArtwork } from './PackageArtwork.tsx';
import { ResilientImage } from './ResilientImage.tsx';
import { TimeRangePicker } from './TimeRangePicker.tsx';
import { PrivateZonePhotos } from './PrivateZonePhotos.tsx';

interface AdminPanelProps {
  packages: ServicePackage[];
  slots: ScheduleSlotWithCleaner[];
  adminEmail?: string | null;
  onLogoutAdmin?: () => void;
  onDataChanged: () => void;
}

type AdminTab = 'orders' | 'slots' | 'cleaners' | 'packages';

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });
}

function StatusLabel({ status }: { status: OrderStatus }) {
  if (status === 'Selesai') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F5C5C] whitespace-nowrap shrink-0">
        <CheckCircle2 className="w-3.5 h-3.5" />
        Selesai
      </span>
    );
  }
  if (status === 'Sedang Dikerjakan') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 whitespace-nowrap shrink-0">
        <Wrench className="w-3.5 h-3.5" />
        Dikerjakan
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 whitespace-nowrap shrink-0">
      <Clock className="w-3.5 h-3.5" />
      Terjadwal
    </span>
  );
}

export function AdminPanel({
  packages,
  slots,
  adminEmail,
  onLogoutAdmin,
  onDataChanged,
}: AdminPanelProps) {
  const { t } = usePreferences();
  const [activeTab, setActiveTab] = useState<AdminTab>('orders');
  const [orders, setOrders] = useState<Order[]>([]);
  const [cleaners, setCleaners] = useState<Cleaner[]>([]);
  const [loading, setLoading] = useState(true);
  const [banner, setBanner] = useState<{ type: 'ok' | 'err'; text: string } | null>(
    null,
  );

  // Orders filter & selection
  const [orderFilter, setOrderFilter] = useState<'Semua' | OrderStatus>('Semua');
  const [orderQuery, setOrderQuery] = useState('');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [statusSaving, setStatusSaving] = useState<OrderStatus | null>(null);
  const [statusFeedback, setStatusFeedback] = useState<{
    orderId: string;
    type: 'ok' | 'err';
    text: string;
  } | null>(null);
  const [confirmDeleteOrderId, setConfirmDeleteOrderId] = useState<string | null>(
    null,
  );
  const [deletingOrderId, setDeletingOrderId] = useState<string | null>(null);

  // New slot form
  const [newSlotDate, setNewSlotDate] = useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 1);
    return d.toISOString().slice(0, 10);
  });
  const [newSlotTime, setNewSlotTime] = useState('10:00 - 11:30');
  const [newSlotCleanerId, setNewSlotCleanerId] = useState('');

  // New cleaner form
  const [newCleanerName, setNewCleanerName] = useState('');
  const [newCleanerArea, setNewCleanerArea] = useState('');
  const [newCleanerKtpMasked, setNewCleanerKtpMasked] = useState('3573••••••••0099');

  // Package edit state
  const [editingPkgId, setEditingPkgId] = useState<string | null>(null);
  const [pkgDraftName, setPkgDraftName] = useState('');
  const [pkgDraftKicker, setPkgDraftKicker] = useState('');
  const [pkgDraftPrice, setPkgDraftPrice] = useState('');
  const [pkgDraftDuration, setPkgDraftDuration] = useState('');
  const [pkgDraftDesc, setPkgDraftDesc] = useState('');
  const [pkgDraftScopeText, setPkgDraftScopeText] = useState('');

  const loadAdminData = async () => {
    setLoading(true);
    try {
      const [ordRes, clnRes] = await Promise.all([
        apiFetch<{ orders: Order[] }>('/api/admin/orders'),
        apiFetch<{ cleaners: Cleaner[] }>('/api/admin/cleaners'),
      ]);
      setOrders(ordRes.orders);
      setCleaners(clnRes.cleaners);
      if (ordRes.orders.length > 0) {
        setSelectedOrderId((prev) =>
          prev && ordRes.orders.some((o) => o.id === prev)
            ? prev
            : ordRes.orders[0].id,
        );
      }
    } catch (err) {
      setBanner({
        type: 'err',
        text: err instanceof Error ? err.message : 'Gagal memuat data admin.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdminData();
  }, []);

  const showToast = (type: 'ok' | 'err', text: string) => {
    setBanner({ type, text });
  };

  const filteredOrders = useMemo(() => {
    const q = orderQuery.trim().toLowerCase();
    return orders.filter((o) => {
      if (orderFilter !== 'Semua' && o.status !== orderFilter) return false;
      if (!q) return true;
      return (
        o.orderCode.toLowerCase().includes(q) ||
        o.userName.toLowerCase().includes(q) ||
        o.cleanerName.toLowerCase().includes(q)
      );
    });
  }, [orders, orderFilter, orderQuery]);

  const selectedOrder =
    orders.find((o) => o.id === selectedOrderId) || filteredOrders[0] || null;

  const verifiedCleaners = useMemo(
    () => cleaners.filter((c) => c.ktpVerified),
    [cleaners],
  );

  const metrics = useMemo(() => {
    const inProgress = orders.filter((o) => o.status === 'Sedang Dikerjakan').length;
    const completed = orders.filter((o) => o.status === 'Selesai').length;
    const scheduled = orders.filter((o) => o.status === 'Terjadwal').length;
    const availableSlots = slots.filter((s) => s.status === 'available').length;
    return { inProgress, completed, scheduled, availableSlots };
  }, [orders, slots]);

  // --- Order Actions ---
  const handleForwardPrivateNote = async (orderId: string) => {
    try {
      const res = await apiFetch<{ order: Order }>(
        `/api/admin/orders/${orderId}/forward-note`,
        { method: 'PATCH' },
      );
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? res.order : o)),
      );
      showToast('ok', 'Catatan zona privat ditandai sudah diteruskan.');
    } catch (err) {
      showToast(
        'err',
        err instanceof Error ? err.message : 'Gagal menandai catatan.',
      );
    }
  };

  const handleCopyBrief = async (order: Order) => {
    const brief = [
      `[TUGAS APJB - ${order.orderCode}]`,
      `Petugas: ${order.cleanerName}`,
      `Jadwal: ${formatIndonesianDate(order.date)} (${order.timeLabel} WIB)`,
      `Pemesan: ${order.userName} (${order.userPhone})`,
      `Alamat: ${order.address}`,
      `Paket: ${order.packages.map((p) => p.name).join(' + ')}`,
      `Total (Bayar di tempat): ${formatRupiah(order.totalPrice)}`,
      `ZONA PRIVAT: ${order.privateZoneNote || 'Tidak ada catatan khusus'}${
        order.privateZonePhotos && order.privateZonePhotos.length > 0
          ? ` (${order.privateZonePhotos.length} foto barang privat terlampir di panel)`
          : ''
      }`,
    ].join('\n');

    try {
      await navigator.clipboard.writeText(brief);
      showToast('ok', 'Brief tugas disalin ke clipboard.');
    } catch {
      showToast('err', 'Tidak dapat menyalin otomatis di browser ini.');
    }
  };

  const handleUploadPhoto = async (
    orderId: string,
    type: 'before' | 'after',
    dataUrl: string,
  ) => {
    try {
      const res = await apiFetch<{ order: Order }>(
        `/api/admin/orders/${orderId}/photos`,
        {
          method: 'POST',
          body: JSON.stringify({ type, dataUrl }),
        },
      );
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? res.order : o)),
      );
      showToast(
        'ok',
        `Foto ${type === 'before' ? 'Sebelum' : 'Sesudah'} diunggah.`,
      );
    } catch (err) {
      showToast(
        'err',
        err instanceof Error ? err.message : 'Gagal mengunggah foto.',
      );
    }
  };

  const handleRemovePhoto = async (
    orderId: string,
    type: 'before' | 'after',
    index: number,
  ) => {
    try {
      const res = await apiFetch<{ order: Order }>(
        `/api/admin/orders/${orderId}/photos`,
        {
          method: 'DELETE',
          body: JSON.stringify({ type, index }),
        },
      );
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? res.order : o)),
      );
    } catch (err) {
      showToast(
        'err',
        err instanceof Error ? err.message : 'Gagal menghapus foto.',
      );
    }
  };

  const handleChangeOrderStatus = async (orderId: string, status: OrderStatus) => {
    setStatusSaving(status);
    setStatusFeedback(null);
    try {
      const res = await apiFetch<{ order: Order }>(
        `/api/admin/orders/${orderId}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status }),
        },
      );
      setOrders((prev) =>
        prev.map((o) => (o.id === orderId ? res.order : o)),
      );
      setStatusFeedback({
        orderId,
        type: 'ok',
        text: `Status: ${res.order.status}`,
      });
      if (res.order.status !== 'Selesai') {
        setConfirmDeleteOrderId(null);
      }
      showToast('ok', `Status pesanan diubah ke "${res.order.status}".`);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengubah status.';
      setStatusFeedback({
        orderId,
        type: 'err',
        text: msg,
      });
      showToast('err', msg);
    } finally {
      setStatusSaving(null);
    }
  };

  const handleDeleteCompletedOrder = async (order: Order) => {
    setDeletingOrderId(order.id);
    try {
      await apiFetch<{ ok: boolean; deletedId: string }>(
        `/api/admin/orders/${order.id}`,
        { method: 'DELETE' },
      );
      setOrders((prev) => {
        const remaining = prev.filter((o) => o.id !== order.id);
        setSelectedOrderId((curr) =>
          curr === order.id ? remaining[0]?.id ?? null : curr,
        );
        return remaining;
      });
      setConfirmDeleteOrderId(null);
      setStatusFeedback(null);
      showToast('ok', `Pesanan ${order.orderCode} dihapus.`);
    } catch (err) {
      showToast(
        'err',
        err instanceof Error ? err.message : 'Gagal menghapus pesanan.',
      );
    } finally {
      setDeletingOrderId(null);
    }
  };

  // --- Slot Actions ---
  const handleAddSlot = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch('/api/admin/slots', {
        method: 'POST',
        body: JSON.stringify({
          date: newSlotDate,
          timeLabel: newSlotTime,
          cleanerId: newSlotCleanerId || null,
        }),
      });
      onDataChanged();
      showToast('ok', 'Slot jadwal baru ditambahkan.');
    } catch (err) {
      showToast(
        'err',
        err instanceof Error ? err.message : 'Gagal menambahkan slot.',
      );
    }
  };

  const handleUpdateSlot = async (
    slotId: string,
    payload: { status?: 'available' | 'closed'; cleanerId?: string | null },
  ) => {
    try {
      await apiFetch(`/api/admin/slots/${slotId}`, {
        method: 'PATCH',
        body: JSON.stringify(payload),
      });
      onDataChanged();
      showToast('ok', 'Slot jadwal diperbarui.');
    } catch (err) {
      showToast(
        'err',
        err instanceof Error ? err.message : 'Gagal memperbarui slot.',
      );
    }
  };

  // --- Cleaner KTP Verification Actions ---
  const handleToggleVerifyKtp = async (cleanerId: string, nextVerified: boolean) => {
    try {
      const res = await apiFetch<{ cleaner: Cleaner }>(
        `/api/admin/cleaners/${cleanerId}/verify-ktp`,
        {
          method: 'PATCH',
          body: JSON.stringify({ verified: nextVerified }),
        },
      );
      setCleaners((prev) =>
        prev.map((c) => (c.id === cleanerId ? res.cleaner : c)),
      );
      onDataChanged();
      showToast(
        'ok',
        nextVerified
          ? `${res.cleaner.name} terverifikasi KTP.`
          : `Verifikasi KTP ${res.cleaner.name} dicabut.`,
      );
    } catch (err) {
      showToast(
        'err',
        err instanceof Error ? err.message : 'Gagal memperbarui verifikasi KTP.',
      );
    }
  };

  const handleAddCleaner = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await apiFetch<{ cleaner: Cleaner }>('/api/admin/cleaners', {
        method: 'POST',
        body: JSON.stringify({
          name: newCleanerName,
          cityArea: newCleanerArea,
          ktpNumberMasked: newCleanerKtpMasked,
        }),
      });
      setCleaners((prev) => [...prev, res.cleaner]);
      setNewCleanerName('');
      setNewCleanerArea('');
      showToast('ok', `${res.cleaner.name} ditambahkan.`);
    } catch (err) {
      showToast(
        'err',
        err instanceof Error ? err.message : 'Gagal menambah petugas.',
      );
    }
  };

  // --- Package Edit Actions ---
  const startEditPackage = (pkg: ServicePackage) => {
    setEditingPkgId(pkg.id);
    setPkgDraftName(pkg.name);
    setPkgDraftKicker(pkg.kicker);
    setPkgDraftPrice(String(pkg.price));
    setPkgDraftDuration(String(pkg.durationMinutes));
    setPkgDraftDesc(pkg.description);
    setPkgDraftScopeText(pkg.scopeItems.join('\n'));
  };

  const handleSavePackage = async (pkgId: string) => {
    try {
      await apiFetch(`/api/admin/packages/${pkgId}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name: pkgDraftName,
          kicker: pkgDraftKicker,
          price: Number(pkgDraftPrice),
          durationMinutes: Number(pkgDraftDuration),
          description: pkgDraftDesc,
          scopeItems: pkgDraftScopeText
            .split('\n')
            .map((s) => s.trim())
            .filter(Boolean),
        }),
      });
      setEditingPkgId(null);
      onDataChanged();
      showToast('ok', 'Paket & harga diperbarui.');
    } catch (err) {
      showToast(
        'err',
        err instanceof Error ? err.message : 'Gagal menyimpan paket.',
      );
    }
  };

  const navItems: {
    id: AdminTab;
    label: string;
    icon: typeof PackageCheck;
    count: number;
  }[] = [
    { id: 'orders', label: t.admin.orders, icon: ClipboardCopy, count: orders.length },
    { id: 'slots', label: t.admin.schedule, icon: CalendarDays, count: slots.length },
    { id: 'cleaners', label: t.admin.cleaners, icon: UserCheck, count: cleaners.length },
    { id: 'packages', label: t.admin.packages, icon: PackageCheck, count: packages.length },
  ];

  return (
    <div className="space-y-5">
      {/* Compact Workspace Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-baseline gap-2.5 min-w-0">
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900">
            {t.admin.title}
          </h1>
          {adminEmail && (
            <span className="text-xs text-slate-500 truncate">· {adminEmail}</span>
          )}
        </div>

        {onLogoutAdmin && (
          <button
            type="button"
            onClick={onLogoutAdmin}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl card-luminous text-slate-700 text-xs font-semibold hover:text-red-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" />
            {t.admin.logout}
          </button>
        )}
      </div>

      {/* 4-Column Luminous KPI Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="card-luminous hover-lift rounded-2xl p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium text-slate-500">Pesanan</p>
            <p className="mt-1 text-2xl font-extrabold font-mono tabular-nums text-slate-900">
              {orders.length}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl brand-gradient text-white shadow-sm flex items-center justify-center shrink-0">
            <ClipboardCopy className="w-[18px] h-[18px]" />
          </div>
        </div>

        <div className="card-luminous hover-lift rounded-2xl p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium text-slate-500">Aktif</p>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold font-mono tabular-nums text-amber-600">
                {metrics.inProgress}
              </span>
              <span className="text-xs text-slate-400 tabular-nums">
                · {metrics.scheduled} antre
              </span>
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-amber-500 to-orange-500 text-white shadow-sm flex items-center justify-center shrink-0">
            <Wrench className="w-[18px] h-[18px]" />
          </div>
        </div>

        <div className="card-luminous hover-lift rounded-2xl p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium text-slate-500">Slot</p>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold font-mono tabular-nums text-slate-900">
                {metrics.availableSlots}
              </span>
              <span className="text-xs text-slate-400 tabular-nums">
                / {slots.length}
              </span>
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-sky-500 to-cyan-600 text-white shadow-sm flex items-center justify-center shrink-0">
            <CalendarDays className="w-[18px] h-[18px]" />
          </div>
        </div>

        <div className="card-luminous hover-lift rounded-2xl p-4 flex items-center justify-between gap-3">
          <div>
            <p className="text-[11px] font-medium text-slate-500">Petugas</p>
            <div className="mt-1 flex items-baseline gap-1.5">
              <span className="text-2xl font-extrabold font-mono tabular-nums text-[#0A4E4E]">
                {verifiedCleaners.length}
              </span>
              <span className="text-xs text-slate-400 tabular-nums">
                / {cleaners.length}
              </span>
            </div>
          </div>
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-white shadow-sm flex items-center justify-center shrink-0">
            <ShieldCheck className="w-[18px] h-[18px]" />
          </div>
        </div>
      </div>

      {/* Horizontal Navigation & Toast */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div
          role="tablist"
          aria-label="Menu Admin"
          className="inline-flex items-center gap-1 p-1 glass-surface rounded-2xl overflow-x-auto no-scrollbar max-w-full shadow-sm"
        >
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                role="tab"
                aria-selected={isActive}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`relative inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isActive
                    ? 'text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="adminTabPill"
                    transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                    className="absolute inset-0 rounded-xl brand-gradient shadow-sm"
                  />
                )}
                <Icon className="relative z-10 w-4 h-4 shrink-0" />
                <span className="relative z-10">{item.label}</span>
                <span
                  className={`relative z-10 font-mono text-xs tabular-nums ${
                    isActive ? 'text-cyan-100' : 'text-slate-400'
                  }`}
                >
                  {item.count}
                </span>
              </button>
            );
          })}
        </div>

        {banner && (
          <div
            role="status"
            className={`flex items-center gap-3 px-3.5 py-2 rounded-xl border text-xs font-medium shadow-sm ${
              banner.type === 'ok'
                ? 'bg-teal-50/90 border-teal-200 text-[#0A4E4E]'
                : 'bg-red-50/90 border-red-200 text-red-800'
            }`}
          >
            <span>{banner.text}</span>
            <button
              type="button"
              onClick={() => setBanner(null)}
              className="underline shrink-0 cursor-pointer"
            >
              Tutup
            </button>
          </div>
        )}
      </div>

      {/* TAB 1: PESANAN */}
      {activeTab === 'orders' && (
        <div className="space-y-4">
          {/* Filter + Search Bar */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="inline-flex items-center gap-1 p-1 glass-surface rounded-2xl overflow-x-auto no-scrollbar max-w-full">
              {(
                ['Semua', 'Terjadwal', 'Sedang Dikerjakan', 'Selesai'] as const
              ).map((st) => {
                const isActive = orderFilter === st;
                return (
                  <button
                    key={st}
                    type="button"
                    onClick={() => setOrderFilter(st)}
                    className={`relative min-h-[36px] px-3.5 py-1.5 text-xs font-semibold rounded-xl transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'text-[#0A4E4E]'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="adminOrderFilterPill"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-0 bg-white rounded-xl shadow-sm"
                      />
                    )}
                    <span className="relative z-10">
                      {st === 'Sedang Dikerjakan' ? 'Dikerjakan' : st}
                    </span>
                  </button>
                );
              })}
            </div>

            <div className="relative w-full sm:w-64">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={orderQuery}
                onChange={(e) => setOrderQuery(e.target.value)}
                placeholder={t.admin.searchPlaceholder}
                aria-label={t.admin.searchPlaceholder}
                className="w-full min-h-[40px] pl-9 pr-3 rounded-2xl border border-white/80 bg-white/85 backdrop-blur-sm shadow-sm text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/25 focus:border-teal-600"
              />
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
              <div className="lg:col-span-5 h-72 rounded-3xl card-luminous animate-pulse" />
              <div className="lg:col-span-7 h-72 rounded-3xl card-luminous animate-pulse" />
            </div>
          ) : filteredOrders.length === 0 ? (
            <div className="card-luminous rounded-3xl p-10 text-center space-y-2">
              <p className="text-sm font-bold text-slate-700">
                Tidak ada pesanan
              </p>
              {(orderFilter !== 'Semua' || orderQuery) && (
                <button
                  type="button"
                  onClick={() => {
                    setOrderFilter('Semua');
                    setOrderQuery('');
                  }}
                  className="text-xs font-semibold text-[#0F766E] hover:underline cursor-pointer"
                >
                  Reset filter
                </button>
              )}
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              {/* Compact Order Queue */}
              <div className="lg:col-span-5 card-luminous rounded-3xl overflow-hidden divide-y divide-slate-200/60">
                {filteredOrders.map((ord) => {
                  const isSel = selectedOrder?.id === ord.id;
                  return (
                    <button
                      key={ord.id}
                      type="button"
                      onClick={() => {
                        setSelectedOrderId(ord.id);
                        setConfirmDeleteOrderId(null);
                      }}
                      className={`w-full text-left px-4 py-3.5 transition-colors space-y-1.5 cursor-pointer ${
                        isSel
                          ? 'bg-gradient-to-r from-teal-50/90 to-cyan-50/60 border-l-4 border-l-[#0F766E]'
                          : 'hover:bg-white/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2 min-w-0">
                          <span className="font-mono text-xs font-bold text-[#0A4E4E] shrink-0">
                            {ord.orderCode}
                          </span>
                          <span aria-hidden="true" className="text-slate-300">
                            ·
                          </span>
                          <span className="text-sm font-bold text-slate-900 truncate">
                            {ord.userName}
                          </span>
                        </div>
                        <StatusLabel status={ord.status} />
                      </div>

                      <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                        <span className="truncate">
                          {ord.packages.map((p) => p.name).join(' + ')} ·{' '}
                          {formatIndonesianDate(ord.date)}
                        </span>
                        <span className="font-mono font-semibold tabular-nums text-slate-900 shrink-0">
                          {formatRupiah(ord.totalPrice)}
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Order Inspector */}
              {selectedOrder && (
                <div className="lg:col-span-7 card-luminous rounded-3xl divide-y divide-slate-200/60 overflow-hidden">
                  {/* Section 1: Summary & Status Actions */}
                  <div className="p-5 space-y-4">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2 text-xs text-slate-500">
                          <span className="font-mono font-semibold text-[#0F5C5C]">
                            {selectedOrder.orderCode}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono">{selectedOrder.userPhone}</span>
                        </div>
                        <h2 className="text-lg font-bold text-slate-900">
                          {selectedOrder.userName}
                        </h2>
                        <p className="text-xs text-slate-500">
                          {selectedOrder.address}
                        </p>
                      </div>

                      <div className="text-right shrink-0">
                        <p className="text-xs text-slate-400">Total</p>
                        <p className="text-xl font-bold font-mono tabular-nums text-slate-900">
                          {formatRupiah(selectedOrder.totalPrice)}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600">
                      <span>
                        <strong className="font-semibold text-slate-900">
                          {formatIndonesianDate(selectedOrder.date)}
                        </strong>{' '}
                        ({selectedOrder.timeLabel})
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <ShieldCheck className="w-3.5 h-3.5 text-[#0F5C5C]" />
                        <strong className="font-semibold text-slate-900">
                          {selectedOrder.cleanerName}
                        </strong>
                      </span>
                      <span aria-hidden="true" className="text-slate-300">
                        ·
                      </span>
                      <span>
                        {selectedOrder.packages.map((p) => p.name).join(' + ')}
                      </span>
                    </div>
                  </div>

                  {/* Section 2: Zona Privat */}
                  <div className="p-5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs">
                        <Lock className="w-3.5 h-3.5 text-[#0F5C5C]" />
                        <span className="font-bold text-slate-900">
                          Zona Privat
                        </span>
                        <span aria-hidden="true" className="text-slate-300">
                          ·
                        </span>
                        <span
                          className={
                            selectedOrder.privateNoteForwarded
                              ? 'font-medium text-[#0F5C5C]'
                              : 'font-medium text-amber-700'
                          }
                        >
                          {selectedOrder.privateNoteForwarded
                            ? 'Diteruskan'
                            : 'Belum diteruskan'}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleCopyBrief(selectedOrder)}
                          className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg border border-slate-200 bg-white hover:bg-slate-50 text-xs font-medium text-slate-700 whitespace-nowrap shrink-0 cursor-pointer"
                        >
                          <ClipboardCopy className="w-3.5 h-3.5" />
                          Salin Brief
                        </button>
                        {!selectedOrder.privateNoteForwarded && (
                          <button
                            type="button"
                            onClick={() =>
                              handleForwardPrivateNote(selectedOrder.id)
                            }
                            className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-lg bg-[#0F5C5C] text-white hover:bg-[#0B4747] text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5" />
                            Teruskan
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="text-sm text-slate-700 bg-slate-50 rounded-xl px-3.5 py-2.5">
                      {selectedOrder.privateZoneNote ||
                        'Tidak ada catatan zona privat.'}
                    </p>

                    <div className="pt-1 space-y-1.5">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-slate-700">
                          Foto Barang Privat dari Customer
                        </span>
                        <span className="font-mono tabular-nums text-slate-500">
                          {selectedOrder.privateZonePhotos?.length ?? 0} foto
                        </span>
                      </div>
                      <PrivateZonePhotos
                        photos={selectedOrder.privateZonePhotos ?? []}
                        emptyLabel="Customer tidak melampirkan foto barang zona privat."
                        compact
                      />
                    </div>
                  </div>

                  {/* Section 3: Visual Before-After Gallery */}
                  <div className="p-5 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-slate-900">
                        Foto Before &amp; After
                      </span>
                      <span className="font-mono tabular-nums text-slate-500">
                        {selectedOrder.beforePhotos.length} Sebelum ·{' '}
                        {selectedOrder.afterPhotos.length} Sesudah
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {/* BEFORE */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-700">
                            Sebelum
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handleUploadPhoto(
                                selectedOrder.id,
                                'before',
                                '/src/assets/images/kos_before_1795095758138.jpg',
                              )
                            }
                            className="font-medium text-[#0F5C5C] hover:underline cursor-pointer"
                          >
                            + Contoh
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          {selectedOrder.beforePhotos.map((src, idx) => (
                            <div
                              key={idx}
                              className="relative aspect-[4/3] rounded-xl overflow-hidden bg-slate-100"
                            >
                              <ResilientImage
                                src={src}
                                alt={`Sebelum ${idx + 1}`}
                                className="w-full h-full object-cover"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  handleRemovePhoto(
                                    selectedOrder.id,
                                    'before',
                                    idx,
                                  )
                                }
                                aria-label="Hapus foto sebelum"
                                className="absolute top-1.5 right-1.5 w-6 h-6 rounded-lg bg-slate-900/75 text-white flex items-center justify-center hover:bg-red-700 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}

                          <label className="aspect-[4/3] flex flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-600 cursor-pointer">
                            <Upload className="w-4 h-4 text-slate-500" />
                            <span>Unggah</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="sr-only"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                const url = await readFileAsDataUrl(file);
                                await handleUploadPhoto(
                                  selectedOrder.id,
                                  'before',
                                  url,
                                );
                                e.target.value = '';
                              }}
                            />
                          </label>
                        </div>
                      </div>

                      {/* AFTER */}
                      <div className="space-y-2">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-semibold text-slate-700">
                            Sesudah
                          </span>
                          <button
                            type="button"
                            onClick={() =>
                              handleUploadPhoto(
                                selectedOrder.id,
                                'after',
                                '/src/assets/images/kos_after_1795095757994.jpg',
                              )
                            }
                            className="font-medium text-[#0F5C5C] hover:underline cursor-pointer"
                          >
                            + Contoh
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2">
                          {selectedOrder.afterPhotos.map((src, idx) => (
                            <div
                              key={idx}
                              className="relative aspect-[4/3] rounded-xl overflow-hidden bg-slate-100"
                            >
                              <ResilientImage
                                src={src}
                                alt={`Sesudah ${idx + 1}`}
                                className="w-full h-full object-cover"
                              />
                              <button
                                type="button"
                                onClick={() =>
                                  handleRemovePhoto(
                                    selectedOrder.id,
                                    'after',
                                    idx,
                                  )
                                }
                                aria-label="Hapus foto sesudah"
                                className="absolute top-1.5 right-1.5 w-6 h-6 rounded-lg bg-slate-900/75 text-white flex items-center justify-center hover:bg-red-700 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          ))}

                          <label className="aspect-[4/3] flex flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-slate-300 bg-slate-50 hover:bg-slate-100 text-xs font-medium text-slate-600 cursor-pointer">
                            <Upload className="w-4 h-4 text-slate-500" />
                            <span>Unggah</span>
                            <input
                              type="file"
                              accept="image/*"
                              className="sr-only"
                              onChange={async (e) => {
                                const file = e.target.files?.[0];
                                if (!file) return;
                                const url = await readFileAsDataUrl(file);
                                await handleUploadPhoto(
                                  selectedOrder.id,
                                  'after',
                                  url,
                                );
                                e.target.value = '';
                              }}
                            />
                          </label>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Section 4: Status Pesanan Controls (Below Before & After Photos) */}
                  <div className="p-5 space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-900">
                        Status Pesanan
                      </span>
                      <StatusLabel status={selectedOrder.status} />
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        disabled={statusSaving !== null}
                        onClick={() =>
                          handleChangeOrderStatus(selectedOrder.id, 'Terjadwal')
                        }
                        className={`inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60 ${
                          selectedOrder.status === 'Terjadwal'
                            ? 'bg-slate-900 text-white border-slate-900'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" />
                        {statusSaving === 'Terjadwal'
                          ? 'Menyimpan...'
                          : 'Terjadwal'}
                      </button>

                      <button
                        type="button"
                        disabled={statusSaving !== null}
                        onClick={() =>
                          handleChangeOrderStatus(
                            selectedOrder.id,
                            'Sedang Dikerjakan',
                          )
                        }
                        className={`inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60 ${
                          selectedOrder.status === 'Sedang Dikerjakan'
                            ? 'bg-amber-600 text-white border-amber-600'
                            : 'bg-white text-slate-700 border-slate-200 hover:bg-amber-50 hover:border-amber-300'
                        }`}
                      >
                        <Wrench className="w-3.5 h-3.5" />
                        {statusSaving === 'Sedang Dikerjakan'
                          ? 'Menyimpan...'
                          : 'Sedang Dikerjakan'}
                      </button>

                      <button
                        type="button"
                        disabled={statusSaving !== null}
                        onClick={() =>
                          handleChangeOrderStatus(selectedOrder.id, 'Selesai')
                        }
                        className={`inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold border transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60 ${
                          selectedOrder.status === 'Selesai'
                            ? 'bg-[#0F5C5C] text-white border-[#0F5C5C]'
                            : 'bg-[#EBF5F5] text-[#0F5C5C] border-[#0F5C5C]/30 hover:bg-[#0F5C5C] hover:text-white'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        {statusSaving === 'Selesai' ? 'Menyimpan...' : 'Selesai'}
                      </button>

                      {selectedOrder.status === 'Selesai' &&
                        confirmDeleteOrderId !== selectedOrder.id && (
                          <button
                            type="button"
                            disabled={deletingOrderId === selectedOrder.id}
                            onClick={() =>
                              setConfirmDeleteOrderId(selectedOrder.id)
                            }
                            className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold border border-red-200 bg-red-50/80 text-red-700 hover:bg-red-600 hover:text-white hover:border-red-600 transition-colors cursor-pointer whitespace-nowrap shrink-0 sm:ml-auto"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Hapus Pesanan
                          </button>
                        )}
                    </div>

                    {selectedOrder.status === 'Selesai' &&
                      confirmDeleteOrderId === selectedOrder.id && (
                        <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-red-50 border border-red-200 text-xs">
                          <span className="font-semibold text-red-900">
                            Hapus permanen pesanan {selectedOrder.orderCode}?
                          </span>
                          <div className="flex items-center gap-2 shrink-0">
                            <button
                              type="button"
                              disabled={deletingOrderId === selectedOrder.id}
                              onClick={() => setConfirmDeleteOrderId(null)}
                              className="min-h-[34px] px-3 py-1 rounded-lg bg-white border border-red-200 text-slate-700 font-medium hover:bg-slate-50 cursor-pointer"
                            >
                              Batal
                            </button>
                            <button
                              type="button"
                              disabled={deletingOrderId === selectedOrder.id}
                              onClick={() =>
                                handleDeleteCompletedOrder(selectedOrder)
                              }
                              className="inline-flex items-center gap-1 min-h-[34px] px-3 py-1 rounded-lg bg-red-600 text-white font-semibold hover:bg-red-700 disabled:opacity-60 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              {deletingOrderId === selectedOrder.id
                                ? 'Menghapus...'
                                : 'Ya, Hapus'}
                            </button>
                          </div>
                        </div>
                      )}

                    {statusFeedback &&
                      statusFeedback.orderId === selectedOrder.id && (
                        <p
                          role="status"
                          className={`text-xs font-medium ${
                            statusFeedback.type === 'ok'
                              ? 'text-[#0F5C5C]'
                              : 'text-red-700'
                          }`}
                        >
                          {statusFeedback.text}
                        </p>
                      )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* TAB 2: JADWAL */}
      {activeTab === 'slots' && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddSlot}
            className="bg-white border border-slate-200 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end"
          >
            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-600">
                Tanggal
              </label>
              <input
                type="date"
                required
                value={newSlotDate}
                onChange={(e) => setNewSlotDate(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-xl border border-slate-200 text-xs font-mono"
              />
            </div>

            <div className="space-y-1">
              <label
                htmlFor="admin-slot-time-picker"
                className="block text-xs font-medium text-slate-600"
              >
                Jam (WIB)
              </label>
              <TimeRangePicker
                id="admin-slot-time-picker"
                value={newSlotTime}
                onChange={setNewSlotTime}
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-medium text-slate-600">
                Petugas KTP
              </label>
              <select
                value={newSlotCleanerId}
                onChange={(e) => setNewSlotCleanerId(e.target.value)}
                className="w-full min-h-[40px] px-3 rounded-xl border border-slate-200 text-xs bg-white"
              >
                <option value="">Pilih petugas</option>
                {cleaners.map((c) => (
                  <option key={c.id} value={c.id} disabled={!c.ktpVerified}>
                    {c.name} {c.ktpVerified ? '✓' : '(Belum KTP)'}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl bg-[#0F5C5C] text-white text-xs font-semibold hover:bg-[#0B4747] whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Buka Slot
            </button>
          </form>

          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold text-slate-500">
                    <th className="py-3 px-4">Tanggal</th>
                    <th className="py-3 px-4">Jam</th>
                    <th className="py-3 px-4">Petugas</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {slots.map((slot) => (
                    <tr key={slot.id} className="hover:bg-slate-50/60">
                      <td className="py-3 px-4 whitespace-nowrap text-xs font-semibold text-slate-900">
                        {formatIndonesianDate(slot.date)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap font-mono tabular-nums text-xs text-slate-600">
                        {slot.timeLabel}
                      </td>
                      <td className="py-3 px-4">
                        <select
                          disabled={slot.status === 'booked'}
                          value={slot.cleanerId || ''}
                          onChange={(e) =>
                            handleUpdateSlot(slot.id, {
                              cleanerId: e.target.value || null,
                            })
                          }
                          aria-label={`Petugas slot ${slot.date} ${slot.timeLabel}`}
                          className="min-h-[36px] px-2.5 rounded-lg border border-slate-200 text-xs bg-white disabled:bg-slate-100 disabled:text-slate-400"
                        >
                          <option value="">Belum ditautkan</option>
                          {cleaners.map((c) => (
                            <option
                              key={c.id}
                              value={c.id}
                              disabled={!c.ktpVerified}
                            >
                              {c.name} {c.ktpVerified ? '✓' : '(Belum KTP)'}
                            </option>
                          ))}
                        </select>
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap text-xs font-semibold">
                        {slot.status === 'available' ? (
                          <span className="text-[#0F5C5C]">Tersedia</span>
                        ) : slot.status === 'booked' ? (
                          <span className="text-slate-700">Dipesan</span>
                        ) : (
                          <span className="text-red-700">Ditutup</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        {slot.status !== 'booked' ? (
                          <button
                            type="button"
                            onClick={() =>
                              handleUpdateSlot(slot.id, {
                                status:
                                  slot.status === 'available'
                                    ? 'closed'
                                    : 'available',
                              })
                            }
                            className="min-h-[36px] px-3 py-1 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-100 cursor-pointer"
                          >
                            {slot.status === 'available' ? 'Tutup' : 'Buka'}
                          </button>
                        ) : (
                          <span className="text-xs text-slate-400">
                            Terkunci
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* TAB 3: PETUGAS */}
      {activeTab === 'cleaners' && (
        <div className="space-y-4">
          <form
            onSubmit={handleAddCleaner}
            className="bg-white border border-slate-200 rounded-2xl p-4 grid grid-cols-1 sm:grid-cols-4 gap-3"
          >
            <input
              type="text"
              required
              value={newCleanerName}
              onChange={(e) => setNewCleanerName(e.target.value)}
              placeholder="Nama Petugas"
              className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 text-xs"
            />
            <input
              type="text"
              required
              value={newCleanerArea}
              onChange={(e) => setNewCleanerArea(e.target.value)}
              placeholder="Area (mis. Sumbersari)"
              className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 text-xs"
            />
            <input
              type="text"
              value={newCleanerKtpMasked}
              onChange={(e) => setNewCleanerKtpMasked(e.target.value)}
              placeholder="NIK KTP"
              className="min-h-[40px] px-3.5 rounded-xl border border-slate-200 text-xs font-mono"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold hover:bg-slate-800 whitespace-nowrap cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              Tambah Petugas
            </button>
          </form>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {cleaners.map((cleaner) => (
              <div
                key={cleaner.id}
                className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between gap-4"
              >
                <div className="flex items-center gap-3.5">
                  <ResilientImage
                    src={cleaner.photoUrl}
                    alt={cleaner.name}
                    fallbackType="avatar"
                    className="w-14 h-14 rounded-2xl object-cover shrink-0 bg-slate-100"
                  />
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <h3 className="text-sm font-bold text-slate-900 truncate">
                      {cleaner.name}
                    </h3>
                    <p className="text-xs text-slate-500 truncate">
                      {cleaner.cityArea}
                    </p>
                    {cleaner.ktpVerified ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F5C5C]">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        Terverifikasi KTP
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700">
                        <ShieldAlert className="w-3.5 h-3.5" />
                        Menunggu KTP
                      </span>
                    )}
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                  <span className="font-mono text-xs text-slate-500">
                    {cleaner.ktpNumberMasked}
                  </span>
                  {cleaner.ktpVerified ? (
                    <button
                      type="button"
                      onClick={() => handleToggleVerifyKtp(cleaner.id, false)}
                      className="min-h-[36px] px-3 py-1 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 hover:bg-slate-50 whitespace-nowrap cursor-pointer"
                    >
                      Cabut KTP
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleToggleVerifyKtp(cleaner.id, true)}
                      className="inline-flex items-center gap-1 min-h-[36px] px-3 py-1 rounded-lg bg-[#0F5C5C] text-white text-xs font-semibold hover:bg-[#0B4747] whitespace-nowrap cursor-pointer"
                    >
                      <ShieldCheck className="w-3.5 h-3.5" />
                      Verifikasi
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: PAKET & HARGA */}
      {activeTab === 'packages' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-stretch">
          {packages.map((pkg) => {
            const isEditing = editingPkgId === pkg.id;
            return (
              <div
                key={pkg.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                {isEditing ? (
                  <div className="space-y-3">
                    <div className="grid grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-600">
                          Nama
                        </label>
                        <input
                          type="text"
                          value={pkgDraftName}
                          onChange={(e) => setPkgDraftName(e.target.value)}
                          className="w-full min-h-[38px] px-3 rounded-xl border border-slate-200 text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-600">
                          Kategori
                        </label>
                        <input
                          type="text"
                          value={pkgDraftKicker}
                          onChange={(e) => setPkgDraftKicker(e.target.value)}
                          className="w-full min-h-[38px] px-3 rounded-xl border border-slate-200 text-xs"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-600">
                          Harga (Rp)
                        </label>
                        <input
                          type="number"
                          min={0}
                          step={1000}
                          value={pkgDraftPrice}
                          onChange={(e) => setPkgDraftPrice(e.target.value)}
                          className="w-full min-h-[38px] px-3 rounded-xl border border-slate-200 text-xs font-mono"
                        />
                      </div>
                      <div className="space-y-1">
                        <label className="text-xs font-medium text-slate-600">
                          Menit
                        </label>
                        <input
                          type="number"
                          min={15}
                          step={5}
                          value={pkgDraftDuration}
                          onChange={(e) => setPkgDraftDuration(e.target.value)}
                          className="w-full min-h-[38px] px-3 rounded-xl border border-slate-200 text-xs font-mono"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-600">
                        Deskripsi
                      </label>
                      <textarea
                        rows={2}
                        value={pkgDraftDesc}
                        onChange={(e) => setPkgDraftDesc(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>

                    <div className="space-y-1">
                      <label className="text-xs font-medium text-slate-600">
                        Cakupan (1 baris/poin)
                      </label>
                      <textarea
                        rows={3}
                        value={pkgDraftScopeText}
                        onChange={(e) => setPkgDraftScopeText(e.target.value)}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs"
                      />
                    </div>

                    <div className="flex justify-end gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => setEditingPkgId(null)}
                        className="min-h-[36px] px-3.5 py-1.5 rounded-lg border border-slate-200 text-xs font-medium text-slate-700 cursor-pointer"
                      >
                        Batal
                      </button>
                      <button
                        type="button"
                        onClick={() => handleSavePackage(pkg.id)}
                        className="min-h-[36px] px-3.5 py-1.5 rounded-lg bg-[#0F5C5C] text-white text-xs font-semibold hover:bg-[#0B4747] cursor-pointer"
                      >
                        Simpan
                      </button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="space-y-4">
                      <div className="flex items-center justify-between gap-3">
                        <PackageArtwork packageId={pkg.id} isSelected={false} />
                        <div className="text-right space-y-0.5">
                          <p className="text-xs font-medium text-[#0F5C5C]">
                            {pkg.kicker}
                          </p>
                          <p className="text-xs font-mono tabular-nums text-slate-400">
                            {pkg.durationMinutes} mnt
                          </p>
                          <p className="pt-1 text-xl font-bold font-mono tabular-nums text-slate-900">
                            {formatRupiah(pkg.price)}
                          </p>
                        </div>
                      </div>

                      <div className="space-y-2">
                        <h3 className="text-base font-bold text-slate-900">
                          {pkg.name}
                        </h3>
                        <ul className="space-y-1 text-xs text-slate-600">
                          {pkg.scopeItems.slice(0, 3).map((it, idx) => (
                            <li key={idx} className="flex items-start gap-1.5">
                              <Check className="w-3.5 h-3.5 text-[#0F5C5C] shrink-0 mt-0.5" />
                              <span>{it}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => startEditPackage(pkg)}
                      className="w-full inline-flex items-center justify-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Ubah Harga &amp; Detail
                    </button>
                  </>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
