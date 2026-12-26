import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  CalendarDays,
  Camera,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Lock,
  LogOut,
  Mail,
  MapPin,
  Pencil,
  Phone,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  Upload,
  UserRound,
  Wrench,
  X,
} from 'lucide-react';
import type { Order, OrderStatus, UserProfile } from '../types.ts';
import {
  apiFetch,
  formatIndonesianDate,
  formatRupiah,
  setSessionToken,
} from '../lib/format.ts';
import { usePreferences } from '../contexts/PreferencesContext.tsx';
import { ResilientImage } from './ResilientImage.tsx';
import { BeforeAfterViewer } from './BeforeAfterViewer.tsx';
import { PrivateZonePhotos } from './PrivateZonePhotos.tsx';

interface ProfileViewProps {
  currentUser: UserProfile | null;
  verifiedPhone: string | null;
  onAuthSuccess: (user: UserProfile | null, phone: string) => void;
  onProfileUpdated: (user: UserProfile) => void;
  onStartBooking: () => void;
  onNavigateToLogin?: () => void;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });
}

async function compressAvatarImage(file: File): Promise<string> {
  const rawUrl = await readFileAsDataUrl(file);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 400;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', 0.85));
    };
    img.onerror = () => resolve(rawUrl);
    img.src = rawUrl;
  });
}

function StatusDisplay({ status }: { status: OrderStatus }) {
  if (status === 'Selesai') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#0F5C5C] whitespace-nowrap">
        <CheckCircle2 className="w-3.5 h-3.5" />
        Selesai
      </span>
    );
  }
  if (status === 'Sedang Dikerjakan') {
    return (
      <span className="inline-flex items-center gap-1 text-xs font-semibold text-amber-700 whitespace-nowrap">
        <Wrench className="w-3.5 h-3.5" />
        Dikerjakan
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-600 whitespace-nowrap">
      <Clock className="w-3.5 h-3.5 text-[#0F5C5C]" />
      Terjadwal
    </span>
  );
}

function MiniProgressTrack({ status }: { status: OrderStatus }) {
  const stepIndex =
    status === 'Selesai' ? 3 : status === 'Sedang Dikerjakan' ? 2 : 1;
  return (
    <div className="grid grid-cols-3 gap-1.5" aria-hidden="true">
      {[1, 2, 3].map((step) => (
        <div
          key={step}
          className={`h-1 rounded-full ${
            step <= stepIndex
              ? status === 'Sedang Dikerjakan'
                ? 'bg-amber-500'
                : 'bg-[#0F5C5C]'
              : 'bg-slate-200'
          }`}
        />
      ))}
    </div>
  );
}

