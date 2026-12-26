import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, MotionConfig, motion } from 'motion/react';
import {
  Compass,
  Home,
  LogIn,
  Settings,
  ShieldCheck,
  UserRound,
} from 'lucide-react';
import type {
  AuthRole,
  Order,
  ScheduleSlotWithCleaner,
  ServicePackage,
  UserProfile,
} from './types.ts';
import { apiFetch, getSessionToken, setSessionToken } from './lib/format.ts';
import {
  PreferencesProvider,
  usePreferences,
} from './contexts/PreferencesContext.tsx';
import { SettingsDrawer } from './components/SettingsDrawer.tsx';
import { ApjbLogo } from './components/ApjbLogo.tsx';
import { AuthPortal } from './components/AuthPortal.tsx';
import { BookingFlow } from './components/BookingFlow.tsx';
import { ProfileView } from './components/ProfileView.tsx';
import { HowItWorksView } from './components/HowItWorksView.tsx';
import { AdminPanel } from './components/AdminPanel.tsx';

type ActiveView = 'booking' | 'profile' | 'how-it-works' | 'admin' | 'login';

const VIEW_TRANSITION = {
  initial: { opacity: 0, scale: 0.96, y: 10 },
  animate: { opacity: 1, scale: 1, y: 0 },
  exit: { opacity: 0, scale: 0.97, y: -8 },
  transition: { duration: 0.24, ease: [0.16, 1, 0.3, 1] as const },
};

export default function App() {
  return (
    <PreferencesProvider>
      <AppShell />
    </PreferencesProvider>
  );
}

