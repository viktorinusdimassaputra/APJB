import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

export type AppLanguage = 'id' | 'en';
export type AppTheme = 'lagoon' | 'lavender' | 'sunset' | 'sakura' | 'matcha';
export type AppMode = 'light' | 'dark';
export type AppFontSize = 'sm' | 'md' | 'lg';

export interface AppPreferences {
  language: AppLanguage;
  theme: AppTheme;
  mode: AppMode;
  fontSize: AppFontSize;
  animations: boolean;
  glass: boolean;
}

export interface ThemePreset {
  id: AppTheme;
  labelId: string;
  labelEn: string;
  swatch: string;
  deep: string;
  mid: string;
  accent: string;
}

export const THEME_PRESETS: ThemePreset[] = [
  {
    id: 'lagoon',
    labelId: 'Lagoon',
    labelEn: 'Lagoon',
    swatch: 'linear-gradient(135deg, #0A4E4E 0%, #0F766E 55%, #0E7490 100%)',
    deep: '#0A4E4E',
    mid: '#0F766E',
    accent: '#0E7490',
  },
  {
    id: 'lavender',
    labelId: 'Lavender',
    labelEn: 'Lavender',
    swatch: 'linear-gradient(135deg, #3B2F63 0%, #6D28D9 55%, #7C3AED 100%)',
    deep: '#3B2F63',
    mid: '#6D28D9',
    accent: '#7C3AED',
  },
  {
    id: 'sunset',
    labelId: 'Sunset',
    labelEn: 'Sunset',
    swatch: 'linear-gradient(135deg, #9A3412 0%, #EA580C 55%, #F59E0B 100%)',
    deep: '#9A3412',
    mid: '#EA580C',
    accent: '#F59E0B',
  },
  {
    id: 'sakura',
    labelId: 'Sakura',
    labelEn: 'Sakura',
    swatch: 'linear-gradient(135deg, #831843 0%, #DB2777 55%, #EC4899 100%)',
    deep: '#831843',
    mid: '#DB2777',
    accent: '#EC4899',
  },
  {
    id: 'matcha',
    labelId: 'Matcha',
    labelEn: 'Matcha',
    swatch: 'linear-gradient(135deg, #14532D 0%, #15803D 55%, #10B981 100%)',
    deep: '#14532D',
    mid: '#15803D',
    accent: '#10B981',
  },
];

export const DEFAULT_PREFERENCES: AppPreferences = {
  language: 'id',
  theme: 'lagoon',
  mode: 'light',
  fontSize: 'md',
  animations: true,
  glass: true,
};

const STORAGE_KEY = 'apjb_preferences_v1';