function OrderDetailContent({
  order,
  onOrderUpdated,
}: {
  order: Order;
  onOrderUpdated: (updated: Order) => void;
}) {
  const [photoBusy, setPhotoBusy] = useState(false);
  const [photoFeedback, setPhotoFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  const privatePhotos = order.privateZonePhotos ?? [];
  const canEditPrivatePhotos = order.status !== 'Selesai';

  const handleAddPrivatePhotos = async (dataUrls: string[]) => {
    setPhotoFeedback(null);
    setPhotoBusy(true);
    try {
      let latest = order;
      for (const dataUrl of dataUrls) {
        const res = await apiFetch<{ order: Order }>(
          `/api/orders/${order.id}/private-photos`,
          {
            method: 'POST',
            body: JSON.stringify({ dataUrl }),
          },
        );
        latest = res.order;
      }
      onOrderUpdated(latest);
      setPhotoFeedback({
        type: 'ok',
        text: 'Foto barang zona privat berhasil ditambahkan.',
      });
    } catch (err) {
      setPhotoFeedback({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Gagal mengunggah foto zona privat.',
      });
    } finally {
      setPhotoBusy(false);
    }
  };

  const handleRemovePrivatePhoto = async (index: number) => {
    setPhotoFeedback(null);
    setPhotoBusy(true);
    try {
      const res = await apiFetch<{ order: Order }>(
        `/api/orders/${order.id}/private-photos`,
        {
          method: 'DELETE',
          body: JSON.stringify({ index }),
        },
      );
      onOrderUpdated(res.order);
      setPhotoFeedback({
        type: 'ok',
        text: 'Foto barang zona privat dihapus.',
      });
    } catch (err) {
      setPhotoFeedback({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Gagal menghapus foto zona privat.',
      });
    } finally {
      setPhotoBusy(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 pb-4">
        <div className="space-y-0.5 min-w-0">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span className="font-mono font-bold text-[#0F5C5C]">
              {order.orderCode}
            </span>
            <span aria-hidden="true">·</span>
            <span>{formatIndonesianDate(order.createdAt.slice(0, 10))}</span>
          </div>
          <h2 className="text-lg font-bold text-slate-900">
            {order.packages.map((p) => p.name).join(' + ')}
          </h2>
        </div>
        <StatusDisplay status={order.status} />
      </div>

      <MiniProgressTrack status={order.status} />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
        <div className="space-y-1">
          <p className="text-xs text-slate-500">Jadwal</p>
          <p className="flex items-center gap-2 text-xs sm:text-sm font-semibold text-slate-900">
            <CalendarDays className="w-4 h-4 text-[#0F5C5C]" />
            {formatIndonesianDate(order.date)}
          </p>
          <p className="flex items-center gap-2 font-mono text-xs sm:text-sm text-slate-600 tabular-nums">
            <Clock className="w-4 h-4 text-[#0F5C5C]" />
            {order.timeLabel} WIB
          </p>
        </div>

        <div className="space-y-1">
          <p className="text-xs text-slate-500">Petugas</p>
          <div className="flex items-center gap-2.5">
            <ResilientImage
              src={order.cleanerPhotoUrl}
              alt={order.cleanerName}
              fallbackType="avatar"
              className="w-10 h-10 rounded-xl object-cover shrink-0"
            />
            <div className="min-w-0">
              <p className="text-sm font-bold text-slate-900 truncate">
                {order.cleanerName}
              </p>
              <p className="inline-flex items-center gap-1 text-xs text-[#0F5C5C] font-medium">
                <ShieldCheck className="w-3.5 h-3.5" />
                Terverifikasi KTP
              </p>
            </div>
          </div>
        </div>

        <div className="sm:col-span-2 space-y-1">
          <p className="text-xs text-slate-500">Alamat</p>
          <p className="flex items-start gap-2 text-xs sm:text-sm text-slate-800">
            <MapPin className="w-4 h-4 text-[#0F5C5C] shrink-0 mt-0.5" />
            <span>{order.address}</span>
          </p>
        </div>
      </div>

      <div className="p-3.5 rounded-2xl bg-slate-50 space-y-2.5">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="inline-flex items-center gap-1.5 font-semibold text-slate-800">
            <Lock className="w-3.5 h-3.5 text-[#0F5C5C]" />
            Zona Privat
          </span>
          <span className="text-slate-500">
            {privatePhotos.length} foto ·{' '}
            {order.privateNoteForwarded ? 'Diteruskan' : 'Menunggu'}
          </span>
        </div>
        <p className="text-xs sm:text-sm text-slate-700">
          {order.privateZoneNote || 'Tidak ada catatan khusus.'}
        </p>

        <PrivateZonePhotos
          photos={privatePhotos}
          editable={canEditPrivatePhotos}
          uploading={photoBusy}
          onAddPhotos={handleAddPrivatePhotos}
          onRemovePhoto={handleRemovePrivatePhoto}
          emptyLabel={
            canEditPrivatePhotos
              ? undefined
              : 'Tidak ada foto barang zona privat.'
          }
        />

        {photoFeedback && (
          <p
            role="status"
            className={`text-xs font-medium ${
              photoFeedback.type === 'ok' ? 'text-[#0F5C5C]' : 'text-red-700'
            }`}
          >
            {photoFeedback.text}
          </p>
        )}
      </div>

      <div className="border-t border-slate-100 pt-4 space-y-1.5">
        {order.packages.map((pkg) => (
          <div
            key={pkg.id}
            className="flex items-center justify-between text-xs text-slate-600"
          >
            <span>Paket {pkg.name}</span>
            <span className="font-mono tabular-nums text-slate-900">
              {formatRupiah(pkg.price)}
            </span>
          </div>
        ))}
        <div className="flex items-center justify-between pt-2">
          <span className="text-xs sm:text-sm font-bold text-slate-900">
            Total ({order.paymentMethodNote})
          </span>
          <span className="text-base font-bold font-mono tabular-nums text-[#0F5C5C]">
            {formatRupiah(order.totalPrice)}
          </span>
        </div>
      </div>

      <div className="border-t border-slate-100 pt-4">
        {order.status === 'Selesai' &&
        order.beforePhotos.length > 0 &&
        order.afterPhotos.length > 0 ? (
          <BeforeAfterViewer
            beforePhotos={order.beforePhotos}
            afterPhotos={order.afterPhotos}
            orderCode={order.orderCode}
          />
        ) : (
          <div className="p-3.5 rounded-2xl border border-dashed border-slate-300 bg-slate-50/70 flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-slate-500 shrink-0 mt-0.5" />
            <div className="space-y-0.5 text-xs text-slate-600">
              <p className="font-semibold text-slate-800">
                Foto Before-After Belum Tersedia
              </p>
              <p>
                Foto sebelum dan sesudah dibersihkan akan muncul di sini setelah diunggah admin.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export function ProfileView({
  currentUser,
  verifiedPhone,
  onAuthSuccess,
  onProfileUpdated,
  onStartBooking,
  onNavigateToLogin,
}: ProfileViewProps) {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [filter, setFilter] = useState<'Semua' | 'Aktif' | 'Selesai'>('Semua');
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);
  const [mobileSheetOpen, setMobileSheetOpen] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Profile editing states
  const [isEditingProfile, setIsEditingProfile] = useState(false);
  const [editName, setEditName] = useState(currentUser?.name || '');
  const { t } = usePreferences();
  const [editPhone, setEditPhone] = useState(
    currentUser?.phone || verifiedPhone || '',
  );
  const [editAddress, setEditAddress] = useState(currentUser?.address || '');
  const [profileSaving, setProfileSaving] = useState(false);
  const [avatarSaving, setAvatarSaving] = useState(false);
  const [profileFeedback, setProfileFeedback] = useState<{
    type: 'ok' | 'err';
    text: string;
  } | null>(null);

  useEffect(() => {
    setEditName(currentUser?.name || '');
    setEditPhone(currentUser?.phone || verifiedPhone || '');
    setEditAddress(currentUser?.address || '');
  }, [currentUser, verifiedPhone]);

  const loadOrders = async () => {
    if (!verifiedPhone) {
      setOrders([]);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await apiFetch<{ orders: Order[] }>('/api/orders/mine');
      setOrders(res.orders);
      if (res.orders.length > 0) {
        setSelectedOrderId((prev) =>
          prev && res.orders.some((o) => o.id === prev) ? prev : res.orders[0].id,
        );
      } else {
        setSelectedOrderId(null);
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : 'Gagal memuat riwayat pemesanan.',
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadOrders();
  }, [verifiedPhone]);

  const stats = useMemo(() => {
    const active = orders.filter((o) => o.status !== 'Selesai').length;
    const completed = orders.filter((o) => o.status === 'Selesai').length;
    return { total: orders.length, active, completed };
  }, [orders]);

  const filteredOrders = useMemo(() => {
    if (filter === 'Aktif') return orders.filter((o) => o.status !== 'Selesai');
    if (filter === 'Selesai') return orders.filter((o) => o.status === 'Selesai');
    return orders;
  }, [orders, filter]);

  const selectedOrder =
    orders.find((o) => o.id === selectedOrderId) || filteredOrders[0] || null;

  const handleDemoCustomerLogin = async () => {
    setAuthError(null);
    setAuthLoading(true);
    try {
      const res = await apiFetch<{
        ok: boolean;
        token: string;
        phone: string;
        user: UserProfile | null;
      }>('/api/auth/demo-customer', {
        method: 'POST',
      });
      setSessionToken(res.token);
      onAuthSuccess(res.user, res.phone);
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : 'Gagal masuk akun demo.',
      );
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSaveProfile = async (e: FormEvent) => {
    e.preventDefault();
    setProfileFeedback(null);
    setProfileSaving(true);
    try {
      const res = await apiFetch<{ ok: boolean; user: UserProfile }>(
        '/api/auth/profile',
        {
          method: 'PATCH',
          body: JSON.stringify({
            name: editName.trim(),
            phone: editPhone.trim(),
            address: editAddress.trim(),
          }),
        },
      );
      onProfileUpdated(res.user);
      setIsEditingProfile(false);
      setProfileFeedback({
        type: 'ok',
        text: 'Informasi profil berhasil diperbarui.',
      });
    } catch (err) {
      setProfileFeedback({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Gagal menyimpan perubahan profil.',
      });
    } finally {
      setProfileSaving(false);
    }
  };

  const handleAvatarUpload = async (file: File) => {
    if (!file.type.startsWith('image/')) {
      setProfileFeedback({
        type: 'err',
        text: 'Pilih file gambar yang valid (JPG, PNG, atau WebP).',
      });
      return;
    }
    setProfileFeedback(null);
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
      setProfileFeedback({
        type: 'ok',
        text: 'Foto profil berhasil diperbarui.',
      });
    } catch (err) {
      setProfileFeedback({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Gagal mengunggah foto profil.',
      });
    } finally {
      setAvatarSaving(false);
    }
  };

  const handleRemoveAvatar = async () => {
    setProfileFeedback(null);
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
      setProfileFeedback({
        type: 'ok',
        text: 'Foto profil dihapus.',
      });
    } catch (err) {
      setProfileFeedback({
        type: 'err',
        text:
          err instanceof Error
            ? err.message
            : 'Gagal menghapus foto profil.',
      });
    } finally {
      setAvatarSaving(false);
    }
  };

  const handleLogout = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setSessionToken(null);
    setOrders([]);
    setSelectedOrderId(null);
    setMobileSheetOpen(false);
    onAuthSuccess(null, '');
  };

  if (!verifiedPhone) {
    return (
      <section className="max-w-md mx-auto py-4">
        <div className="card-luminous rounded-3xl overflow-hidden">
          <div className="relative h-24 brand-gradient">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-8 -right-6 w-32 h-32 rounded-full bg-cyan-300/25 blur-2xl"
            />
          </div>
          <div className="px-6 pb-6 -mt-8 space-y-5 relative">
            <div className="w-16 h-16 rounded-2xl brand-gradient text-white ring-4 ring-white shadow-md flex items-center justify-center">
              <UserRound className="w-7 h-7" />
            </div>
            <div className="space-y-1">
              <h1 className="text-xl font-extrabold text-slate-900">{t.profile.myProfile}</h1>
              <p className="text-xs text-slate-500">
                {t.profile.guestDesc}
              </p>
            </div>

            {authError && (
              <p role="alert" className="text-xs font-medium text-red-700">
                {authError}
              </p>
            )}

            <div className="grid grid-cols-1 gap-2.5">
              {onNavigateToLogin && (
                <button
                  type="button"
                  onClick={onNavigateToLogin}
                  className="min-h-[48px] px-5 py-2.5 rounded-2xl magic-cta text-white text-sm font-bold cursor-pointer"
                >
                  Daftar / Masuk
                </button>
              )}
              <button
                type="button"
                disabled={authLoading}
                onClick={handleDemoCustomerLogin}
                className="min-h-[46px] px-4 py-2.5 rounded-2xl border border-slate-200 bg-white/85 hover:bg-white text-sm font-semibold text-slate-700 cursor-pointer"
              >
                {authLoading ? 'Memuat...' : 'Akun Demo Andri'}
              </button>
            </div>
          </div>
        </div>
      </section>
    );
  }

  const displayName = currentUser?.name || 'Customer APJB';
  const initials = displayName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  return (
    <div className="space-y-6">
      {/* Section 1: User Profile Information */}
      <section
        aria-label="Informasi Profil Pengguna"
        className="card-luminous rounded-3xl overflow-hidden"
      >
        {/* Gradient Sanctuary Cover Strip with Glass Action Controls */}
        <div className="relative h-24 sm:h-28 brand-gradient overflow-hidden">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-10 right-10 w-44 h-44 rounded-full bg-white/20 blur-2xl"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute bottom-0 left-8 w-36 h-36 rounded-full bg-amber-300/18 blur-2xl"
          />

          <div className="relative z-10 flex items-center justify-end gap-2 p-3.5 sm:p-4">
            <button
              type="button"
              onClick={() => {
                setProfileFeedback(null);
                setEditName(currentUser?.name || '');
                setEditPhone(currentUser?.phone || verifiedPhone || '');
                setEditAddress(currentUser?.address || '');
                setIsEditingProfile((prev) => !prev);
              }}
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-white/18 hover:bg-white/28 backdrop-blur-md border border-white/25 text-xs font-semibold text-white whitespace-nowrap cursor-pointer transition-colors"
            >
              <Pencil className="w-3.5 h-3.5" />
              <span>{isEditingProfile ? t.profile.cancel : t.profile.editProfile}</span>
            </button>

            <button
              type="button"
              onClick={handleLogout}
              aria-label={t.profile.logout}
              className="inline-flex items-center gap-1.5 min-h-[38px] min-w-[38px] px-3.5 py-1.5 rounded-xl bg-white/14 hover:bg-red-500/80 backdrop-blur-md border border-white/25 text-xs font-semibold text-white whitespace-nowrap cursor-pointer transition-colors"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>{t.profile.logout}</span>
            </button>
          </div>
        </div>

        {/* Identity Area: Only Avatar Overlaps Cover; Name Sits Cleanly Below */}
        <div className="px-5 sm:px-6 pb-5 border-b border-slate-200/60">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3.5 sm:gap-5">
            {/* Avatar pulled upward strictly on its own box */}
            <div className="relative w-20 h-20 sm:w-22 sm:h-22 -mt-10 sm:-mt-11 shrink-0">
              <div className="w-full h-full rounded-2xl brand-gradient text-white ring-4 ring-white shadow-lg flex items-center justify-center text-2xl font-extrabold tracking-tight overflow-hidden">
                {currentUser?.avatarUrl ? (
                  <img
                    src={currentUser.avatarUrl}
                    alt={displayName}
                    className="w-full h-full object-cover"
                  />
                ) : (
                  initials || <UserRound className="w-8 h-8" />
                )}
              </div>

              <label
                title="Ubah foto profil"
                aria-label="Ubah foto profil"
                className={`absolute -bottom-1 -right-1 w-8 h-8 rounded-xl bg-white border border-slate-200/90 text-[#0A4E4E] shadow-md flex items-center justify-center hover:bg-teal-50 transition-colors cursor-pointer ${
                  avatarSaving ? 'opacity-60 pointer-events-none' : ''
                }`}
              >
                <Camera className="w-3.5 h-3.5" />
                <input
                  type="file"
                  accept="image/*"
                  disabled={avatarSaving}
                  className="sr-only"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (file) {
                      await handleAvatarUpload(file);
                    }
                    e.target.value = '';
                  }}
                />
              </label>
            </div>

            {/* Straight, Level Name & Meta Block strictly on white surface */}
            <div className="min-w-0 flex-1 sm:pt-3 space-y-1">
              <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight text-slate-900 leading-tight truncate">
                {displayName}
              </h1>

              <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                <span className="inline-flex items-center gap-1 font-semibold text-[#0F766E]">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  Terverifikasi
                </span>
                {currentUser?.verifiedAt && (
                  <>
                    <span aria-hidden="true" className="text-slate-300">
                      ·
                    </span>
                    <span className="tabular-nums">
                      Sejak{' '}
                      {formatIndonesianDate(currentUser.verifiedAt.slice(0, 10))}
                    </span>
                  </>
                )}
              </div>

              <div className="pt-0.5 flex flex-wrap items-center gap-3 text-xs">
                <label className="inline-flex items-center gap-1 font-semibold text-[#0A4E4E] hover:underline cursor-pointer">
                  <Upload className="w-3 h-3" />
                  {avatarSaving
                    ? 'Mengunggah...'
                    : currentUser?.avatarUrl
                    ? 'Ganti Foto'
                    : 'Unggah Foto'}
                  <input
                    type="file"
                    accept="image/*"
                    disabled={avatarSaving}
                    className="sr-only"
                    onChange={async (e) => {
                      const file = e.target.files?.[0];
                      if (file) {
                        await handleAvatarUpload(file);
                      }
                      e.target.value = '';
                    }}
                  />
                </label>

                {currentUser?.avatarUrl && (
                  <button
                    type="button"
                    disabled={avatarSaving}
                    onClick={handleRemoveAvatar}
                    className="inline-flex items-center gap-1 font-medium text-slate-500 hover:text-red-700 cursor-pointer disabled:opacity-60"
                  >
                    <Trash2 className="w-3 h-3" />
                    Hapus Foto
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Profile Details OR Inline Edit Form */}
        {isEditingProfile ? (
          <form onSubmit={handleSaveProfile} className="p-5 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label
                  htmlFor="profile-edit-name"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Nama Lengkap
                </label>
                <input
                  id="profile-edit-name"
                  type="text"
                  required
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  placeholder="Nama lengkap Anda"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0F5C5C] focus:outline-none text-sm text-slate-900"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="profile-edit-phone"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Nomor WhatsApp
                </label>
                <input
                  id="profile-edit-phone"
                  type="tel"
                  required
                  value={editPhone}
                  onChange={(e) => setEditPhone(e.target.value)}
                  placeholder="0812xxxxxxxx"
                  className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0F5C5C] focus:outline-none text-sm font-mono tabular-nums text-slate-900"
                />
              </div>

              <div className="sm:col-span-2 space-y-1.5">
                <label
                  htmlFor="profile-edit-address"
                  className="block text-xs font-semibold text-slate-700"
                >
                  Alamat Kos / Kontrakan
                </label>
                <textarea
                  id="profile-edit-address"
                  rows={2}
                  required
                  value={editAddress}
                  onChange={(e) => setEditAddress(e.target.value)}
                  placeholder="Nama kos, nomor kamar, dan patokan lokasi"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 focus:bg-white focus:border-[#0F5C5C] focus:outline-none text-sm text-slate-900"
                />
              </div>
            </div>

            {profileFeedback && (
              <p
                role="status"
                className={`text-xs font-medium ${
                  profileFeedback.type === 'ok'
                    ? 'text-[#0F5C5C]'
                    : 'text-red-700'
                }`}
              >
                {profileFeedback.text}
              </p>
            )}

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setIsEditingProfile(false)}
                className="min-h-[40px] px-4 py-2 rounded-xl border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                disabled={profileSaving}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl bg-[#0F5C5C] text-white text-xs font-semibold hover:bg-[#0B4747] disabled:opacity-60 cursor-pointer"
              >
                <Check className="w-3.5 h-3.5" />
                {profileSaving ? 'Menyimpan...' : 'Simpan Perubahan'}
              </button>
            </div>
          </form>
        ) : (
          <div className="px-5 py-4 space-y-3">
            {profileFeedback && (
              <p
                role="status"
                className={`text-xs font-medium ${
                  profileFeedback.type === 'ok'
                    ? 'text-[#0F5C5C]'
                    : 'text-red-700'
                }`}
              >
                {profileFeedback.text}
              </p>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="flex items-start gap-2.5 text-xs">
                <Mail className="w-4 h-4 text-[#0F5C5C] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-slate-400">Email Google</p>
                  <p className="font-semibold text-slate-900 truncate mt-0.5">
                    {currentUser?.email || 'Belum ditautkan'}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 text-xs">
                <Phone className="w-4 h-4 text-[#0F5C5C] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-slate-400">Nomor WhatsApp</p>
                  <p className="font-mono font-semibold text-slate-900 tabular-nums mt-0.5">
                    {currentUser?.phone || verifiedPhone}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-2.5 text-xs">
                <MapPin className="w-4 h-4 text-[#0F5C5C] shrink-0 mt-0.5" />
                <div className="min-w-0">
                  <p className="text-slate-400">Alamat Kos / Kontrakan</p>
                  <p className="font-medium text-slate-800 leading-relaxed mt-0.5">
                    {currentUser?.address || 'Alamat belum diisi'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Order Count Summary Strip */}
        <div className="grid grid-cols-3 divide-x divide-slate-200/60 bg-teal-50/40 text-center border-t border-slate-200/60">
          <div className="py-3.5 px-2">
            <p className="text-xl font-extrabold font-mono tabular-nums text-slate-900">
              {stats.total}
            </p>
            <p className="text-[11px] font-medium text-slate-500">Total</p>
          </div>
          <div className="py-3.5 px-2">
            <p className="text-xl font-extrabold font-mono tabular-nums text-amber-600">
              {stats.active}
            </p>
            <p className="text-[11px] font-medium text-slate-500">Aktif</p>
          </div>
          <div className="py-3.5 px-2">
            <p className="text-xl font-extrabold font-mono tabular-nums text-[#0F766E]">
              {stats.completed}
            </p>
            <p className="text-[11px] font-medium text-slate-500">Selesai</p>
          </div>
        </div>
      </section>

      {/* Section 2: Booking History */}
      <section aria-label="Riwayat Pemesanan" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base sm:text-lg font-extrabold text-slate-900">
            Riwayat
          </h2>

          <button
            type="button"
            onClick={onStartBooking}
            className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl magic-cta text-white text-xs font-bold whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            Pesan
          </button>
        </div>

        {/* Spring Segmented Control */}
        <div className="inline-flex items-center gap-1 p-1 glass-surface rounded-2xl shadow-sm">
          {(['Semua', 'Aktif', 'Selesai'] as const).map((tab) => {
            const isActive = filter === tab;
            return (
              <button
                key={tab}
                type="button"
                onClick={() => setFilter(tab)}
                className={`relative min-h-[36px] px-4 py-1.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                  isActive
                    ? 'text-white'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {isActive && (
                  <motion.span
                    layoutId="profileFilterPill"
                    transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                    className="absolute inset-0 rounded-xl brand-gradient shadow-sm"
                  />
                )}
                <span className="relative z-10">
                  {tab === 'Semua'
                    ? t.profile.all
                    : tab === 'Aktif'
                    ? t.profile.active
                    : t.profile.completed}
                </span>
              </button>
            );
          })}
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="h-28 rounded-3xl card-luminous animate-pulse"
              />
            ))}
          </div>
        ) : error ? (
          <div className="p-4 rounded-2xl bg-red-50 border border-red-200 text-xs text-red-800">
            {error}
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="card-luminous rounded-3xl p-8 text-center space-y-3">
            <p className="text-sm font-bold text-slate-900">
              {filter === 'Semua'
                ? 'Belum ada pesanan'
                : `Kosong untuk status ${filter.toLowerCase()}`}
            </p>
            <button
              type="button"
              onClick={onStartBooking}
              className="min-h-[46px] px-6 py-2.5 rounded-2xl magic-cta text-white text-xs sm:text-sm font-bold cursor-pointer"
            >
              Pesan Sekarang
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
            {/* Interactive Tap List */}
            <div className="lg:col-span-5 space-y-2.5">
              {filteredOrders.map((order, idx) => {
                const isSelected = order.id === selectedOrder?.id;
                return (
                  <motion.button
                    key={order.id}
                    type="button"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.2, delay: idx * 0.04 }}
                    whileTap={{ scale: 0.985 }}
                    onClick={() => {
                      setSelectedOrderId(order.id);
                      setMobileSheetOpen(true);
                    }}
                    className={`relative overflow-hidden w-full text-left p-4 rounded-3xl border transition-all space-y-3 cursor-pointer ${
                      isSelected
                        ? 'selected-glow bg-[var(--apjb-surface)]'
                        : 'card-luminous hover-lift hover:border-[var(--apjb-mid)]/60'
                    }`}
                  >
                    {isSelected && (
                      <span
                        aria-hidden="true"
                        className="absolute left-0 top-0 bottom-0 w-1.5 brand-gradient"
                      />
                    )}
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold text-[#0F5C5C]">
                        {order.orderCode}
                      </span>
                      <StatusDisplay status={order.status} />
                    </div>

                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <h3 className="text-sm font-bold text-slate-900 truncate">
                          {order.packages.map((p) => p.name).join(' + ')}
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                          {formatIndonesianDate(order.date)} · {order.timeLabel}
                        </p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-slate-400 shrink-0 lg:hidden" />
                    </div>

                    <MiniProgressTrack status={order.status} />

                    <div className="flex items-center justify-between text-xs pt-0.5">
                      <div className="flex items-center gap-2 min-w-0">
                        <ResilientImage
                          src={order.cleanerPhotoUrl}
                          alt={order.cleanerName}
                          fallbackType="avatar"
                          className="w-6 h-6 rounded-full object-cover shrink-0"
                        />
                        <span className="text-slate-600 truncate">
                          {order.cleanerName}
                        </span>
                      </div>
                      <span className="font-mono font-bold tabular-nums text-slate-900 shrink-0">
                        {formatRupiah(order.totalPrice)}
                      </span>
                    </div>
                  </motion.button>
                );
              })}
            </div>

            {/* Desktop Detail Inspector */}
            {selectedOrder && (
              <div className="hidden lg:block lg:col-span-7 card-luminous rounded-3xl p-6">
                <OrderDetailContent
                  order={selectedOrder}
                  onOrderUpdated={(updated) =>
                    setOrders((prev) =>
                      prev.map((o) => (o.id === updated.id ? updated : o)),
                    )
                  }
                />
              </div>
            )}
          </div>
        )}
      </section>

      {/* Mobile Bottom Sheet Order Detail Drawer */}
      <AnimatePresence>
        {mobileSheetOpen && selectedOrder && (
          <div className="lg:hidden fixed inset-0 z-50 flex items-end justify-center">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setMobileSheetOpen(false)}
              className="absolute inset-0 bg-black/50 backdrop-blur-sm"
            />
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 360, damping: 34 }}
              role="dialog"
              aria-modal="true"
              aria-label={`Detail pesanan ${selectedOrder.orderCode}`}
              className="relative z-10 w-full max-w-lg max-h-[88vh] bg-white rounded-t-3xl shadow-2xl flex flex-col overflow-hidden"
            >
              <div className="pt-3 pb-2 px-5 flex items-center justify-between border-b border-slate-100 shrink-0">
                <div className="w-10" />
                <div className="w-10 h-1.5 rounded-full bg-slate-300" />
                <button
                  type="button"
                  onClick={() => setMobileSheetOpen(false)}
                  aria-label="Tutup detail pesanan"
                  className="w-9 h-9 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center hover:bg-slate-200"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="p-5 overflow-y-auto pb-safe">
                <OrderDetailContent
                  order={selectedOrder}
                  onOrderUpdated={(updated) =>
                    setOrders((prev) =>
                      prev.map((o) => (o.id === updated.id ? updated : o)),
                    )
                  }
                />
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
