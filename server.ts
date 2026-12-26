import express from 'express';
import path from 'path';
import crypto from 'crypto';
import { createServer as createViteServer } from 'vite';
import { readDb, sanitizeUser, writeDb } from './server/db.ts';
import type {
  AuthRole,
  Cleaner,
  Order,
  OrderStatus,
  ScheduleSlotWithCleaner,
} from './src/types.ts';

const PORT = Number(process.env.PORT) || 3000;

interface ResetCodeRecord {
  code: string;
  expiresAt: number;
  attempts: number;
}

interface SessionRecord {
  role: AuthRole;
  phone?: string;
  email?: string;
  createdAt: number;
  expiresAt: number;
}

const resetCodeStore = new Map<string, ResetCodeRecord>();
const sessionStore = new Map<string, SessionRecord>();

const SESSION_TTL_MS = 24 * 60 * 60 * 1000;

function normalizePhone(input: string): string {
  const digits = input.replace(/\D/g, '');
  if (digits.startsWith('62')) {
    return '0' + digits.slice(2);
  }
  return digits;
}

function normalizeEmail(input: string): string {
  return input.trim().toLowerCase();
}

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (derivedBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(derivedBuf, expectedBuf);
}

function timingSafeStringEqual(a: string, b: string): boolean {
  const hashA = crypto.createHash('sha256').update(a).digest();
  const hashB = crypto.createHash('sha256').update(b).digest();
  return crypto.timingSafeEqual(hashA, hashB);
}

function extractBearerToken(req: express.Request): string | null {
  const authHeader = req.header('authorization') || req.header('Authorization');
  if (authHeader && authHeader.toLowerCase().startsWith('bearer ')) {
    return authHeader.slice(7).trim();
  }
  return null;
}

function getSession(req: express.Request): SessionRecord | null {
  const token = extractBearerToken(req);
  if (!token) return null;
  const session = sessionStore.get(token);
  if (!session) return null;
  if (Date.now() > session.expiresAt) {
    sessionStore.delete(token);
    return null;
  }
  return session;
}

function createSession(payload: Omit<SessionRecord, 'createdAt' | 'expiresAt'>): string {
  const token = crypto.randomBytes(32).toString('hex');
  const now = Date.now();
  sessionStore.set(token, {
    ...payload,
    createdAt: now,
    expiresAt: now + SESSION_TTL_MS,
  });
  return token;
}

function requireAdmin(
  req: express.Request,
  res: express.Response,
  next: express.NextFunction,
) {
  const session = getSession(req);
  if (!session) {
    return res.status(401).json({
      error: 'Silakan masuk sebagai Admin APJB terlebih dahulu.',
    });
  }
  if (session.role !== 'admin') {
    return res.status(403).json({
      error: 'Akses ditolak. Halaman ini khusus untuk pengelola Admin APJB.',
    });
  }
  return next();
}

