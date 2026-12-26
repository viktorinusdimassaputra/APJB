import fs from 'fs';
import path from 'path';
import type {
  Cleaner,
  Order,
  ScheduleSlot,
  ServicePackage,
  UserProfile,
} from '../src/types.ts';

export interface StoredUserRecord extends UserProfile {
  passwordHash?: string;
}

export interface StoredAdminCredential {
  email: string;
  passwordHash: string;
  claimedAt: string;
}

export interface DatabaseSchema {
  packages: ServicePackage[];
  cleaners: Cleaner[];
  slots: ScheduleSlot[];
  users: StoredUserRecord[];
  orders: Order[];
  adminCredential: StoredAdminCredential | null;
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'db.json');

function formatLocalDate(offsetDays: number): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function buildSeedData(): DatabaseSchema {
  const day0 = formatLocalDate(0);
  const day1 = formatLocalDate(1);
  const day2 = formatLocalDate(2);
  const pastDay = formatLocalDate(-4);

  const packages: ServicePackage[] = [
    {
      id: 'sapu-pel',
      name: 'Sapu-Pel',
      kicker: 'Paket Hemat Mahasiswa',
      description:
        'Menyapu dan mengepel seluruh lantai kamar kos atau kontrakan agar bebas debu dan tidak lengket.',
      scopeItems: [
        'Menyapu seluruh permukaan lantai',
        'Mengepel lantai dengan cairan pembersih',
        'Membersihkan sudut dan kolong yang terjangkau',
      ],
      price: 25000,
      durationMinutes: 45,
      excludesIds: ['deep-clean'],
    },
    {
      id: 'rapi-rapi',
      name: 'Rapi-rapi',
      kicker: 'Penataan Barang',
      description:
        'Menata dan memindahkan barang (seperti meja, lemari, atau kasur) supaya ruangan kembali rapi dan lega.',
      scopeItems: [
        'Merapikan kasur, bantal, dan selimut',
        'Menata buku, meja belajar, dan rak kamar',
        'Membantu memindahkan barang atau perabot ringan',
      ],
      price: 20000,
      durationMinutes: 30,
      excludesIds: [],
    },
    {
      id: 'deep-clean',
      name: 'Deep Clean',
      kicker: 'Pembersihan Menyeluruh',
      description:
        'Sudah termasuk Sapu-Pel, ditambah membersihkan debu meja/jendela, sarang laba-laba, dan membuang sampah.',
      scopeItems: [
        'Semua pekerjaan di paket Sapu-Pel',
        'Membersihkan debu pada meja, rak, dan kusen jendela',
        'Membersihkan sarang laba-laba di plafon & sudut dinding',
        'Mengumpulkan dan membuang sampah ke tempat pembuangan',
      ],
      price: 45000,
      durationMinutes: 90,
      excludesIds: ['sapu-pel'],
    },
  ];

  const cleaners: Cleaner[] = [
    {
      id: 'cleaner-budi',
      name: 'Budi Santoso',
      photoUrl: '/src/assets/images/cleaner_budi_1795095758100.jpg',
      ktpVerified: true,
      ktpNumberMasked: '3573••••••••0012',
      ktpDocSummary: 'KTP-el asli diperiksa · Domisili Lowokwaru terkonfirmasi',
      ktpCheckedAt: '2026-10-18',
      ktpCheckedBy: 'Admin Operasional',
      cityArea: 'Area Lowokwaru & Sumbersari',
      joinedDate: '2026-10-15',
    },
    {
      id: 'cleaner-sari',
      name: 'Sari Wulandari',
      photoUrl: '/src/assets/images/cleaner_sari_1795095758143.jpg',
      ktpVerified: true,
      ktpNumberMasked: '3573••••••••0048',
      ktpDocSummary: 'KTP-el asli diperiksa · Domisili Dinoyo terkonfirmasi',
      ktpCheckedAt: '2026-10-19',
      ktpCheckedBy: 'Admin Operasional',
      cityArea: 'Area Dinoyo, Ketawanggede & Klojen',
      joinedDate: '2026-10-16',
    },
    {
      id: 'cleaner-agus',
      name: 'Agus Pratama',
      photoUrl: '/src/assets/images/cleaner_agus_1795095757696.jpg',
      ktpVerified: false,
      ktpNumberMasked: '3573••••••••0089',
      ktpDocSummary: 'Foto KTP sudah diunggah · Menunggu pemeriksaan admin',
      ktpCheckedAt: null,
      ktpCheckedBy: null,
      cityArea: 'Area Klojen & Sukun',
      joinedDate: '2026-11-18',
    },
  ];

  const slots: ScheduleSlot[] = [
    {
      id: 'slot-01',
      date: day0,
      timeLabel: '09:00 - 10:30',
      status: 'booked',
      cleanerId: 'cleaner-budi',
    },
    {
      id: 'slot-02',
      date: day0,
      timeLabel: '11:00 - 12:30',
      status: 'available',
      cleanerId: 'cleaner-sari',
    },
    {
      id: 'slot-03',
      date: day0,
      timeLabel: '14:00 - 15:30',
      status: 'available',
      cleanerId: 'cleaner-budi',
    },
    {
      id: 'slot-04',
      date: day0,
      timeLabel: '16:00 - 17:30',
      status: 'closed',
      cleanerId: 'cleaner-sari',
    },
    {
      id: 'slot-05',
      date: day1,
      timeLabel: '09:00 - 10:30',
      status: 'available',
      cleanerId: 'cleaner-budi',
    },
    {
      id: 'slot-06',
      date: day1,
      timeLabel: '11:00 - 12:30',
      status: 'booked',
      cleanerId: 'cleaner-sari',
    },
    {
      id: 'slot-07',
      date: day1,
      timeLabel: '14:00 - 15:30',
      status: 'available',
      cleanerId: 'cleaner-sari',
    },
    {
      id: 'slot-08',
      date: day1,
      timeLabel: '16:00 - 17:30',
      status: 'available',
      cleanerId: 'cleaner-budi',
    },
    {
      id: 'slot-09',
      date: day2,
      timeLabel: '09:00 - 10:30',
      status: 'available',
      cleanerId: 'cleaner-sari',
    },
    {
      id: 'slot-10',
      date: day2,
      timeLabel: '13:00 - 14:30',
      status: 'available',
      cleanerId: 'cleaner-budi',
    },
    {
      id: 'slot-11',
      date: day2,
      timeLabel: '15:30 - 17:00',
      status: 'available',
      cleanerId: null,
    },
  ];

  const users: StoredUserRecord[] = [
    {
      phone: '081234567890',
      email: 'andri.akhmadi@gmail.com',
      authProvider: 'otp',
      name: 'Andri Setia Akhmadi',
      address: 'Kontrakan Jl. Sumbersari Gg. 3 No. 14, Lowokwaru, Malang',
      verifiedAt: '2026-11-10T08:30:00.000Z',
    },
  ];

  const orders: Order[] = [
    {
      id: 'ord-seed-1',
      orderCode: 'BK-2611-01',
      userPhone: '081234567890',
      userName: 'Andri Setia Akhmadi',
      address: 'Kontrakan Jl. Sumbersari Gg. 3 No. 14, Lowokwaru, Malang',
      slotId: 'slot-past-01',
      date: pastDay,
      timeLabel: '14:00 - 15:30',
      packages: [
        { id: 'sapu-pel', name: 'Sapu-Pel', price: 25000 },
        { id: 'rapi-rapi', name: 'Rapi-rapi', price: 20000 },
      ],
      totalPrice: 45000,
      privateZoneNote:
        'Meja kerja dan kardus barang milik saudara di pojok kanan kamar jangan disentuh.',
      privateZonePhotos: [],
      privateNoteForwarded: true,
      privateNoteForwardedAt: new Date(Date.now() - 86400000 * 4).toISOString(),
      cleanerId: 'cleaner-budi',
      cleanerName: 'Budi Santoso',
      cleanerPhotoUrl: '/src/assets/images/cleaner_budi_1795095758100.jpg',
      cleanerKtpVerified: true,
      status: 'Selesai',
      paymentMethodNote: 'Tunai / Transfer langsung di tempat',
      beforePhotos: ['/src/assets/images/kos_before_1795095758138.jpg'],
      afterPhotos: ['/src/assets/images/kos_after_1795095757994.jpg'],
      createdAt: new Date(Date.now() - 86400000 * 5).toISOString(),
      completedAt: new Date(Date.now() - 86400000 * 4).toISOString(),
    },
    {
      id: 'ord-seed-2',
      orderCode: 'BK-2611-02',
      userPhone: '081234567890',
      userName: 'Andri Setia Akhmadi',
      address: 'Kontrakan Jl. Sumbersari Gg. 3 No. 14, Lowokwaru, Malang',
      slotId: 'slot-06',
      date: day1,
      timeLabel: '11:00 - 12:30',
      packages: [{ id: 'deep-clean', name: 'Deep Clean', price: 45000 }],
      totalPrice: 45000,
      privateZoneNote:
        'Laci lemari paling atas dan laptop di meja belajar tidak perlu disentuh.',
      privateZonePhotos: [],
      privateNoteForwarded: false,
      privateNoteForwardedAt: null,
      cleanerId: 'cleaner-sari',
      cleanerName: 'Sari Wulandari',
      cleanerPhotoUrl: '/src/assets/images/cleaner_sari_1795095758143.jpg',
      cleanerKtpVerified: true,
      status: 'Terjadwal',
      paymentMethodNote: 'Tunai / Transfer langsung di tempat',
      beforePhotos: [],
      afterPhotos: [],
      createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
      completedAt: null,
    },
  ];

  return {
    packages,
    cleaners,
    slots,
    users,
    orders,
    adminCredential: null,
  };
}

export function sanitizeUser(user: StoredUserRecord): UserProfile {
  const { passwordHash: _removed, ...safe } = user;
  return safe;
}

export function readDb(): DatabaseSchema {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const seed = buildSeedData();
    fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    const parsed = JSON.parse(raw) as DatabaseSchema;
    if (parsed.adminCredential === undefined) {
      parsed.adminCredential = null;
    }
    if (Array.isArray(parsed.orders)) {
      parsed.orders = parsed.orders.map((o) => ({
        ...o,
        privateZonePhotos: Array.isArray(o.privateZonePhotos)
          ? o.privateZonePhotos
          : [],
      }));
    }
    return parsed;
  } catch {
    const seed = buildSeedData();
    fs.writeFileSync(DB_FILE, JSON.stringify(seed, null, 2), 'utf-8');
    return seed;
  }
}

export function writeDb(data: DatabaseSchema): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), 'utf-8');
}