const DICT = {
  id: {
    nav: {
      booking: 'Beranda',
      guide: 'Panduan',
      profile: 'Profil',
      admin: 'Admin',
      settings: 'Pengaturan',
      login: 'Daftar / Masuk',
      adminActive: 'Admin Aktif',
      accountAccess: 'Akses akun APJB',
    },
    home: {
      helloGuest: 'Halo!',
      helloUser: 'Halo,',
      loginToBook: 'Login untuk mulai memesan',
      setRoomAddress: 'Atur alamat kamar kos',
      switchAccount: 'Ganti Akun',
      heroTag: 'APJB · Kos & Kontrakan',
      heroTitleLine1: 'Kamar bersih.',
      heroTitleLine2: 'Tanpa capek.',
      startFrom: 'Mulai',
      trustKtp: 'Petugas KTP',
      trustPrivate: 'Zona Privat',
      trustProof: 'Before-After',
      stepPackage: '1. Paket',
      stepSchedule: '2. Jadwal',
      stepConfirm: '3. Konfirmasi',
      choosePackage: 'Pilih Paket',
      selectedCount: 'dipilih',
      loginBanner: 'Login dulu untuk menjadwalkan layanan.',
      nextSchedule: 'Lanjut Jadwal',
      loginToOrder: 'Masuk untuk Pesan',
      summary: 'Ringkasan',
      noPackageYet: 'Belum ada paket dipilih.',
      chooseSchedule: 'Pilih Jadwal',
      privateZone: 'Zona Privat',
      privateZoneHint: 'Area yang jangan disentuh',
      confirm: 'Konfirmasi',
      orderNow: 'Pesan Sekarang',
      processing: 'Memproses...',
      payOnSite: 'Bayar di Tempat',
      afterDone: 'Setelah selesai',
      orderReady: 'Pesanan Siap!',
      viewInProfile: 'Lihat di Profil',
      orderAgain: 'Pesan Lagi',
    },
    guide: {
      title: 'Panduan',
      subtitle: 'Tiga langkah singkat.',
      step1Title: 'Pilih Paket',
      step1Desc: 'Harga jelas sejak awal.',
      step2Title: 'Jadwal & Privat',
      step2Desc: 'Tandai barang pribadi.',
      step3Title: 'Konfirmasi',
      step3Desc: 'Cek petugas KTP & beres.',
      g1Title: 'Petugas KTP',
      g1Desc: 'Terverifikasi admin',
      g2Title: 'Zona Privat',
      g2Desc: 'Barang aman terjaga',
      g3Title: 'Before-After',
      g3Desc: 'Bukti foto privat',
      g4Title: 'Bayar di Tempat',
      g4Desc: 'Tanpa biaya tambahan',
      cta: 'Pesan Sekarang',
    },
    profile: {
      myProfile: 'Profil Saya',
      guestDesc: 'Masuk untuk melihat akun, riwayat, dan foto before-after.',
      editProfile: 'Ubah Profil',
      cancel: 'Batal',
      logout: 'Keluar',
      verified: 'Terverifikasi',
      since: 'Sejak',
      changePhoto: 'Ganti Foto',
      uploadPhoto: 'Unggah Foto',
      removePhoto: 'Hapus Foto',
      total: 'Total',
      active: 'Aktif',
      completed: 'Selesai',
      history: 'Riwayat',
      order: 'Pesan',
      all: 'Semua',
      emptyOrders: 'Belum ada pesanan',
      orderNow: 'Pesan Sekarang',
      settingsBtn: 'Pengaturan',
    },
    admin: {
      title: 'Admin',
      logout: 'Keluar',
      orders: 'Pesanan',
      active: 'Aktif',
      slots: 'Slot',
      cleaners: 'Petugas',
      packages: 'Paket',
      schedule: 'Jadwal',
      searchPlaceholder: 'Cari pesanan...',
      noOrders: 'Tidak ada pesanan',
    },
    settings: {
      title: 'Pengaturan',
      subtitle: 'Sesuaikan tampilan aplikasi sesuai seleramu.',
      language: 'Bahasa',
      themeColor: 'Tema Warna',
      appearance: 'Mode Tampilan',
      light: 'Terang',
      dark: 'Gelap',
      fontSize: 'Ukuran Teks',
      small: 'Kecil',
      normal: 'Normal',
      large: 'Besar',
      visualEffects: 'Efek Visual',
      animations: 'Animasi & Kilau',
      animationsHint: 'Efek aurora & kilau tombol',
      glassEffect: 'Efek Kaca (Glass)',
      glassHint: 'Lapisan transparan lembut',
      reset: 'Kembalikan ke Default',
      resetDone: 'Pengaturan dikembalikan ke default.',
      close: 'Tutup',
    },
  },
  en: {
    nav: {
      booking: 'Home',
      guide: 'Guide',
      profile: 'Profile',
      admin: 'Admin',
      settings: 'Settings',
      login: 'Sign Up / In',
      adminActive: 'Admin Active',
      accountAccess: 'APJB Account',
    },
    home: {
      helloGuest: 'Hello!',
      helloUser: 'Hi,',
      loginToBook: 'Sign in to start booking',
      setRoomAddress: 'Set your room address',
      switchAccount: 'Switch Account',
      heroTag: 'APJB · Room Cleaning',
      heroTitleLine1: 'Spotless room.',
      heroTitleLine2: 'Zero hassle.',
      startFrom: 'From',
      trustKtp: 'ID Verified',
      trustPrivate: 'Private Zone',
      trustProof: 'Before-After',
      stepPackage: '1. Package',
      stepSchedule: '2. Schedule',
      stepConfirm: '3. Confirm',
      choosePackage: 'Choose Package',
      selectedCount: 'selected',
      loginBanner: 'Please sign in first to schedule a cleaning.',
      nextSchedule: 'Pick Schedule',
      loginToOrder: 'Sign In to Book',
      summary: 'Summary',
      noPackageYet: 'No package selected yet.',
      chooseSchedule: 'Pick Schedule',
      privateZone: 'Private Zone',
      privateZoneHint: 'Items not to be touched',
      confirm: 'Confirm',
      orderNow: 'Book Now',
      processing: 'Processing...',
      payOnSite: 'Pay on Site',
      afterDone: 'After completion',
      orderReady: 'Order Ready!',
      viewInProfile: 'View in Profile',
      orderAgain: 'Book Again',
    },
    guide: {
      title: 'Guide',
      subtitle: 'Three quick steps.',
      step1Title: 'Pick Package',
      step1Desc: 'Clear pricing upfront.',
      step2Title: 'Schedule & Privacy',
      step2Desc: 'Mark private items.',
      step3Title: 'Confirm',
      step3Desc: 'Check cleaner & done.',
      g1Title: 'ID Verified',
      g1Desc: 'Screened by admin',
      g2Title: 'Private Zone',
      g2Desc: 'Belongings protected',
      g3Title: 'Before-After',
      g3Desc: 'Private photo proof',
      g4Title: 'Pay on Site',
      g4Desc: 'No hidden fees',
      cta: 'Book Now',
    },
    profile: {
      myProfile: 'My Profile',
      guestDesc: 'Sign in to view your account, history, and before-after photos.',
      editProfile: 'Edit Profile',
      cancel: 'Cancel',
      logout: 'Sign Out',
      verified: 'Verified',
      since: 'Since',
      changePhoto: 'Change Photo',
      uploadPhoto: 'Upload Photo',
      removePhoto: 'Remove Photo',
      total: 'Total',
      active: 'Active',
      completed: 'Done',
      history: 'History',
      order: 'Book',
      all: 'All',
      emptyOrders: 'No orders yet',
      orderNow: 'Book Now',
      settingsBtn: 'Settings',
    },
    admin: {
      title: 'Admin',
      logout: 'Sign Out',
      orders: 'Orders',
      active: 'Active',
      slots: 'Slots',
      cleaners: 'Staff',
      packages: 'Packages',
      schedule: 'Schedule',
      searchPlaceholder: 'Search orders...',
      noOrders: 'No orders found',
    },
    settings: {
      title: 'Settings',
      subtitle: 'Customize the app appearance to your liking.',
      language: 'Language',
      themeColor: 'Color Theme',
      appearance: 'Appearance',
      light: 'Light',
      dark: 'Dark',
      fontSize: 'Text Size',
      small: 'Small',
      normal: 'Normal',
      large: 'Large',
      visualEffects: 'Visual Effects',
      animations: 'Animations & Glow',
      animationsHint: 'Aurora drift & button shimmer',
      glassEffect: 'Glass Effect',
      glassHint: 'Soft translucent surfaces',
      reset: 'Reset to Default',
      resetDone: 'Settings reset to default.',
      close: 'Close',
    },
  },
} as const;

