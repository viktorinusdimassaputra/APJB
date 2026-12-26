import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Mail,
  MapPin,
  Phone,
  UserCheck,
  UserRound,
} from 'lucide-react';
import type { AuthRole, UserProfile } from '../types.ts';
import { apiFetch, setSessionToken } from '../lib/format.ts';
import { ApjbLogo } from './ApjbLogo.tsx';

interface AuthPortalProps {
  initialRole?: AuthRole;
  initialCustomerMode?: 'login' | 'register';
  gateNotice?: string | null;
  onCustomerAuthenticated: (user: UserProfile | null, phone: string) => void;
  onAdminAuthenticated: (email: string) => void;
  onCancel?: () => void;
}

type CustomerMode = 'login' | 'register' | 'forgot';

function GoogleGlyph() {
  return (
    <svg viewBox="0 0 24 24" className="w-4 h-4 shrink-0" aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 10.2v3.9h5.4c-.2 1.3-1.5 3.8-5.4 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.3 14.6 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.5 0 9.2-3.9 9.2-9.4 0-.6-.1-1.1-.2-1.6H12z"
      />
      <path
        fill="#34A853"
        d="M3.5 7.4l3.2 2.3C7.5 7.7 9.6 6.2 12 6.2c1.9 0 3.1.8 3.8 1.5l2.6-2.5C16.7 3.3 14.6 2.4 12 2.4 8.3 2.4 5.1 4.5 3.5 7.4z"
      />
      <path
        fill="#FBBC05"
        d="M12 21.6c2.5 0 4.7-.8 6.3-2.3l-2.9-2.4c-.8.6-1.9 1-3.4 1-3.8 0-5.1-2.5-5.4-3.7l-3.2 2.5C5 19.6 8.2 21.6 12 21.6z"
      />
      <path
        fill="#4285F4"
        d="M21.2 12.2c0-.6-.1-1.1-.2-1.6H12v3.9h5.4c-.3 1.4-1.2 2.4-2.4 3.1l2.9 2.4c1.7-1.6 3.3-4 3.3-7.8z"
      />
    </svg>
  );
}