function formatDateIndonesian(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  if (!y || !m || !d) return dateStr;
  return `${String(d).padStart(2, '0')}-${String(m).padStart(2, '0')}-${y}`;
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '50mb' }));

  readDb();

  // --- Customer Auth (Google Email + Password, Forgot Password, OTP) ---
  app.post('/api/auth/register', (req, res) => {
    const email = normalizeEmail(String(req.body?.email ?? ''));
    const password = String(req.body?.password ?? '');
    const name = String(req.body?.name ?? '').trim();
    const phone = normalizePhone(String(req.body?.phone ?? ''));
    const address = String(req.body?.address ?? '').trim();

    if (!isValidEmail(email)) {
      return res.status(400).json({
        error: 'Masukkan alamat email Google yang valid.',
      });
    }
    if (password.length < 8) {
      return res.status(400).json({
        error: 'Kata sandi minimal 8 karakter.',
      });
    }
    if (!name) {
      return res.status(400).json({ error: 'Nama lengkap wajib diisi.' });
    }
    if (phone.length < 9 || phone.length > 15 || !phone.startsWith('08')) {
      return res.status(400).json({
        error: 'Masukkan nomor HP Indonesia yang valid (diawali 08).',
      });
    }
    if (!address) {
      return res.status(400).json({
        error: 'Alamat kos atau kontrakan wajib diisi.',
      });
    }

    const db = readDb();
    const existingByEmail = db.users.find(
      (u) => u.email && normalizeEmail(u.email) === email,
    );
    if (existingByEmail && existingByEmail.passwordHash) {
      return res.status(409).json({
        error: 'Email Google ini sudah terdaftar. Silakan masuk atau gunakan Lupa Kata Sandi.',
      });
    }

    const existingByPhone = db.users.find((u) => u.phone === phone);
    if (existingByPhone && existingByPhone.passwordHash && existingByPhone.email !== email) {
      return res.status(409).json({
        error: 'Nomor HP ini sudah tertaut ke akun lain.',
      });
    }

    const passwordHash = hashPassword(password);
    const nowIso = new Date().toISOString();

    let savedUser = existingByEmail || existingByPhone;
    if (savedUser) {
      savedUser.email = email;
      savedUser.name = name;
      savedUser.phone = phone;
      savedUser.address = address;
      savedUser.authProvider = 'google-password';
      savedUser.passwordHash = passwordHash;
      savedUser.verifiedAt = nowIso;
    } else {
      savedUser = {
        email,
        phone,
        name,
        address,
        authProvider: 'google-password',
        passwordHash,
        verifiedAt: nowIso,
      };
      db.users.push(savedUser);
    }

    writeDb(db);
    const token = createSession({
      role: 'customer',
      phone: savedUser.phone,
      email: savedUser.email,
    });

    return res.status(201).json({
      ok: true,
      token,
      role: 'customer',
      phone: savedUser.phone,
      user: sanitizeUser(savedUser),
    });
  });

  app.post('/api/auth/login', (req, res) => {
    const email = normalizeEmail(String(req.body?.email ?? ''));
    const password = String(req.body?.password ?? '');

    if (!isValidEmail(email) || !password) {
      return res.status(400).json({
        error: 'Email Google dan kata sandi wajib diisi.',
      });
    }

    const db = readDb();
    const user = db.users.find(
      (u) => u.email && normalizeEmail(u.email) === email,
    );

    if (!user || !user.passwordHash || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({
        error: 'Email atau kata sandi salah.',
      });
    }

    const token = createSession({
      role: 'customer',
      phone: user.phone,
      email: user.email,
    });

    return res.json({
      ok: true,
      token,
      role: 'customer',
      phone: user.phone,
      user: sanitizeUser(user),
    });
  });

  app.post('/api/auth/forgot-password', (req, res) => {
    const email = normalizeEmail(String(req.body?.email ?? ''));
    if (!isValidEmail(email)) {
      return res.status(400).json({
        error: 'Masukkan alamat email Google yang terdaftar.',
      });
    }

    const db = readDb();
    const user = db.users.find(
      (u) => u.email && normalizeEmail(u.email) === email,
    );
    if (!user) {
      return res.status(404).json({
        error: 'Email Google tersebut belum terdaftar di APJB.',
      });
    }

    const code = String(Math.floor(100000 + Math.random() * 900000));
    resetCodeStore.set(email, {
      code,
      expiresAt: Date.now() + 10 * 60 * 1000,
      attempts: 0,
    });

    return res.json({
      ok: true,
      email,
      devResetCode: code,
    });
  });

  app.post('/api/auth/reset-password', (req, res) => {
    const email = normalizeEmail(String(req.body?.email ?? ''));
    const code = String(req.body?.code ?? '').trim();
    const newPassword = String(req.body?.newPassword ?? '');

    if (!isValidEmail(email) || !code) {
      return res.status(400).json({
        error: 'Email dan kode reset wajib diisi.',
      });
    }
    if (newPassword.length < 8) {
      return res.status(400).json({
        error: 'Kata sandi baru minimal 8 karakter.',
      });
    }

    const record = resetCodeStore.get(email);
    if (!record) {
      return res.status(400).json({
        error: 'Kode reset belum diminta atau sudah kedaluwarsa.',
      });
    }
    if (Date.now() > record.expiresAt) {
      resetCodeStore.delete(email);
      return res.status(400).json({
        error: 'Kode reset sudah kedaluwarsa. Minta kode baru.',
      });
    }
    if (record.attempts >= 5) {
      resetCodeStore.delete(email);
      return res.status(429).json({
        error: 'Terlalu banyak percobaan salah. Minta kode reset baru.',
      });
    }
    if (!timingSafeStringEqual(record.code, code)) {
      record.attempts += 1;
      return res.status(400).json({
        error: 'Kode reset tidak sesuai.',
      });
    }

    const db = readDb();
    const user = db.users.find(
      (u) => u.email && normalizeEmail(u.email) === email,
    );
    if (!user) {
      return res.status(404).json({ error: 'Akun tidak ditemukan.' });
    }

    user.passwordHash = hashPassword(newPassword);
    user.authProvider = 'google-password';
    writeDb(db);
    resetCodeStore.delete(email);

    return res.json({ ok: true });
  });

  // --- Demo Customer Session (Persona R1 Andri, non-admin preview helper) ---
  app.post('/api/auth/demo-customer', (_req, res) => {
    const db = readDb();
    const demoUser = db.users.find((u) => u.phone === '081234567890') ?? null;
    if (!demoUser) {
      return res.status(404).json({ error: 'Akun demo tidak ditemukan.' });
    }
    const token = createSession({
      role: 'customer',
      phone: demoUser.phone,
      email: demoUser.email,
    });
    return res.json({
      ok: true,
      token,
      role: 'customer',
      phone: demoUser.phone,
      user: sanitizeUser(demoUser),
    });
  });

  // --- Admin Auth (Env Passcode OR Claimable First-Run Setup) ---
  app.get('/api/auth/admin-status', (_req, res) => {
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    if (envPasscode.length > 0) {
      return res.json({
        envConfigured: true,
        needsSetup: false,
        adminEmailHint: null,
      });
    }
    const db = readDb();
    return res.json({
      envConfigured: false,
      needsSetup: !db.adminCredential,
      adminEmailHint: db.adminCredential?.email ?? null,
    });
  });

  app.post('/api/auth/admin/setup', (req, res) => {
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();
    if (envPasscode.length > 0) {
      return res.status(403).json({
        error: 'Kredensial admin sudah diatur melalui environment server.',
      });
    }

    const db = readDb();
    if (db.adminCredential) {
      return res.status(403).json({
        error: 'Akun admin sudah diklaim. Silakan masuk menggunakan kata sandi admin.',
      });
    }

    const email = normalizeEmail(String(req.body?.email ?? ''));
    const password = String(req.body?.password ?? '');
    if (!isValidEmail(email)) {
      return res.status(400).json({ error: 'Masukkan email admin yang valid.' });
    }
    if (password.length < 8) {
      return res.status(400).json({
        error: 'Kata sandi admin minimal 8 karakter.',
      });
    }

    db.adminCredential = {
      email,
      passwordHash: hashPassword(password),
      claimedAt: new Date().toISOString(),
    };
    writeDb(db);

    const token = createSession({ role: 'admin', email });
    return res.status(201).json({
      ok: true,
      token,
      role: 'admin',
      email,
    });
  });

  app.post('/api/auth/admin/login', (req, res) => {
    const email = normalizeEmail(String(req.body?.email ?? ''));
    const password = String(req.body?.password ?? '');
    const envPasscode = (process.env.ADMIN_PASSCODE || '').trim();

    if (!password) {
      return res.status(400).json({ error: 'Kata sandi admin wajib diisi.' });
    }

    if (envPasscode.length > 0) {
      if (!timingSafeStringEqual(password, envPasscode)) {
        return res.status(401).json({ error: 'Kata sandi admin salah.' });
      }
      const adminEmail = email || 'admin@apjb.id';
      const token = createSession({ role: 'admin', email: adminEmail });
      return res.json({ ok: true, token, role: 'admin', email: adminEmail });
    }

    const db = readDb();
    if (!db.adminCredential) {
      return res.status(400).json({
        error: 'Akun admin belum diaktivasi. Buat kata sandi admin pertama kali.',
      });
    }

    if (email && normalizeEmail(db.adminCredential.email) !== email) {
      return res.status(401).json({ error: 'Email atau kata sandi admin salah.' });
    }

    if (!verifyPassword(password, db.adminCredential.passwordHash)) {
      return res.status(401).json({ error: 'Email atau kata sandi admin salah.' });
    }

    const token = createSession({
      role: 'admin',
      email: db.adminCredential.email,
    });
    return res.json({
      ok: true,
      token,
      role: 'admin',
      email: db.adminCredential.email,
    });
  });

  app.get('/api/auth/me', (req, res) => {
    const session = getSession(req);
    if (!session) {
      return res.json({
        authenticated: false,
        role: null,
        phone: null,
        email: null,
        user: null,
      });
    }
    if (session.role === 'admin') {
      return res.json({
        authenticated: true,
        role: 'admin',
        phone: null,
        email: session.email ?? null,
        user: null,
      });
    }
    const db = readDb();
    const user = session.phone
      ? db.users.find((u) => u.phone === session.phone) ?? null
      : null;
    return res.json({
      authenticated: true,
      role: 'customer',
      phone: session.phone ?? null,
      email: session.email ?? user?.email ?? null,
      user: user ? sanitizeUser(user) : null,
    });
  });

  app.patch('/api/auth/profile', (req, res) => {
    const session = getSession(req);
    if (!session || session.role !== 'customer' || !session.phone) {
      return res.status(401).json({
        error: 'Silakan masuk sebagai customer terlebih dahulu.',
      });
    }

    const db = readDb();
    const user = db.users.find((u) => u.phone === session.phone);
    if (!user) {
      return res.status(404).json({ error: 'Akun customer tidak ditemukan.' });
    }

    const oldPhone = user.phone;
    const hasName = req.body?.name !== undefined;
    const hasPhone = req.body?.phone !== undefined;
    const hasAddress = req.body?.address !== undefined;
    const hasAvatar = req.body?.avatarUrl !== undefined;

    if (!hasName && !hasPhone && !hasAddress && !hasAvatar) {
      return res.status(400).json({
        error: 'Tidak ada data profil yang dikirim untuk diperbarui.',
      });
    }

    if (hasName) {
      const name = String(req.body.name ?? '').trim();
      if (!name) {
        return res.status(400).json({ error: 'Nama lengkap wajib diisi.' });
      }
      user.name = name;
    }

    if (hasPhone) {
      const nextPhone = normalizePhone(String(req.body.phone ?? ''));
      if (
        nextPhone.length < 9 ||
        nextPhone.length > 15 ||
        !nextPhone.startsWith('08')
      ) {
        return res.status(400).json({
          error: 'Masukkan nomor WhatsApp Indonesia yang valid (diawali 08).',
        });
      }
      if (nextPhone !== oldPhone) {
        const conflict = db.users.find(
          (u) => u !== user && u.phone === nextPhone,
        );
        if (conflict) {
          return res.status(409).json({
            error: 'Nomor WhatsApp ini sudah terdaftar pada akun lain.',
          });
        }
        user.phone = nextPhone;
        for (const order of db.orders) {
          if (order.userPhone === oldPhone) {
            order.userPhone = nextPhone;
          }
        }
        for (const sess of sessionStore.values()) {
          if (sess.role === 'customer' && sess.phone === oldPhone) {
            sess.phone = nextPhone;
          }
        }
      }
    }

    if (hasAddress) {
      const address = String(req.body.address ?? '').trim();
      if (!address) {
        return res.status(400).json({
          error: 'Alamat kos atau kontrakan wajib diisi.',
        });
      }
      user.address = address;
    }

    if (hasAvatar) {
      const rawAvatar = req.body.avatarUrl;
      if (rawAvatar === null || rawAvatar === '') {
        delete user.avatarUrl;
      } else {
        const avatarStr = String(rawAvatar).trim();
        const isSafeImage =
          avatarStr.startsWith('data:image/') || avatarStr.startsWith('/');
        if (!isSafeImage || avatarStr.length > 3_500_000) {
          return res.status(400).json({
            error: 'Format atau ukuran foto profil tidak valid.',
          });
        }
        user.avatarUrl = avatarStr;
      }
    }

    writeDb(db);

    return res.json({
      ok: true,
      user: sanitizeUser(user),
    });
  });

  app.post('/api/auth/logout', (req, res) => {
    const token = extractBearerToken(req);
    if (token) {
      sessionStore.delete(token);
    }
    return res.json({ ok: true });
  });

  // --- Consumer Public Data ---
  app.get('/api/packages', (_req, res) => {
    const db = readDb();
    res.json({ packages: db.packages });
  });

  app.get('/api/slots', (_req, res) => {
    const db = readDb();
    const cleanerMap = new Map<string, Cleaner>(db.cleaners.map((c) => [c.id, c]));
    const enriched: ScheduleSlotWithCleaner[] = db.slots
      .map((slot) => {
        const cleaner = slot.cleanerId ? cleanerMap.get(slot.cleanerId) ?? null : null;
        return {
          ...slot,
          cleaner,
        };
      })
      .sort((a, b) => {
        if (a.date !== b.date) return a.date.localeCompare(b.date);
        return a.timeLabel.localeCompare(b.timeLabel);
      });
    res.json({ slots: enriched });
  });

  // --- Consumer Orders ---
  app.get('/api/orders/mine', (req, res) => {
    const session = getSession(req);
    if (!session || session.role !== 'customer' || !session.phone) {
      return res.status(401).json({
        error: 'Silakan masuk sebagai customer untuk melihat pesanan Anda.',
      });
    }
    const db = readDb();
    const orders = db.orders
      .filter((o) => o.userPhone === session.phone)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return res.json({ orders });
  });

  app.get('/api/orders/:id', (req, res) => {
    const session = getSession(req);
    const db = readDb();
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      return res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
    }
    const isAdmin = session?.role === 'admin';
    const isOwner =
      session?.role === 'customer' &&
      Boolean(session.phone) &&
      order.userPhone === session.phone;

    if (!isAdmin && !isOwner) {
      return res.status(403).json({
        error: 'Akses ditolak. Detail pesanan dan foto hanya dapat dilihat pemilik pesanan atau admin.',
      });
    }
    return res.json({ order });
  });

  app.post('/api/orders', (req, res) => {
    const session = getSession(req);
    if (!session || session.role !== 'customer' || !session.phone) {
      return res.status(401).json({
        error: 'Silakan daftar atau masuk sebagai customer terlebih dahulu sebelum memesan layanan.',
      });
    }

    const db = readDb();
    const registeredUser = db.users.find((u) => u.phone === session.phone);
    if (!registeredUser) {
      return res.status(401).json({
        error: 'Akun customer tidak ditemukan. Silakan daftar terlebih dahulu.',
      });
    }

    const userPhone = registeredUser.phone;
    const userName = String(req.body?.userName ?? registeredUser.name).trim() || registeredUser.name;
    const address = String(req.body?.address ?? registeredUser.address).trim() || registeredUser.address;
    const slotId = String(req.body?.slotId ?? '').trim();
    const packageIds: string[] = Array.isArray(req.body?.packageIds)
      ? req.body.packageIds.map(String)
      : [];
    const privateZoneNote = String(req.body?.privateZoneNote ?? '').trim();
    const rawPrivatePhotos: unknown[] = Array.isArray(req.body?.privateZonePhotos)
      ? req.body.privateZonePhotos
      : [];
    const privateZonePhotos = rawPrivatePhotos
      .map((item) => String(item ?? '').trim())
      .filter(
        (src) =>
          (src.startsWith('data:image/') || src.startsWith('/src/assets/')) &&
          src.length <= 3_500_000,
      );

    if (!userName || !address) {
      return res.status(400).json({
        error: 'Nama lengkap dan alamat kos/kontrakan wajib diisi.',
      });
    }

    if (packageIds.length === 0) {
      return res.status(400).json({
        error: 'Pilih minimal satu paket bersih-bersih.',
      });
    }

    const uniquePkgIds = Array.from(new Set(packageIds));
    if (uniquePkgIds.includes('sapu-pel') && uniquePkgIds.includes('deep-clean')) {
      return res.status(400).json({
        error:
          'Paket Sapu-Pel tidak dapat dipilih bersamaan dengan Deep Clean karena sudah termasuk di dalamnya.',
      });
    }

    const selectedPackages = uniquePkgIds
      .map((id) => db.packages.find((p) => p.id === id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));

    if (selectedPackages.length !== uniquePkgIds.length) {
      return res.status(400).json({ error: 'Ada paket yang tidak valid.' });
    }

    const slot = db.slots.find((s) => s.id === slotId);
    if (!slot) {
      return res.status(404).json({ error: 'Slot jadwal tidak ditemukan.' });
    }
    if (slot.status !== 'available') {
      return res.status(409).json({
        error: 'Slot jadwal yang dipilih sudah terisi atau ditutup. Silakan pilih slot lain.',
      });
    }
    if (!slot.cleanerId) {
      return res.status(400).json({
        error: 'Slot jadwal ini belum memiliki petugas terverifikasi.',
      });
    }

    const cleaner = db.cleaners.find((c) => c.id === slot.cleanerId);
    if (!cleaner || !cleaner.ktpVerified) {
      return res.status(400).json({
        error: 'Petugas pada slot ini belum berstatus Terverifikasi KTP.',
      });
    }

    // Update address on registered profile if user adjusted it for this booking
    registeredUser.name = userName;
    registeredUser.address = address;

    slot.status = 'booked';

    const totalPrice = selectedPackages.reduce((sum, p) => sum + p.price, 0);
    const nextNum = db.orders.length + 1;
    const now = new Date();
    const yy = String(now.getFullYear()).slice(-2);
    const mm = String(now.getMonth() + 1).padStart(2, '0');
    const orderCode = `BK-${yy}${mm}-${String(nextNum).padStart(2, '0')}`;

    const newOrder: Order = {
      id: `ord-${crypto.randomBytes(4).toString('hex')}`,
      orderCode,
      userPhone,
      userName,
      address,
      slotId: slot.id,
      date: slot.date,
      timeLabel: slot.timeLabel,
      packages: selectedPackages.map((p) => ({
        id: p.id,
        name: p.name,
        price: p.price,
      })),
      totalPrice,
      privateZoneNote,
      privateZonePhotos,
      privateNoteForwarded: false,
      privateNoteForwardedAt: null,
      cleanerId: cleaner.id,
      cleanerName: cleaner.name,
      cleanerPhotoUrl: cleaner.photoUrl,
      cleanerKtpVerified: cleaner.ktpVerified,
      status: 'Terjadwal',
      paymentMethodNote: 'Tunai / Transfer langsung di tempat',
      beforePhotos: [],
      afterPhotos: [],
      createdAt: new Date().toISOString(),
      completedAt: null,
    };

    db.orders.unshift(newOrder);
    writeDb(db);

    const savedUser = db.users.find((u) => u.phone === userPhone)!;
    return res.status(201).json({
      order: newOrder,
      user: sanitizeUser(savedUser),
    });
  });

  app.post('/api/orders/:id/private-photos', (req, res) => {
    const session = getSession(req);
    if (!session || session.role !== 'customer' || !session.phone) {
      return res.status(401).json({
        error: 'Silakan masuk sebagai customer terlebih dahulu.',
      });
    }
    const dataUrl = String(req.body?.dataUrl ?? '').trim();
    if (!dataUrl) {
      return res.status(400).json({ error: 'Data foto tidak boleh kosong.' });
    }
    if (
      (!dataUrl.startsWith('data:image/') && !dataUrl.startsWith('/src/assets/')) ||
      dataUrl.length > 3_500_000
    ) {
      return res.status(400).json({ error: 'Format atau ukuran gambar tidak valid.' });
    }

    const db = readDb();
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      return res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
    }
    if (order.userPhone !== session.phone) {
      return res.status(403).json({ error: 'Akses ditolak.' });
    }
    if (order.status === 'Selesai') {
      return res.status(400).json({
        error: 'Pesanan sudah selesai. Foto zona privat tidak dapat diubah lagi.',
      });
    }
    const current = Array.isArray(order.privateZonePhotos)
      ? order.privateZonePhotos
      : [];
    order.privateZonePhotos = [...current, dataUrl];
    writeDb(db);
    return res.json({ order });
  });

  app.delete('/api/orders/:id/private-photos', (req, res) => {
    const session = getSession(req);
    if (!session || session.role !== 'customer' || !session.phone) {
      return res.status(401).json({
        error: 'Silakan masuk sebagai customer terlebih dahulu.',
      });
    }
    const index = Number(req.body?.index);
    const db = readDb();
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      return res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
    }
    if (order.userPhone !== session.phone) {
      return res.status(403).json({ error: 'Akses ditolak.' });
    }
    if (order.status === 'Selesai') {
      return res.status(400).json({
        error: 'Pesanan sudah selesai. Foto zona privat tidak dapat dihapus lagi.',
      });
    }
    const current = Array.isArray(order.privateZonePhotos)
      ? order.privateZonePhotos
      : [];
    if (Number.isInteger(index) && index >= 0 && index < current.length) {
      current.splice(index, 1);
      order.privateZonePhotos = current;
      writeDb(db);
    }
    return res.json({ order });
  });

  // --- Protected Admin Endpoints ---
  app.get('/api/admin/orders', requireAdmin, (_req, res) => {
    const db = readDb();
    const orders = [...db.orders].sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt),
    );
    res.json({ orders });
  });

  app.patch('/api/admin/orders/:id/forward-note', requireAdmin, (req, res) => {
    const db = readDb();
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      return res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
    }
    order.privateNoteForwarded = true;
    order.privateNoteForwardedAt = new Date().toISOString();
    writeDb(db);
    return res.json({ order });
  });

  app.post('/api/admin/orders/:id/photos', requireAdmin, (req, res) => {
    const type = req.body?.type;
    const dataUrl = String(req.body?.dataUrl ?? '').trim();
    if (type !== 'before' && type !== 'after') {
      return res.status(400).json({ error: 'Tipe foto harus before atau after.' });
    }
    if (!dataUrl) {
      return res.status(400).json({ error: 'Data foto tidak boleh kosong.' });
    }
    if (!dataUrl.startsWith('data:image/') && !dataUrl.startsWith('/src/assets/')) {
      return res.status(400).json({ error: 'Format gambar tidak valid.' });
    }
    const db = readDb();
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      return res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
    }
    if (type === 'before') {
      order.beforePhotos.push(dataUrl);
    } else {
      order.afterPhotos.push(dataUrl);
    }
    writeDb(db);
    return res.json({ order });
  });

  app.delete('/api/admin/orders/:id/photos', requireAdmin, (req, res) => {
    const type = req.body?.type;
    const index = Number(req.body?.index);
    const db = readDb();
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      return res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
    }
    if (type === 'before' && Number.isInteger(index) && index >= 0) {
      order.beforePhotos.splice(index, 1);
    } else if (type === 'after' && Number.isInteger(index) && index >= 0) {
      order.afterPhotos.splice(index, 1);
    }
    writeDb(db);
    return res.json({ order });
  });

  app.patch('/api/admin/orders/:id/status', requireAdmin, (req, res) => {
    const nextStatus = req.body?.status as OrderStatus;
    if (
      nextStatus !== 'Terjadwal' &&
      nextStatus !== 'Sedang Dikerjakan' &&
      nextStatus !== 'Selesai'
    ) {
      return res.status(400).json({ error: 'Status pesanan tidak valid.' });
    }
    const db = readDb();
    const order = db.orders.find((o) => o.id === req.params.id);
    if (!order) {
      return res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
    }

    order.status = nextStatus;
    if (nextStatus === 'Selesai') {
      if (!order.completedAt) {
        order.completedAt = new Date().toISOString();
      }
    } else {
      order.completedAt = null;
    }
    writeDb(db);
    return res.json({ order });
  });

  app.delete('/api/admin/orders/:id', requireAdmin, (req, res) => {
    const db = readDb();
    const idx = db.orders.findIndex((o) => o.id === req.params.id);
    if (idx === -1) {
      return res.status(404).json({ error: 'Pesanan tidak ditemukan.' });
    }
    const order = db.orders[idx];
    if (order.status !== 'Selesai') {
      return res.status(400).json({
        error: 'Hanya pesanan berstatus Selesai yang dapat dihapus.',
      });
    }
    db.orders.splice(idx, 1);
    writeDb(db);
    return res.json({ ok: true, deletedId: order.id });
  });

  app.get('/api/admin/cleaners', requireAdmin, (_req, res) => {
    const db = readDb();
    res.json({ cleaners: db.cleaners });
  });

  app.post('/api/admin/cleaners', requireAdmin, (req, res) => {
    const name = String(req.body?.name ?? '').trim();
    const cityArea = String(req.body?.cityArea ?? '').trim();
    const ktpNumberMasked = String(req.body?.ktpNumberMasked ?? '').trim();
    const ktpDocSummary = String(req.body?.ktpDocSummary ?? '').trim();
    const photoUrl = String(req.body?.photoUrl ?? '').trim();

    if (!name || !cityArea) {
      return res.status(400).json({ error: 'Nama petugas dan area layanan wajib diisi.' });
    }

    const db = readDb();
    const newCleaner: Cleaner = {
      id: `cleaner-${crypto.randomBytes(3).toString('hex')}`,
      name,
      photoUrl: photoUrl || '/src/assets/images/cleaner_agus_1795095757696.jpg',
      ktpVerified: false,
      ktpNumberMasked: ktpNumberMasked || '3573••••••••0099',
      ktpDocSummary:
        ktpDocSummary || 'Foto KTP telah diunggah · Menunggu pemeriksaan admin',
      ktpCheckedAt: null,
      ktpCheckedBy: null,
      cityArea,
      joinedDate: new Date().toISOString().slice(0, 10),
    };
    db.cleaners.push(newCleaner);
    writeDb(db);
    return res.status(201).json({ cleaner: newCleaner });
  });

  app.patch('/api/admin/cleaners/:id/verify-ktp', requireAdmin, (req, res) => {
    const verified = Boolean(req.body?.verified);
    const db = readDb();
    const cleaner = db.cleaners.find((c) => c.id === req.params.id);
    if (!cleaner) {
      return res.status(404).json({ error: 'Petugas tidak ditemukan.' });
    }
    cleaner.ktpVerified = verified;
    if (verified) {
      cleaner.ktpCheckedAt = formatDateIndonesian(new Date().toISOString().slice(0, 10));
      cleaner.ktpCheckedBy = 'Admin Operasional';
      cleaner.ktpDocSummary = `KTP-el asli diperiksa & valid · ${cleaner.cityArea}`;
    } else {
      cleaner.ktpCheckedAt = null;
      cleaner.ktpCheckedBy = null;
      cleaner.ktpDocSummary = 'Verifikasi KTP dicabut · Menunggu pemeriksaan ulang';
      db.slots.forEach((slot) => {
        if (slot.cleanerId === cleaner.id && slot.status === 'available') {
          slot.cleanerId = null;
        }
      });
    }
    writeDb(db);
    return res.json({ cleaner });
  });

  app.post('/api/admin/slots', requireAdmin, (req, res) => {
    const date = String(req.body?.date ?? '').trim();
    const timeLabel = String(req.body?.timeLabel ?? '').trim();
    const cleanerId = req.body?.cleanerId ? String(req.body.cleanerId).trim() : null;

    if (!date || !timeLabel) {
      return res.status(400).json({ error: 'Tanggal dan jam slot wajib diisi.' });
    }

    const db = readDb();
    if (cleanerId) {
      const cleaner = db.cleaners.find((c) => c.id === cleanerId);
      if (!cleaner) {
        return res.status(404).json({ error: 'Petugas tidak ditemukan.' });
      }
      if (!cleaner.ktpVerified) {
        return res.status(400).json({
          error:
            'Admin hanya dapat menautkan petugas ke slot setelah KTP diperiksa dan berstatus Terverifikasi.',
        });
      }
    }

    const newSlot = {
      id: `slot-${crypto.randomBytes(3).toString('hex')}`,
      date,
      timeLabel,
      status: 'available' as const,
      cleanerId,
    };
    db.slots.push(newSlot);
    writeDb(db);
    return res.status(201).json({ slot: newSlot });
  });

  app.patch('/api/admin/slots/:id', requireAdmin, (req, res) => {
    const db = readDb();
    const slot = db.slots.find((s) => s.id === req.params.id);
    if (!slot) {
      return res.status(404).json({ error: 'Slot jadwal tidak ditemukan.' });
    }

    if (req.body?.status !== undefined) {
      const status = req.body.status;
      if (status !== 'available' && status !== 'closed' && status !== 'booked') {
        return res.status(400).json({ error: 'Status slot tidak valid.' });
      }
      slot.status = status;
    }

    if (req.body?.cleanerId !== undefined) {
      const cleanerId = req.body.cleanerId ? String(req.body.cleanerId) : null;
      if (cleanerId) {
        const cleaner = db.cleaners.find((c) => c.id === cleanerId);
        if (!cleaner) {
          return res.status(404).json({ error: 'Petugas tidak ditemukan.' });
        }
        if (!cleaner.ktpVerified) {
          return res.status(400).json({
            error:
              'Petugas belum terverifikasi KTP. Periksa KTP petugas terlebih dahulu sebelum menautkannya ke slot.',
          });
        }
      }
      slot.cleanerId = cleanerId;
    }

    writeDb(db);
    return res.json({ slot });
  });

  app.patch('/api/admin/packages/:id', requireAdmin, (req, res) => {
    const db = readDb();
    const pkg = db.packages.find((p) => p.id === req.params.id);
    if (!pkg) {
      return res.status(404).json({ error: 'Paket tidak ditemukan.' });
    }
    if (req.body?.name !== undefined) {
      const name = String(req.body.name).trim();
      if (name) pkg.name = name;
    }
    if (req.body?.kicker !== undefined) {
      pkg.kicker = String(req.body.kicker).trim();
    }
    if (req.body?.description !== undefined) {
      pkg.description = String(req.body.description).trim();
    }
    if (Array.isArray(req.body?.scopeItems)) {
      pkg.scopeItems = req.body.scopeItems.map((item: unknown) => String(item).trim()).filter(Boolean);
    }
    if (req.body?.price !== undefined) {
      const price = Number(req.body.price);
      if (!Number.isFinite(price) || price < 0) {
        return res.status(400).json({ error: 'Harga paket harus berupa angka yang valid.' });
      }
      pkg.price = Math.round(price);
    }
    if (req.body?.durationMinutes !== undefined) {
      const dur = Number(req.body.durationMinutes);
      if (Number.isFinite(dur) && dur > 0) {
        pkg.durationMinutes = Math.round(dur);
      }
    }
    writeDb(db);
    return res.json({ package: pkg });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`APJB server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