export type TranslationDict = typeof DICT.id;

interface PreferencesContextValue {
  prefs: AppPreferences;
  t: TranslationDict;
  updatePrefs: (patch: Partial<AppPreferences>) => void;
  resetPrefs: () => void;
}

const PreferencesContext = createContext<PreferencesContextValue | null>(null);

function loadPreferences(): AppPreferences {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_PREFERENCES;
    const parsed = JSON.parse(raw) as Partial<AppPreferences>;
    return {
      language: parsed.language === 'en' ? 'en' : 'id',
      theme: THEME_PRESETS.some((p) => p.id === parsed.theme)
        ? (parsed.theme as AppTheme)
        : 'lagoon',
      mode: parsed.mode === 'dark' ? 'dark' : 'light',
      fontSize:
        parsed.fontSize === 'sm' || parsed.fontSize === 'lg'
          ? parsed.fontSize
          : 'md',
      animations: typeof parsed.animations === 'boolean' ? parsed.animations : true,
      glass: typeof parsed.glass === 'boolean' ? parsed.glass : true,
    };
  } catch {
    return DEFAULT_PREFERENCES;
  }
}

export function PreferencesProvider({ children }: { children: ReactNode }) {
  const [prefs, setPrefs] = useState<AppPreferences>(loadPreferences);

  useEffect(() => {
    const root = document.documentElement;
    root.setAttribute('data-theme', prefs.theme);
    root.setAttribute('data-mode', prefs.mode);
    root.setAttribute('data-motion', prefs.animations ? 'on' : 'off');
    root.setAttribute('data-glass', prefs.glass ? 'on' : 'off');
    root.lang = prefs.language;

    root.style.fontSize =
      prefs.fontSize === 'sm' ? '15px' : prefs.fontSize === 'lg' ? '17px' : '16px';

    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch {
      // ignore storage quota errors
    }

    const themePreset =
      THEME_PRESETS.find((p) => p.id === prefs.theme) ?? THEME_PRESETS[0];
    const metaTheme = document.querySelector('meta[name="theme-color"]');
    if (metaTheme) {
      metaTheme.setAttribute(
        'content',
        prefs.mode === 'dark' ? '#0B1220' : themePreset.deep,
      );
    }
  }, [prefs]);

  const updatePrefs = useCallback((patch: Partial<AppPreferences>) => {
    setPrefs((prev) => ({ ...prev, ...patch }));
  }, []);

  const resetPrefs = useCallback(() => {
    setPrefs(DEFAULT_PREFERENCES);
  }, []);

  const value = useMemo<PreferencesContextValue>(
    () => ({
      prefs,
      t: DICT[prefs.language] as unknown as TranslationDict,
      updatePrefs,
      resetPrefs,
    }),
    [prefs, updatePrefs, resetPrefs],
  );

  return (
    <PreferencesContext.Provider value={value}>
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences(): PreferencesContextValue {
  const ctx = useContext(PreferencesContext);
  if (!ctx) {
    throw new Error('usePreferences must be used within PreferencesProvider');
  }
  return ctx;
}