export function AuthPortal({
  initialRole = 'customer',
  initialCustomerMode = 'register',
  gateNotice = null,
  onCustomerAuthenticated,
  onAdminAuthenticated,
}: AuthPortalProps) {
  const [role, setRole] = useState<AuthRole>(initialRole);
  const [customerMode, setCustomerMode] = useState<CustomerMode>(
    initialCustomerMode,
  );

  // Customer Login states
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPass, setShowLoginPass] = useState(false);

  // Customer Register states (Google + Password)
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regName, setRegName] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regAddress, setRegAddress] = useState('');
  const [showRegPass, setShowRegPass] = useState(false);

  // Forgot Password states
  const [forgotEmail, setForgotEmail] = useState('');
  const [resetRequestedEmail, setResetRequestedEmail] = useState<string | null>(
    null,
  );
  const [devResetCodeHint, setDevResetCodeHint] = useState<string | null>(null);
  const [resetCodeInput, setResetCodeInput] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');

  // Admin Login / First-run Setup states
  const [adminStatusLoading, setAdminStatusLoading] = useState(false);
  const [adminEnvConfigured, setAdminEnvConfigured] = useState(false);
  const [adminNeedsSetup, setAdminNeedsSetup] = useState(false);
  const [adminEmail, setAdminEmail] = useState('admin@apjb.id');
  const [adminPassword, setAdminPassword] = useState('');
  const [adminConfirmPassword, setAdminConfirmPassword] = useState('');
  const [showAdminPass, setShowAdminPass] = useState(false);

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    setRole(initialRole);
    setErrorMsg(null);
    setSuccessMsg(null);
  }, [initialRole]);

  useEffect(() => {
    setCustomerMode(initialCustomerMode);
  }, [initialCustomerMode]);

  useEffect(() => {
    if (role !== 'admin') return;
    let active = true;
    setAdminStatusLoading(true);
    apiFetch<{
      envConfigured: boolean;
      needsSetup: boolean;
      adminEmailHint: string | null;
    }>('/api/auth/admin-status')
      .then((res) => {
        if (!active) return;
        setAdminEnvConfigured(res.envConfigured);
        setAdminNeedsSetup(res.needsSetup);
        if (res.adminEmailHint) {
          setAdminEmail(res.adminEmailHint);
        }
      })
      .catch(() => {
        // ignore
      })
      .finally(() => {
        if (active) setAdminStatusLoading(false);
      });
    return () => {
      active = false;
    };
  }, [role]);

  const clearNotices = () => {
    setErrorMsg(null);
    setSuccessMsg(null);
  };

  const handleUseGooglePreset = (target: 'login' | 'register') => {
    clearNotices();
    if (target === 'register') {
      if (!regEmail) {
        setRegEmail('mahasiswa.kos@gmail.com');
      }
      setSuccessMsg(
        'Silakan lengkapi alamat Email Google Anda dan buat kata sandi akun APJB.',
      );
    } else {
      if (!loginEmail) {
        setLoginEmail('andri.akhmadi@gmail.com');
      }
    }
  };

  const handleCustomerLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    clearNotices();
    setLoading(true);
    try {
      const res = await apiFetch<{
        ok: boolean;
        token: string;
        phone: string;
        user: UserProfile;
      }>('/api/auth/login', {
        method: 'POST',
        body: JSON.stringify({
          email: loginEmail,
          password: loginPassword,
        }),
      });
      setSessionToken(res.token);
      onCustomerAuthenticated(res.user, res.phone);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal masuk.');
    } finally {
      setLoading(false);
    }
  };

  const handleCustomerRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    clearNotices();
    if (regPassword !== regConfirmPassword) {
      setErrorMsg('Konfirmasi kata sandi tidak cocok.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch<{
        ok: boolean;
        token: string;
        phone: string;
        user: UserProfile;
      }>('/api/auth/register', {
        method: 'POST',
        body: JSON.stringify({
          email: regEmail,
          password: regPassword,
          name: regName,
          phone: regPhone,
          address: regAddress,
        }),
      });
      setSessionToken(res.token);
      onCustomerAuthenticated(res.user, res.phone);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal mendaftar.');
    } finally {
      setLoading(false);
    }
  };

  const handleRequestPasswordReset = async (e: React.FormEvent) => {
    e.preventDefault();
    clearNotices();
    setLoading(true);
    try {
      const res = await apiFetch<{
        ok: boolean;
        email: string;
        devResetCode: string;
      }>('/api/auth/forgot-password', {
        method: 'POST',
        body: JSON.stringify({ email: forgotEmail }),
      });
      setResetRequestedEmail(res.email);
      setDevResetCodeHint(res.devResetCode);
      setResetCodeInput('');
      setNewPassword('');
      setConfirmNewPassword('');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal mengirim kode reset.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleSubmitNewPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    clearNotices();
    if (newPassword !== confirmNewPassword) {
      setErrorMsg('Konfirmasi kata sandi baru tidak cocok.');
      return;
    }
    setLoading(true);
    try {
      await apiFetch('/api/auth/reset-password', {
        method: 'POST',
        body: JSON.stringify({
          email: resetRequestedEmail || forgotEmail,
          code: resetCodeInput,
          newPassword,
        }),
      });
      const resetEmail = resetRequestedEmail || forgotEmail;
      setResetRequestedEmail(null);
      setDevResetCodeHint(null);
      setLoginEmail(resetEmail);
      setLoginPassword('');
      setCustomerMode('login');
      setSuccessMsg(
        'Kata sandi berhasil diperbarui. Silakan masuk dengan kata sandi baru Anda.',
      );
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal memperbarui kata sandi.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleDemoAndriLogin = async () => {
    clearNotices();
    setLoading(true);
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
      onCustomerAuthenticated(res.user, res.phone);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Gagal masuk demo.');
    } finally {
      setLoading(false);
    }
  };

  const handleAdminSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    clearNotices();
    if (adminPassword !== adminConfirmPassword) {
      setErrorMsg('Konfirmasi kata sandi admin tidak cocok.');
      return;
    }
    setLoading(true);
    try {
      const res = await apiFetch<{
        ok: boolean;
        token: string;
        email: string;
      }>('/api/auth/admin/setup', {
        method: 'POST',
        body: JSON.stringify({
          email: adminEmail,
          password: adminPassword,
        }),
      });
      setSessionToken(res.token);
      onAdminAuthenticated(res.email);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal mengaktifkan akun admin.',
      );
    } finally {
      setLoading(false);
    }
  };

  const handleAdminLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    clearNotices();
    setLoading(true);
    try {
      const res = await apiFetch<{
        ok: boolean;
        token: string;
        email: string;
      }>('/api/auth/admin/login', {
        method: 'POST',
        body: JSON.stringify({
          email: adminEmail,
          password: adminPassword,
        }),
      });
      setSessionToken(res.token);
      onAdminAuthenticated(res.email);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal masuk sebagai admin.',
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <section className="max-w-xl mx-auto py-2 sm:py-6">
      <div className="card-luminous rounded-3xl overflow-hidden">
        {/* Clean Brand Header: APJB Cleaning-Tools Logo + Role Switcher */}
        <div className="relative overflow-hidden brand-gradient px-6 py-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-12 -right-8 w-44 h-44 rounded-full bg-cyan-300/25 blur-2xl"
          />
          <div className="relative inline-flex items-center bg-white/95 backdrop-blur-sm px-3.5 py-2 rounded-2xl shadow-sm self-start sm:self-auto">
            <ApjbLogo size="md" />
          </div>

          {/* Role Switcher: Customer vs Admin */}
          <div
            role="tablist"
            aria-label="Pilih peran login"
            className="relative inline-flex p-1 bg-slate-950/25 backdrop-blur-sm rounded-xl self-start sm:self-auto"
          >
            <button
              type="button"
              role="tab"
              aria-selected={role === 'customer'}
              onClick={() => {
                setRole('customer');
                clearNotices();
              }}
              className={`relative px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap min-h-[40px] cursor-pointer ${
                role === 'customer'
                  ? 'text-[#0A4E4E]'
                  : 'text-white/90 hover:text-white'
              }`}
            >
              {role === 'customer' && (
                <motion.span
                  layoutId="authRoleTab"
                  transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                  className="absolute inset-0 bg-white rounded-lg shadow-sm"
                />
              )}
              <span className="relative z-10 inline-flex items-center gap-1.5">
                <UserRound className="w-3.5 h-3.5" />
                Customer
              </span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={role === 'admin'}
              onClick={() => {
                setRole('admin');
                clearNotices();
              }}
              className={`relative px-4 py-2 text-xs sm:text-sm font-semibold rounded-lg transition-colors whitespace-nowrap min-h-[40px] cursor-pointer ${
                role === 'admin'
                  ? 'text-[#0A4E4E]'
                  : 'text-white/90 hover:text-white'
              }`}
            >
              {role === 'admin' && (
                <motion.span
                  layoutId="authRoleTab"
                  transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                  className="absolute inset-0 bg-white rounded-lg shadow-sm"
                />
              )}
              <span className="relative z-10 inline-flex items-center gap-1.5">
                <UserCheck className="w-3.5 h-3.5" />
                Admin
              </span>
            </button>
          </div>
        </div>

        {/* Interactive Form Body */}
        <div className="p-6 sm:p-8 space-y-5">
          {gateNotice && (
            <div
              role="status"
              className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs sm:text-sm text-amber-900"
            >
              {gateNotice}
            </div>
          )}

          {errorMsg && (
            <div
              role="alert"
              className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-xs sm:text-sm text-red-800"
            >
              {errorMsg}
            </div>
          )}

          {successMsg && (
            <div
              role="status"
              className="p-3.5 rounded-xl bg-teal-50 border border-teal-200 text-xs sm:text-sm text-teal-800 flex items-start gap-2"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{successMsg}</span>
            </div>
          )}

          <AnimatePresence mode="wait">
            {/* CUSTOMER AUTH */}
            {role === 'customer' && (
              <motion.div
                key={`customer-${customerMode}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="space-y-5"
              >
                {/* Mode Sub-tabs for Masuk / Daftar */}
                {customerMode !== 'forgot' && (
                  <div className="flex items-center gap-5 border-b border-slate-200 text-sm">
                    <button
                      type="button"
                      onClick={() => {
                        setCustomerMode('login');
                        clearNotices();
                      }}
                      className={`pb-2.5 border-b-2 font-semibold transition-colors ${
                        customerMode === 'login'
                          ? 'border-teal-600 text-teal-800'
                          : 'border-transparent text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Masuk Akun
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setCustomerMode('register');
                        clearNotices();
                      }}
                      className={`pb-2.5 border-b-2 font-semibold transition-colors ${
                        customerMode === 'register'
                          ? 'border-teal-600 text-teal-800'
                          : 'border-transparent text-slate-500 hover:text-slate-800'
                      }`}
                    >
                      Daftar Google &amp; Kata Sandi
                    </button>
                  </div>
                )}

                {/* SUB-VIEW 1: CUSTOMER LOGIN */}
                {customerMode === 'login' && (
                  <form onSubmit={handleCustomerLogin} className="space-y-4">
                    <button
                      type="button"
                      onClick={() => handleUseGooglePreset('login')}
                      className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-slate-800 flex items-center justify-center gap-2.5 transition-colors"
                    >
                      <GoogleGlyph />
                      Isi Cepat Akun Google
                    </button>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="login-email"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Email Google
                      </label>
                      <div className="relative">
                        <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                        <input
                          id="login-email"
                          type="email"
                          required
                          value={loginEmail}
                          onChange={(e) => setLoginEmail(e.target.value)}
                          placeholder="nama@gmail.com"
                          className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <label
                          htmlFor="login-password"
                          className="block text-xs font-medium text-slate-700"
                        >
                          Kata Sandi
                        </label>
                        <button
                          type="button"
                          onClick={() => {
                            setForgotEmail(loginEmail);
                            setCustomerMode('forgot');
                            clearNotices();
                          }}
                          className="text-xs font-semibold text-teal-700 hover:underline"
                        >
                          Lupa kata sandi?
                        </button>
                      </div>
                      <div className="relative">
                        <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                        <input
                          id="login-password"
                          type={showLoginPass ? 'text' : 'password'}
                          required
                          value={loginPassword}
                          onChange={(e) => setLoginPassword(e.target.value)}
                          placeholder="Masukkan kata sandi"
                          className="w-full min-h-[44px] pl-10 pr-11 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-teal-600 focus:outline-none focus:ring-2 focus:ring-teal-600/20"
                        />
                        <button
                          type="button"
                          onClick={() => setShowLoginPass((v) => !v)}
                          aria-label={
                            showLoginPass
                              ? 'Sembunyikan kata sandi'
                              : 'Lihat kata sandi'
                          }
                          className="absolute right-2.5 top-2 w-8 h-8 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                        >
                          {showLoginPass ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
                      <motion.button
                        type="submit"
                        whileTap={{ scale: 0.99 }}
                        disabled={loading}
                        className="flex-1 min-h-[46px] px-5 py-2.5 rounded-2xl magic-cta text-white text-sm font-bold disabled:opacity-60 cursor-pointer"
                      >
                        {loading ? 'Memeriksa...' : 'Masuk'}
                      </motion.button>
                      <button
                        type="button"
                        disabled={loading}
                        onClick={handleDemoAndriLogin}
                        className="min-h-[46px] px-4 py-2.5 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs sm:text-sm font-semibold text-slate-800 whitespace-nowrap"
                      >
                        Akun Demo
                      </button>
                    </div>
                  </form>
                )}

                {/* SUB-VIEW 2: CUSTOMER REGISTER (GOOGLE + PASSWORD) */}
                {customerMode === 'register' && (
                  <form onSubmit={handleCustomerRegister} className="space-y-4">
                    <button
                      type="button"
                      onClick={() => handleUseGooglePreset('register')}
                      className="w-full min-h-[44px] px-4 py-2 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-sm font-medium text-slate-800 flex items-center justify-center gap-2.5 transition-colors"
                    >
                      <GoogleGlyph />
                      Daftar dengan Akun Google &amp; Kata Sandi
                    </button>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                      <div className="space-y-1">
                        <label
                          htmlFor="reg-email"
                          className="block text-xs font-medium text-slate-700"
                        >
                          Email Google
                        </label>
                        <input
                          id="reg-email"
                          type="email"
                          required
                          value={regEmail}
                          onChange={(e) => setRegEmail(e.target.value)}
                          placeholder="nama@gmail.com"
                          className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-300 text-sm focus:border-teal-600 focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor="reg-name"
                          className="block text-xs font-medium text-slate-700"
                        >
                          Nama Lengkap
                        </label>
                        <input
                          id="reg-name"
                          type="text"
                          required
                          value={regName}
                          onChange={(e) => setRegName(e.target.value)}
                          placeholder="Nama penghuni kos"
                          className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-300 text-sm focus:border-teal-600 focus:outline-none"
                        />
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor="reg-password"
                          className="block text-xs font-medium text-slate-700"
                        >
                          Kata Sandi (Min. 8 karakter)
                        </label>
                        <div className="relative">
                          <input
                            id="reg-password"
                            type={showRegPass ? 'text' : 'password'}
                            required
                            minLength={8}
                            value={regPassword}
                            onChange={(e) => setRegPassword(e.target.value)}
                            placeholder="Buat kata sandi"
                            className="w-full min-h-[42px] pl-3.5 pr-10 rounded-xl border border-slate-300 text-sm focus:border-teal-600 focus:outline-none"
                          />
                          <button
                            type="button"
                            onClick={() => setShowRegPass((v) => !v)}
                            aria-label="Ubah visibilitas kata sandi"
                            className="absolute right-2 top-1.5 w-8 h-8 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                          >
                            {showRegPass ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>

                      <div className="space-y-1">
                        <label
                          htmlFor="reg-confirm-password"
                          className="block text-xs font-medium text-slate-700"
                        >
                          Konfirmasi Kata Sandi
                        </label>
                        <input
                          id="reg-confirm-password"
                          type={showRegPass ? 'text' : 'password'}
                          required
                          minLength={8}
                          value={regConfirmPassword}
                          onChange={(e) => setRegConfirmPassword(e.target.value)}
                          placeholder="Ulangi kata sandi"
                          className="w-full min-h-[42px] px-3.5 rounded-xl border border-slate-300 text-sm focus:border-teal-600 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="reg-phone"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Nomor HP (WhatsApp)
                      </label>
                      <div className="relative">
                        <Phone className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                        <input
                          id="reg-phone"
                          type="tel"
                          required
                          value={regPhone}
                          onChange={(e) => setRegPhone(e.target.value)}
                          placeholder="081234567890"
                          className="w-full min-h-[42px] pl-10 pr-3.5 rounded-xl border border-slate-300 font-mono text-sm focus:border-teal-600 focus:outline-none"
                        />
                      </div>
                    </div>

                    <div className="space-y-1">
                      <label
                        htmlFor="reg-address"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Alamat Lengkap Kos / Kontrakan
                      </label>
                      <div className="relative">
                        <MapPin className="w-4 h-4 text-slate-400 absolute left-3.5 top-3" />
                        <textarea
                          id="reg-address"
                          rows={2}
                          required
                          value={regAddress}
                          onChange={(e) => setRegAddress(e.target.value)}
                          placeholder="Contoh: Kos Melati Kamar 4, Jl. Sumbersari No. 12"
                          className="w-full pl-10 pr-3.5 py-2.5 rounded-xl border border-slate-300 text-sm focus:border-teal-600 focus:outline-none"
                        />
                      </div>
                    </div>

                    <motion.button
                      type="submit"
                      whileTap={{ scale: 0.99 }}
                      disabled={loading}
                      className="w-full min-h-[46px] px-5 py-2.5 rounded-2xl magic-cta text-white text-sm font-bold disabled:opacity-60 cursor-pointer"
                    >
                      {loading ? 'Mendaftarkan Akun...' : 'Daftar & Masuk'}
                    </motion.button>
                  </form>
                )}

                {/* SUB-VIEW 3: LUPA KATA SANDI */}
                {customerMode === 'forgot' && (
                  <div className="space-y-4">
                    <button
                      type="button"
                      onClick={() => {
                        setCustomerMode('login');
                        setResetRequestedEmail(null);
                        setDevResetCodeHint(null);
                        clearNotices();
                      }}
                      className="inline-flex items-center gap-1.5 text-xs font-semibold text-teal-700 hover:underline"
                    >
                      <ArrowLeft className="w-3.5 h-3.5" />
                      Kembali ke Masuk Akun
                    </button>

                    <h2 className="text-lg font-bold text-slate-900">
                      Lupa Kata Sandi
                    </h2>

                    {!resetRequestedEmail ? (
                      <form
                        onSubmit={handleRequestPasswordReset}
                        className="space-y-4"
                      >
                        <div className="space-y-1.5">
                          <label
                            htmlFor="forgot-email"
                            className="block text-xs font-medium text-slate-700"
                          >
                            Email Google Terdaftar
                          </label>
                          <div className="relative">
                            <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                            <input
                              id="forgot-email"
                              type="email"
                              required
                              value={forgotEmail}
                              onChange={(e) => setForgotEmail(e.target.value)}
                              placeholder="nama@gmail.com"
                              className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl border border-slate-300 text-sm focus:border-teal-600 focus:outline-none"
                            />
                          </div>
                        </div>

                        <button
                          type="submit"
                          disabled={loading}
                          className="w-full min-h-[44px] px-5 py-2.5 rounded-2xl magic-cta text-white text-sm font-bold disabled:opacity-60 cursor-pointer"
                        >
                          {loading ? 'Mengirim Kode...' : 'Kirim Kode Reset'}
                        </button>
                      </form>
                    ) : (
                      <form
                        onSubmit={handleSubmitNewPassword}
                        className="space-y-4"
                      >
                        {devResetCodeHint && (
                          <div className="p-3 rounded-xl bg-teal-50 border border-teal-200 text-xs text-teal-900 flex flex-wrap items-center justify-between gap-2">
                            <span>
                              Simulasi Email ke{' '}
                              <strong className="font-mono">
                                {resetRequestedEmail}
                              </strong>
                              : Kode Reset{' '}
                              <strong className="font-mono text-sm">
                                {devResetCodeHint}
                              </strong>
                            </span>
                            <button
                              type="button"
                              onClick={() => setResetCodeInput(devResetCodeHint)}
                              className="font-semibold underline hover:no-underline"
                            >
                              Isi Otomatis
                            </button>
                          </div>
                        )}

                        <div className="space-y-1.5">
                          <label
                            htmlFor="reset-code"
                            className="block text-xs font-medium text-slate-700"
                          >
                            Kode Reset (6 Digit)
                          </label>
                          <input
                            id="reset-code"
                            type="text"
                            inputMode="numeric"
                            maxLength={6}
                            required
                            value={resetCodeInput}
                            onChange={(e) => setResetCodeInput(e.target.value)}
                            placeholder="123456"
                            className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 font-mono text-sm tracking-widest"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label
                            htmlFor="reset-new-password"
                            className="block text-xs font-medium text-slate-700"
                          >
                            Kata Sandi Baru (Min. 8 karakter)
                          </label>
                          <input
                            id="reset-new-password"
                            type="password"
                            required
                            minLength={8}
                            value={newPassword}
                            onChange={(e) => setNewPassword(e.target.value)}
                            placeholder="Masukkan kata sandi baru"
                            className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
                          />
                        </div>

                        <div className="space-y-1.5">
                          <label
                            htmlFor="reset-confirm-password"
                            className="block text-xs font-medium text-slate-700"
                          >
                            Konfirmasi Kata Sandi Baru
                          </label>
                          <input
                            id="reset-confirm-password"
                            type="password"
                            required
                            minLength={8}
                            value={confirmNewPassword}
                            onChange={(e) => setConfirmNewPassword(e.target.value)}
                            placeholder="Ulangi kata sandi baru"
                            className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm"
                          />
                        </div>

                        <button
                          type="submit"
                          disabled={loading}
                          className="w-full min-h-[44px] px-5 py-2.5 rounded-2xl magic-cta text-white text-sm font-bold disabled:opacity-60 cursor-pointer"
                        >
                          {loading ? 'Menyimpan...' : 'Simpan Kata Sandi Baru'}
                        </button>
                      </form>
                    )}
                  </div>
                )}
              </motion.div>
            )}

            {/* ADMIN AUTH */}
            {role === 'admin' && (
              <motion.div
                key="admin-auth"
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.2 }}
                className="space-y-5"
              >
                {adminStatusLoading ? (
                  <div className="h-44 rounded-2xl bg-slate-50 border border-slate-200 animate-pulse" />
                ) : adminNeedsSetup ? (
                  <form onSubmit={handleAdminSetup} className="space-y-4">
                    <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs font-semibold text-amber-900">
                      Aktivasi Akun Admin Pertama Kali
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="setup-admin-email"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Email Pengelola Admin
                      </label>
                      <input
                        id="setup-admin-email"
                        type="email"
                        required
                        value={adminEmail}
                        onChange={(e) => setAdminEmail(e.target.value)}
                        placeholder="admin@apjb.id"
                        className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm focus:border-teal-600 focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="setup-admin-pass"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Buat Kata Sandi Admin (Min. 8 karakter)
                      </label>
                      <input
                        id="setup-admin-pass"
                        type={showAdminPass ? 'text' : 'password'}
                        required
                        minLength={8}
                        value={adminPassword}
                        onChange={(e) => setAdminPassword(e.target.value)}
                        placeholder="Buat kata sandi admin"
                        className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm focus:border-teal-600 focus:outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="setup-admin-confirm"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Konfirmasi Kata Sandi Admin
                      </label>
                      <input
                        id="setup-admin-confirm"
                        type={showAdminPass ? 'text' : 'password'}
                        required
                        minLength={8}
                        value={adminConfirmPassword}
                        onChange={(e) => setAdminConfirmPassword(e.target.value)}
                        placeholder="Ulangi kata sandi admin"
                        className="w-full min-h-[44px] px-3.5 rounded-xl border border-slate-300 text-sm focus:border-teal-600 focus:outline-none"
                      />
                    </div>

                    <motion.button
                      type="submit"
                      whileTap={{ scale: 0.99 }}
                      disabled={loading}
                      className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-60"
                    >
                      {loading
                        ? 'Menyimpan...'
                        : 'Aktifkan & Masuk Admin'}
                    </motion.button>
                  </form>
                ) : (
                  <form onSubmit={handleAdminLogin} className="space-y-4">
                    <h2 className="text-lg font-bold text-slate-900">
                      Masuk Admin APJB
                    </h2>

                    {!adminEnvConfigured && (
                      <div className="space-y-1.5">
                        <label
                          htmlFor="admin-email"
                          className="block text-xs font-medium text-slate-700"
                        >
                          Email Admin
                        </label>
                        <div className="relative">
                          <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                          <input
                            id="admin-email"
                            type="email"
                            required
                            value={adminEmail}
                            onChange={(e) => setAdminEmail(e.target.value)}
                            placeholder="admin@apjb.id"
                            className="w-full min-h-[44px] pl-10 pr-3.5 rounded-xl border border-slate-300 text-sm focus:border-teal-600 focus:outline-none"
                          />
                        </div>
                      </div>
                    )}

                    <div className="space-y-1.5">
                      <label
                        htmlFor="admin-password"
                        className="block text-xs font-medium text-slate-700"
                      >
                        Kata Sandi Admin
                      </label>
                      <div className="relative">
                        <KeyRound className="w-4 h-4 text-slate-400 absolute left-3.5 top-3.5" />
                        <input
                          id="admin-password"
                          type={showAdminPass ? 'text' : 'password'}
                          required
                          value={adminPassword}
                          onChange={(e) => setAdminPassword(e.target.value)}
                          placeholder="Masukkan kata sandi admin"
                          className="w-full min-h-[44px] pl-10 pr-11 rounded-xl border border-slate-300 text-sm focus:border-teal-600 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => setShowAdminPass((v) => !v)}
                          aria-label="Lihat atau sembunyikan kata sandi admin"
                          className="absolute right-2.5 top-2 w-8 h-8 flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100"
                        >
                          {showAdminPass ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    <motion.button
                      type="submit"
                      whileTap={{ scale: 0.99 }}
                      disabled={loading}
                      className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-60"
                    >
                      {loading ? 'Memeriksa...' : 'Masuk Admin'}
                    </motion.button>
                  </form>
                )}
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      </div>
    </section>
  );
}
