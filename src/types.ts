export type PackageId = 'sapu-pel' | 'rapi-rapi' | 'deep-clean' | string;

export interface ServicePackage {
  id: PackageId;
  name: string;
  kicker: string;
  description: string;
  scopeItems: string[];
  price: number;
  durationMinutes: number;
  excludesIds: string[];
}

export interface Cleaner {
  id: string;
  name: string;
  photoUrl: string;
  ktpVerified: boolean;
  ktpNumberMasked: string;
  ktpDocSummary: string;
  ktpCheckedAt: string | null;
  ktpCheckedBy: string | null;
  cityArea: string;
  joinedDate: string;
}

export type SlotStatus = 'available' | 'booked' | 'closed';

export interface ScheduleSlot {
  id: string;
  date: string; // YYYY-MM-DD
  timeLabel: string; // e.g. "09:00 - 10:30"
  status: SlotStatus;
  cleanerId: string | null;
}

export interface ScheduleSlotWithCleaner extends ScheduleSlot {
  cleaner: Cleaner | null;
}

export interface UserProfile {
  phone: string;
  email?: string;
  authProvider?: 'google-password' | 'otp';
  name: string;
  address: string;
  avatarUrl?: string;
  verifiedAt: string;
}

export type OrderStatus = 'Terjadwal' | 'Sedang Dikerjakan' | 'Selesai';

export interface OrderPackageSnapshot {
  id: string;
  name: string;
  price: number;
}

export interface Order {
  id: string;
  orderCode: string;
  userPhone: string;
  userName: string;
  address: string;
  slotId: string;
  date: string;
  timeLabel: string;
  packages: OrderPackageSnapshot[];
  totalPrice: number;
  privateZoneNote: string;
  privateZonePhotos?: string[];
  privateNoteForwarded: boolean;
  privateNoteForwardedAt: string | null;
  cleanerId: string;
  cleanerName: string;
  cleanerPhotoUrl: string;
  cleanerKtpVerified: boolean;
  status: OrderStatus;
  paymentMethodNote: string;
  beforePhotos: string[];
  afterPhotos: string[];
  createdAt: string;
  completedAt: string | null;
}

export type AuthRole = 'customer' | 'admin';