function AppShell() {
  const { prefs, t } = usePreferences();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [view, setView] = useState<ActiveView>('booking');
  const [loginInitialRole, setLoginInitialRole] =
    useState<AuthRole>('customer');
  const [loginCustomerMode, setLoginCustomerMode] = useState<
    'login' | 'register'
  >('register');
  const [gateNotice, setGateNotice] = useState<string | null>(null);
  const [draftPackageIds, setDraftPackageIds] = useState<string[]>([]);

  const [packages, setPackages] = useState<ServicePackage[]>([]);
  const [slots, setSlots] = useState<ScheduleSlotWithCleaner[]>([]);
  const [loadingInitial, setLoadingInitial] = useState(true);

  const [authRole, setAuthRole] = useState<AuthRole | null>(null);
  const [currentUser, setCurrentUser] = useState<UserProfile | null>(null);
  const [verifiedPhone, setVerifiedPhone] = useState<string | null>(null);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);

  const fetchCatalog = useCallback(async () => {
    try {
      const [pkgRes, slotRes] = await Promise.all([
        apiFetch<{ packages: ServicePackage[] }>('/api/packages'),
        apiFetch<{ slots: ScheduleSlotWithCleaner[] }>('/api/slots'),
      ]);
      setPackages(pkgRes.packages);
      setSlots(slotRes.slots);
    } catch {
      // ignore transient error
    }
  }, []);

  useEffect(() => {
    let active = true;
    async function init() {
      setLoadingInitial(true);
      try {
        const token = getSessionToken();
        const [pkgRes, slotRes, meRes] = await Promise.all([
          apiFetch<{ packages: ServicePackage[] }>('/api/packages'),
          apiFetch<{ slots: ScheduleSlotWithCleaner[] }>('/api/slots'),
          token
            ? apiFetch<{
                authenticated: boolean;
                role: AuthRole | null;
                phone: string | null;
                email: string | null;
                user: UserProfile | null;
              }>('/api/auth/me')
            : Promise.resolve({
                authenticated: false,
                role: null,
                phone: null,
                email: null,
                user: null,
              }),
        ]);

        if (!active) return;
        setPackages(pkgRes.packages);
        setSlots(slotRes.slots);
        if (meRes.authenticated && meRes.role === 'admin') {
          setAuthRole('admin');
          setAdminEmail(meRes.email);
          setView('admin');
        } else if (meRes.authenticated && meRes.phone) {
          setAuthRole('customer');
          setVerifiedPhone(meRes.phone);
          setCurrentUser(meRes.user);
          setView('booking');
        } else {
          setView('booking');
        }
      } finally {
        if (active) setLoadingInitial(false);
      }
    }
    init();
    return () => {
      active = false;
    };
  }, []);

  const handleCustomerAuthSuccess = (user: UserProfile | null, phone: string) => {
    if (phone) {
      setAuthRole('customer');
      setAdminEmail(null);
      setVerifiedPhone(phone);
      setCurrentUser(user);
      setGateNotice(null);
    } else {
      setAuthRole(null);
      setVerifiedPhone(null);
      setCurrentUser(null);
      setSettingsOpen(false);
      setLoginInitialRole('customer');
      setLoginCustomerMode('login');
      setView('login');
    }
  };

  const handleLoginMenuCustomerSuccess = (
    user: UserProfile | null,
    phone: string,
  ) => {
    handleCustomerAuthSuccess(user, phone);
    setView('booking');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSwitchCustomerAccount = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setSettingsOpen(false);
    setSessionToken(null);
    setAuthRole(null);
    setVerifiedPhone(null);
    setCurrentUser(null);
    setGateNotice(null);
    setLoginInitialRole('customer');
    setLoginCustomerMode('login');
    setView('login');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleAdminAuthSuccess = (email: string) => {
    setAuthRole('admin');
    setAdminEmail(email);
    setCurrentUser(null);
    setVerifiedPhone(null);
    setGateNotice(null);
    setView('admin');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogoutAdmin = async () => {
    try {
      await apiFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setSettingsOpen(false);
    setSessionToken(null);
    setAuthRole(null);
    setAdminEmail(null);
    setGateNotice(null);
    setLoginInitialRole('admin');
    setView('login');
  };

  const handleSettingsLogout = async () => {
    setSettingsOpen(false);
    if (authRole === 'admin') {
      await handleLogoutAdmin();
    } else {
      await handleSwitchCustomerAccount();
    }
  };

  const handleOrderCreated = (_order: Order, user: UserProfile) => {
    setAuthRole('customer');
    setCurrentUser(user);
    setVerifiedPhone(user.phone);
    setDraftPackageIds([]);
    fetchCatalog();
  };

  const handleRequireCustomerAuth = (notice?: string) => {
    setLoginInitialRole('customer');
    setLoginCustomerMode('register');
    setGateNotice(
      notice ||
        'Silakan daftar atau masuk akun terlebih dahulu untuk memesan layanan APJB.',
    );
    setView('login');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const navigateTo = (nextView: ActiveView, roleHint?: AuthRole) => {
    if (nextView === 'admin' && authRole !== 'admin') {
      setGateNotice(null);
      setLoginInitialRole('admin');
      setView('login');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (nextView === 'login') {
      setLoginInitialRole(roleHint ?? 'customer');
      if ((roleHint ?? 'customer') === 'customer') {
        setLoginCustomerMode('register');
      }
      setGateNotice(null);
    } else {
      setGateNotice(null);
    }
    setView(nextView);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const firstName = currentUser?.name?.trim().split(/\s+/)[0] || null;

  const appTabs: {
    id: ActiveView;
    mobileLabel: string;
    desktopLabel: string;
    icon: typeof Home;
  }[] = [
    {
      id: 'booking',
      mobileLabel: t.nav.booking,
      desktopLabel: t.nav.booking,
      icon: Home,
    },
    {
      id: 'how-it-works',
      mobileLabel: t.nav.guide,
      desktopLabel: t.nav.guide,
      icon: Compass,
    },
    {
      id: 'profile',
      mobileLabel: t.nav.profile,
      desktopLabel: t.nav.profile,
      icon: UserRound,
    },
    {
      id: 'admin',
      mobileLabel: t.nav.admin,
      desktopLabel: t.nav.admin,
      icon: ShieldCheck,
    },
  ];

  const handleAccountAction = () => {
    if (authRole === 'admin') {
      navigateTo(view === 'admin' ? 'booking' : 'admin');
    } else if (firstName) {
      navigateTo(view === 'profile' ? 'booking' : 'profile');
    } else {
      navigateTo('login', 'customer');
    }
  };

  const isLoggedIn = Boolean(
    (authRole === 'customer' && currentUser) || authRole === 'admin',
  );

  const accountChipLabel =
    authRole === 'admin'
      ? t.nav.adminActive
      : firstName
      ? firstName
      : t.nav.login;

  return (
    <MotionConfig reducedMotion={prefs.animations ? 'user' : 'always'}>
      <div className="min-h-screen flex flex-col bg-[var(--apjb-canvas)] relative overflow-x-hidden text-[var(--apjb-ink)] transition-colors duration-300">
        {/* Breathing Ambient Aurora Backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none fixed inset-0 overflow-hidden z-0"
        >
          <div className="animate-aurora-a aurora-blob-a absolute -top-32 -left-24 w-[440px] h-[440px] rounded-full blur-3xl" />
          <div className="animate-aurora-b aurora-blob-b absolute top-12 -right-28 w-[480px] h-[480px] rounded-full blur-3xl" />
          <div className="animate-aurora-c aurora-blob-c absolute bottom-10 left-1/3 w-[400px] h-[400px] rounded-full blur-3xl" />
        </div>

        {/* Desktop Left App Rail (Frosted Glass) */}
        <aside
          aria-label="Navigasi Aplikasi"
          className="hidden lg:flex lg:fixed lg:inset-y-0 lg:left-0 lg:w-64 lg:flex-col glass-surface border-r border-[var(--apjb-border)] z-30 shadow-[4px_0_24px_-12px_rgba(10,78,78,0.08)]"
        >
          <div className="px-5 h-[72px] flex items-center border-b border-[var(--apjb-border)]">
            <button
              type="button"
              onClick={() => navigateTo('booking')}
              className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--apjb-mid)] rounded-xl cursor-pointer"
            >
              <ApjbLogo size="sm" />
            </button>
          </div>

          <nav className="flex-1 px-3 py-5 space-y-1.5 overflow-y-auto">
            {appTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive =
                view === tab.id ||
                (tab.id === 'admin' &&
                  view === 'login' &&
                  loginInitialRole === 'admin');
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => navigateTo(tab.id)}
                  className={`relative w-full flex items-center gap-3 px-3.5 min-h-[48px] rounded-2xl text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                    isActive
                      ? 'text-white'
                      : 'text-slate-600 hover:bg-slate-500/[0.06] hover:text-slate-900'
                  }`}
                >
                  {isActive && (
                    <motion.span
                      layoutId="desktopNavPill"
                      transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-2xl brand-gradient shadow-md"
                    />
                  )}
                  <Icon
                    className={`relative z-10 w-[19px] h-[19px] shrink-0 transition-transform ${
                      isActive ? 'text-white/95 scale-105' : 'text-slate-400'
                    }`}
                  />
                  <span className="relative z-10">{tab.desktopLabel}</span>
                </button>
              );
            })}

            {/* Settings Button in Left Rail (visible only when logged in) */}
            {isLoggedIn && (
              <div className="pt-3 mt-3 border-t border-[var(--apjb-border)]">
                <button
                  type="button"
                  onClick={() => setSettingsOpen(true)}
                  className="w-full flex items-center gap-3 px-3.5 min-h-[46px] rounded-2xl text-sm font-semibold text-slate-600 hover:bg-slate-500/[0.06] hover:text-slate-900 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Settings className="w-[19px] h-[19px] text-slate-400 shrink-0" />
                  <span>{t.nav.settings}</span>
                </button>
              </div>
            )}
          </nav>

          {/* Compact App Account Footer */}
          <div className="p-3 border-t border-[var(--apjb-border)]">
            <motion.button
              whileTap={{ scale: 0.98 }}
              type="button"
              onClick={handleAccountAction}
              className="w-full flex items-center gap-3 p-3 rounded-2xl card-luminous hover:brightness-[0.99] transition-all text-left cursor-pointer"
            >
              <div className="w-10 h-10 rounded-xl brand-gradient text-white flex items-center justify-center shrink-0 overflow-hidden shadow-sm">
                {authRole === 'admin' ? (
                  <ShieldCheck className="w-4 h-4" />
                ) : currentUser?.avatarUrl ? (
                  <img
                    src={currentUser.avatarUrl}
                    alt={currentUser.name}
                    className="w-full h-full object-cover"
                  />
                ) : firstName ? (
                  <UserRound className="w-4 h-4" />
                ) : (
                  <LogIn className="w-4 h-4" />
                )}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-xs font-bold text-slate-900 truncate">
                  {authRole === 'admin'
                    ? t.nav.admin
                    : currentUser?.name || t.nav.login}
                </p>
                <p className="text-[11px] text-slate-500 truncate">
                  {authRole === 'admin'
                    ? adminEmail || 'admin@apjb.id'
                    : currentUser?.phone || t.nav.accountAccess}
                </p>
              </div>
            </motion.button>
          </div>
        </aside>

        {/* Mobile Compact Top App Bar (52px frosted glass) */}
        <header className="lg:hidden sticky top-0 z-30 h-[52px] glass-surface border-b border-[var(--apjb-border)] px-4 flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => navigateTo('booking')}
            className="text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--apjb-mid)] rounded-xl shrink-0"
          >
            <ApjbLogo size="sm" />
          </button>

          <div className="flex items-center gap-2 shrink-0">
            {isLoggedIn && (
              <motion.button
                whileTap={{ scale: 0.92 }}
                type="button"
                onClick={() => setSettingsOpen(true)}
                aria-label={t.nav.settings}
                className="w-9 h-9 rounded-xl card-luminous text-slate-700 flex items-center justify-center shrink-0 cursor-pointer"
              >
                <Settings className="w-[17px] h-[17px]" />
              </motion.button>
            )}

            {view !== 'login' && (
              <motion.button
                whileTap={{ scale: 0.95 }}
                type="button"
                onClick={handleAccountAction}
                className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-xl brand-gradient text-white text-xs font-semibold shadow-sm whitespace-nowrap shrink-0 cursor-pointer"
              >
                {authRole === 'admin' ? (
                  <ShieldCheck className="w-3.5 h-3.5" />
                ) : currentUser?.avatarUrl ? (
                  <img
                    src={currentUser.avatarUrl}
                    alt={currentUser.name}
                    className="w-4 h-4 rounded-md object-cover shrink-0 ring-1 ring-white/50"
                  />
                ) : firstName ? (
                  <UserRound className="w-3.5 h-3.5" />
                ) : (
                  <LogIn className="w-3.5 h-3.5" />
                )}
                <span>{accountChipLabel}</span>
              </motion.button>
            )}
          </div>
        </header>

        {/* Main App Viewport */}
        <main className="relative z-10 flex-1 lg:pl-64 pb-24 lg:pb-12">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 pt-4 sm:pt-7">
            {loadingInitial ? (
              <div className="space-y-4">
                <div className="h-52 rounded-3xl bg-white/80 animate-pulse shadow-sm" />
                <div className="h-32 rounded-3xl bg-white/80 animate-pulse shadow-sm" />
                <div className="h-32 rounded-3xl bg-white/80 animate-pulse shadow-sm" />
              </div>
            ) : (
              <AnimatePresence mode="wait">
                {view === 'login' && (
                  <motion.div
                    key="view-login"
                    {...VIEW_TRANSITION}
                    style={{ transformOrigin: 'center top' }}
                  >
                    <AuthPortal
                      initialRole={loginInitialRole}
                      initialCustomerMode={loginCustomerMode}
                      gateNotice={gateNotice}
                      onCustomerAuthenticated={handleLoginMenuCustomerSuccess}
                      onAdminAuthenticated={handleAdminAuthSuccess}
                    />
                  </motion.div>
                )}

                {view === 'booking' && (
                  <motion.div
                    key="view-booking"
                    {...VIEW_TRANSITION}
                    style={{ transformOrigin: 'center top' }}
                  >
                    <BookingFlow
                      packages={packages}
                      slots={slots}
                      currentUser={currentUser}
                      verifiedPhone={verifiedPhone}
                      isAuthenticated={authRole === 'customer'}
                      selectedPkgIds={draftPackageIds}
                      onSelectedPkgIdsChange={setDraftPackageIds}
                      onRequireAuth={() => handleRequireCustomerAuth()}
                      onOrderCreated={handleOrderCreated}
                      onNavigateToOrders={() => navigateTo('profile')}
                      onSwitchAccount={handleSwitchCustomerAccount}
                    />
                  </motion.div>
                )}

                {view === 'profile' && (
                  <motion.div
                    key="view-profile"
                    {...VIEW_TRANSITION}
                    style={{ transformOrigin: 'center top' }}
                  >
                    <ProfileView
                      currentUser={currentUser}
                      verifiedPhone={verifiedPhone}
                      onAuthSuccess={handleCustomerAuthSuccess}
                      onProfileUpdated={(updatedUser) => {
                        setCurrentUser(updatedUser);
                        setVerifiedPhone(updatedUser.phone);
                      }}
                      onStartBooking={() => navigateTo('booking')}
                      onNavigateToLogin={() => navigateTo('login', 'customer')}
                    />
                  </motion.div>
                )}

                {view === 'how-it-works' && (
                  <motion.div
                    key="view-how"
                    {...VIEW_TRANSITION}
                    style={{ transformOrigin: 'center top' }}
                  >
                    <HowItWorksView onStartBooking={() => navigateTo('booking')} />
                  </motion.div>
                )}

                {view === 'admin' && authRole === 'admin' && (
                  <motion.div
                    key="view-admin"
                    {...VIEW_TRANSITION}
                    style={{ transformOrigin: 'center top' }}
                  >
                    <AdminPanel
                      packages={packages}
                      slots={slots}
                      adminEmail={adminEmail}
                      onLogoutAdmin={handleLogoutAdmin}
                      onDataChanged={fetchCatalog}
                    />
                  </motion.div>
                )}
              </AnimatePresence>
            )}
          </div>
        </main>

        {/* Mobile Fixed Bottom Tab Bar (60px height — Thumb Zone Navigation) */}
        <nav
          aria-label="Navigasi Bawah Aplikasi"
          className="lg:hidden fixed bottom-0 left-0 right-0 z-40 glass-surface border-t border-[var(--apjb-border)] pb-safe shadow-[0_-8px_28px_-14px_rgba(10,78,78,0.18)]"
        >
          <div className="grid grid-cols-4 items-center h-[60px] max-w-lg mx-auto px-1">
            {appTabs.map((tab) => {
              const Icon = tab.icon;
              const isActive =
                view === tab.id ||
                (tab.id === 'admin' &&
                  view === 'login' &&
                  loginInitialRole === 'admin');
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => navigateTo(tab.id)}
                  className={`relative flex flex-col items-center justify-center h-full min-h-[44px] rounded-2xl transition-colors active:scale-95 cursor-pointer ${
                    isActive
                      ? 'text-[var(--apjb-mid)]'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  {isActive && (
                    <>
                      <motion.span
                        layoutId="mobileBottomTab"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute top-0 w-9 h-[3px] rounded-full brand-gradient"
                      />
                      <motion.span
                        layoutId="mobileBottomGlow"
                        transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                        className="absolute inset-x-2 inset-y-1.5 rounded-2xl bg-[var(--apjb-mid)]/10 -z-10"
                      />
                    </>
                  )}
                  <motion.div
                    animate={{ y: isActive ? -1.5 : 0, scale: isActive ? 1.06 : 1 }}
                    transition={{ type: 'spring', stiffness: 400, damping: 24 }}
                  >
                    <Icon
                      className={`w-[20px] h-[20px] ${
                        isActive ? 'stroke-[2.3]' : 'stroke-[1.8]'
                      }`}
                    />
                  </motion.div>
                  <span
                    className={`text-[10px] tracking-tight mt-0.5 ${
                      isActive ? 'font-bold' : 'font-medium'
                    }`}
                  >
                    {tab.mobileLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </nav>

        <SettingsDrawer
          open={settingsOpen && isLoggedIn}
          onClose={() => setSettingsOpen(false)}
          authRole={authRole}
          currentUser={currentUser}
          verifiedPhone={verifiedPhone}
          adminEmail={adminEmail}
          onProfileUpdated={(updatedUser) => {
            setCurrentUser(updatedUser);
            setVerifiedPhone(updatedUser.phone);
          }}
          onLogout={handleSettingsLogout}
          onOpenGuide={() => navigateTo('how-it-works')}
        />
      </div>
    </MotionConfig>
  );
}
