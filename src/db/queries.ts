import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import { initializeApp, getApps } from 'firebase/app';
import {
  getFirestore,
  collection,
  doc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where,
} from 'firebase/firestore';

// Membaca konfigurasi dari firebase-applet-config.json
const configPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
const firebaseConfig = JSON.parse(fs.readFileSync(configPath, 'utf-8'));

const firebaseApp =
  getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
const firestore = getFirestore(firebaseApp);

const DEFAULT_ADMIN_EMAIL = 'agustoyuzron002@gmail.com';

function getAdminEmailSet(): Set<string> {
  const raw = process.env.ADMIN_EMAILS || '';
  const list = raw
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  list.push(DEFAULT_ADMIN_EMAIL);
  return new Set(list);
}

export class AppError extends Error {
  statusCode: number;
  constructor(message: string, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
}

function generateNumericId(): number {
  return Date.now() + crypto.randomInt(1, 9999);
}

export async function getOrCreateUser(uid: string, email: string, name: string) {
  try {
    const normalizedEmail = email.trim().toLowerCase();
    const isAdminEmail = getAdminEmailSet().has(normalizedEmail);

    const usersCol = collection(firestore, 'users');
    const q = query(usersCol, where('uid', '==', uid));
    const snap = await getDocs(q);

    if (!snap.empty) {
      const existingDoc = snap.docs[0];
      const existingData = existingDoc.data();
      const targetRole = isAdminEmail ? 'admin' : existingData.role;
      const updated = {
        ...existingData,
        id: existingData.id,
        uid,
        email: normalizedEmail || existingData.email,
        name: name || existingData.name,
        role: targetRole,
      };
      await updateDoc(doc(firestore, 'users', existingDoc.id), updated);
      return updated;
    }

    const newId = generateNumericId();
    const newUser = {
      id: newId,
      uid,
      email: normalizedEmail,
      name: name || 'Pengguna VeloDrive',
      role: isAdminEmail ? 'admin' : 'customer',
      createdAt: new Date().toISOString(),
    };
    await setDoc(doc(firestore, 'users', String(newId)), newUser);
    return newUser;
  } catch (error) {
    console.error('Firestore error in getOrCreateUser:', error);
    throw new Error('Gagal menyinkronkan akun pengguna.', { cause: error });
  }
}

const SEED_VEHICLES = [
  {
    name: 'Honda Brio RS CVT',
    brand: 'Honda',
    category: 'City Car',
    plateNumber: 'B 1420 VLD',
    year: 2025,
    transmission: 'Otomatis',
    fuelType: 'Bensin',
    seats: 5,
    dailyRate: 390000,
    driverDailyFee: 175000,
    location: 'Jakarta Selatan',
    mileageKm: 12450,
    status: 'available',
    imageUrl: '/src/assets/images/car_city_hatchback_1796113926621.jpg',
    description:
      'Hatchback lincah dan irit bahan bakar untuk mobilitas harian di perkotaan dengan kabin ergonomis serta koneksi Apple CarPlay.',
    features: JSON.stringify([
      'Apple CarPlay & Android Auto',
      'Kamera Parkir Belakang',
      'Keyless Entry',
      'Asuransi Dasar',
    ]),
    isFeatured: true,
  },
  {
    name: 'Toyota Innova Zenix Q Hybrid',
    brand: 'Toyota',
    category: 'MPV',
    plateNumber: 'B 2810 KJD',
    year: 2025,
    transmission: 'Otomatis',
    fuelType: 'Hybrid',
    seats: 7,
    dailyRate: 890000,
    driverDailyFee: 225000,
    location: 'Jakarta Selatan',
    mileageKm: 18200,
    status: 'available',
    imageUrl: '/src/assets/images/car_family_mpv_1796113927083.jpg',
    description:
      'MPV keluarga generasi terbaru dengan Captain Seat elektrik, efisiensi mesin hybrid, dan suspensi halus untuk perjalanan antarkota.',
    features: JSON.stringify([
      'Captain Seat Elektrik',
      'Panoramic Sunroof',
      'Toyota Safety Sense',
      'Dual-Zone AC',
    ]),
    isFeatured: true,
  },
  {
    name: 'Mercedes-Benz S450 AMG Line',
    brand: 'Mercedes-Benz',
    category: 'Sedan',
    plateNumber: 'B 8801 VLX',
    year: 2025,
    transmission: 'Otomatis',
    fuelType: 'Bensin',
    seats: 5,
    dailyRate: 2950000,
    driverDailyFee: 350000,
    location: 'Jakarta Pusat',
    mileageKm: 6400,
    status: 'available',
    imageUrl: '/src/assets/images/car_executive_sedan_1796113925932.jpg',
    description:
      'Sedan eksekutif flagship untuk tamu VIP, acara korporat, dan perjalanan bisnis kelas utama dengan kabin kedap suara.',
    features: JSON.stringify([
      'Kursi Pijat Kulit Nappa',
      'Burmester 3D Audio',
      'Chauffeur Ready',
      'Asuransi All-Risk',
    ]),
    isFeatured: true,
  },
  {
    name: 'Lexus GX 550 Overtrail',
    brand: 'Lexus',
    category: 'SUV',
    plateNumber: 'D 1790 VLD',
    year: 2025,
    transmission: 'Otomatis',
    fuelType: 'Bensin',
    seats: 7,
    dailyRate: 1850000,
    driverDailyFee: 275000,
    location: 'Bandung',
    mileageKm: 14300,
    status: 'available',
    imageUrl: '/src/assets/images/car_adventure_suv_1796113927212.jpg',
    description:
      'SUV tangguh 4WD dengan ground clearance tinggi untuk medan pegunungan, wisata alam, dan perjalanan keluarga jarak jauh.',
    features: JSON.stringify([
      '4WD All-Terrain',
      '360° Surround Camera',
      'Roof Rack Ekspedisi',
      'Adaptive Cruise Control',
    ]),
    isFeatured: true,
  },
  {
    name: 'Hyundai Ioniq 5 Signature Long Range',
    brand: 'Hyundai',
    category: 'Electric',
    plateNumber: 'B 5512 EVD',
    year: 2026,
    transmission: 'Otomatis',
    fuelType: 'Listrik',
    seats: 5,
    dailyRate: 1150000,
    driverDailyFee: 225000,
    location: 'Jakarta Selatan',
    mileageKm: 8100,
    status: 'available',
    imageUrl: '/src/assets/images/car_electric_ev_1796113927348.jpg',
    description:
      'SUV listrik murni dengan jarak tempuh hingga 481 km, pengisian cepat DC, dan bebas aturan ganjil-genap DKI Jakarta.',
    features: JSON.stringify([
      'Bebas Ganjil-Genap',
      'Jarak Tempuh 481 km',
      'Fast Charging V2L',
      'Smart Regenerative Braking',
    ]),
    isFeatured: true,
  },
  {
    name: 'Range Rover Velar Dynamic SE',
    brand: 'Land Rover',
    category: 'SUV',
    plateNumber: 'DK 1190 VLD',
    year: 2025,
    transmission: 'Otomatis',
    fuelType: 'Hybrid',
    seats: 5,
    dailyRate: 2450000,
    driverDailyFee: 300000,
    location: 'Bali (Denpasar)',
    mileageKm: 9850,
    status: 'available',
    imageUrl: '/src/assets/images/hero_luxury_suv_1796113927170.jpg',
    description:
      'SUV mewah bergaya minimalis untuk eksplorasi pesisir Bali maupun agenda eksekutif dengan kenyamanan berkendara superior.',
    features: JSON.stringify([
      'Air Suspension',
      'Meridian Sound System',
      'Apple CarPlay Nirkabel',
      'Pengiriman Bandara Ngurah Rai',
    ]),
    isFeatured: true,
  },
];

export async function listVehicles(filters?: {
  category?: string;
  location?: string;
  search?: string;
  status?: string;
}) {
  try {
    const vehiclesCol = collection(firestore, 'vehicles');
    let snap = await getDocs(vehiclesCol);

    if (snap.empty) {
      let idx = 1;
      for (const item of SEED_VEHICLES) {
        const id = idx++;
        await setDoc(doc(firestore, 'vehicles', String(id)), {
          id,
          ...item,
          createdAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        });
      }
      snap = await getDocs(vehiclesCol);
    }

    const rows = snap.docs
      .map((d) => d.data() as any)
      .sort((a, b) => {
        if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
        return a.dailyRate - b.dailyRate;
      });

    return rows.filter((v) => {
      if (filters?.category && filters.category !== 'Semua') {
        if (v.category !== filters.category) return false;
      }
      if (filters?.location && filters.location !== 'Semua Lokasi') {
        if (v.location !== filters.location) return false;
      }
      if (filters?.status && filters.status !== 'all') {
        if (v.status !== filters.status) return false;
      }
      if (filters?.search && filters.search.trim()) {
        const q = filters.search.trim().toLowerCase();
        const hay = `${v.name} ${v.brand} ${v.category} ${v.location} ${v.plateNumber}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  } catch (error) {
    console.error('Firestore error in listVehicles:', error);
    throw new Error('Gagal memuat data armada kendaraan.', { cause: error });
  }
}

export async function getVehicleById(vehicleId: number) {
  try {
    const q = query(
      collection(firestore, 'vehicles'),
      where('id', '==', Number(vehicleId))
    );
    const snap = await getDocs(q);
    return snap.empty ? null : (snap.docs[0].data() as any);
  } catch (error) {
    console.error('Firestore error in getVehicleById:', error);
    throw new Error('Gagal memuat detail kendaraan.', { cause: error });
  }
}

export async function checkVehicleAvailability(
  vehicleId: number,
  startDate: string,
  endDate: string
) {
  try {
    const vehicle = await getVehicleById(vehicleId);
    if (!vehicle) {
      throw new AppError('Kendaraan tidak ditemukan.', 404);
    }
    if (vehicle.status === 'maintenance') {
      return {
        available: false,
        reason: 'Unit sedang dalam jadwal perawatan bengkel.',
      };
    }

    const q = query(
      collection(firestore, 'bookings'),
      where('vehicleId', '==', Number(vehicleId))
    );
    const snap = await getDocs(q);
    const activeStatuses = ['pending_payment', 'confirmed', 'active'];

    const conflicts = snap.docs
      .map((d) => d.data() as any)
      .filter(
        (b) =>
          activeStatuses.includes(b.status) &&
          b.startDate <= endDate &&
          b.endDate >= startDate
      );

    if (conflicts.length > 0) {
      return {
        available: false,
        reason: `Tanggal bentrok dengan pemesanan lain (${conflicts[0].startDate} s/d ${conflicts[0].endDate}).`,
      };
    }

    return { available: true, reason: null };
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error('Firestore error in checkVehicleAvailability:', error);
    throw new Error('Gagal memeriksa ketersediaan tanggal.', { cause: error });
  }
}

export function calculateDaysInclusive(startDate: string, endDate: string): number {
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(startDate) || !dateRegex.test(endDate)) {
    throw new AppError('Format tanggal harus YYYY-MM-DD.', 400);
  }
  const start = new Date(`${startDate}T00:00:00Z`);
  const end = new Date(`${endDate}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new AppError('Tanggal sewa tidak valid.', 400);
  }
  const diffDays = Math.round((end.getTime() - start.getTime()) / 86400000) + 1;
  if (diffDays < 1) {
    throw new AppError('Tanggal selesai harus sama atau setelah tanggal mulai.', 400);
  }
  if (diffDays > 90) {
    throw new AppError('Durasi sewa online maksimal 90 hari per transaksi.', 400);
  }
  return diffDays;
}

const VALID_PAYMENT_METHODS = [
  'QRIS',
  'VA_BCA',
  'VA_MANDIRI',
  'VA_BNI',
  'EWALLET_GOPAY',
  'CARD',
];

function generateVirtualAccount(method: string): string | null {
  const randomSuffix = crypto.randomInt(1000000000, 9999999999).toString();
  if (method === 'VA_BCA') return `39010${randomSuffix}`;
  if (method === 'VA_MANDIRI') return `89022${randomSuffix}`;
  if (method === 'VA_BNI') return `88108${randomSuffix}`;
  return null;
}

function generateQrisPayload(ref: string, amount: number): string {
  return `00020101021226610016ID.CO.VELODRIVE01189360052300001042180215${ref}520455115303360540${amount}5802ID5912VELODRIVE ID6007JAKARTA6304`;
}

export async function createBookingWithPayment(input: {
  userId: number;
  vehicleId: number;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  pickupLocation: string;
  dropoffLocation: string;
  startDate: string;
  endDate: string;
  withDriver: boolean;
  insuranceTier: string;
  paymentMethod: string;
  notes?: string;
}) {
  try {
    const totalDays = calculateDaysInclusive(input.startDate, input.endDate);
    if (!VALID_PAYMENT_METHODS.includes(input.paymentMethod)) {
      throw new AppError('Metode pembayaran tidak didukung.', 400);
    }
    const insuranceTier =
      input.insuranceTier === 'full_cover' ? 'full_cover' : 'standard';

    const vehicle = await getVehicleById(input.vehicleId);
    if (!vehicle) {
      throw new AppError('Kendaraan tidak ditemukan.', 404);
    }
    if (vehicle.status === 'maintenance') {
      throw new AppError(
        'Kendaraan sedang dalam perawatan sehingga belum dapat dipesan.',
        409
      );
    }

    const avail = await checkVehicleAvailability(
      input.vehicleId,
      input.startDate,
      input.endDate
    );
    if (!avail.available) {
      throw new AppError(
        'Jadwal kendaraan pada tanggal tersebut sudah terpesan. Silakan pilih tanggal lain.',
        409
      );
    }

    const baseAmount = vehicle.dailyRate * totalDays;
    const driverAmount = input.withDriver
      ? vehicle.driverDailyFee * totalDays
      : 0;
    const insuranceAmount =
      insuranceTier === 'full_cover' ? 95000 * totalDays : 0;
    const subtotal = baseAmount + driverAmount + insuranceAmount;
    const serviceFee = Math.round(subtotal * 0.03);
    const totalAmount = subtotal + serviceFee;

    const dateStamp = input.startDate.replace(/-/g, '');
    const bookingCode = `VLD-${dateStamp}-${crypto
      .randomBytes(2)
      .toString('hex')
      .toUpperCase()}`;

    const bookingId = generateNumericId();
    const nowIso = new Date().toISOString();

    const createdBooking = {
      id: bookingId,
      bookingCode,
      userId: Number(input.userId),
      vehicleId: Number(vehicle.id),
      customerName: input.customerName.trim(),
      customerPhone: input.customerPhone.trim(),
      customerEmail: input.customerEmail.trim(),
      pickupLocation: input.pickupLocation.trim(),
      dropoffLocation: input.dropoffLocation.trim(),
      startDate: input.startDate,
      endDate: input.endDate,
      totalDays,
      withDriver: input.withDriver,
      insuranceTier,
      baseAmount,
      driverAmount,
      insuranceAmount,
      serviceFee,
      totalAmount,
      status: 'pending_payment',
      notes: input.notes?.trim() || null,
      createdAt: nowIso,
      updatedAt: nowIso,
    };

    await setDoc(doc(firestore, 'bookings', String(bookingId)), createdBooking);

    const transactionRef = `PAY-${crypto
      .randomBytes(4)
      .toString('hex')
      .toUpperCase()}`;

    const hasMidtransKey = Boolean(process.env.MIDTRANS_SERVER_KEY?.trim());
    const gateway = hasMidtransKey ? 'Midtrans Snap' : 'VeloPay Gateway';
    const virtualAccountNumber = generateVirtualAccount(input.paymentMethod);
    const qrisPayload =
      input.paymentMethod === 'QRIS'
        ? generateQrisPayload(transactionRef, totalAmount)
        : null;

    const paymentId = generateNumericId();
    const expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString();

    const createdPayment = {
      id: paymentId,
      bookingId,
      transactionRef,
      gateway,
      method: input.paymentMethod,
      virtualAccountNumber,
      qrisPayload,
      amount: totalAmount,
      status: 'pending',
      expiresAt,
      paidAt: null,
      createdAt: nowIso,
    };

    await setDoc(doc(firestore, 'payments', String(paymentId)), createdPayment);

    return {
      booking: createdBooking,
      payment: createdPayment,
      vehicle,
    };
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error('Firestore error in createBookingWithPayment:', error);
    throw new Error('Gagal membuat pesanan dan tagihan pembayaran.', {
      cause: error,
    });
  }
}

export async function confirmPayment(
  paymentId: number,
  userId: number,
  isAdmin: boolean
) {
  try {
    const pSnap = await getDocs(
      query(collection(firestore, 'payments'), where('id', '==', Number(paymentId)))
    );
    if (pSnap.empty) {
      throw new AppError('Data pembayaran tidak ditemukan.', 404);
    }
    const payment = pSnap.docs[0].data() as any;

    const bSnap = await getDocs(
      query(collection(firestore, 'bookings'), where('id', '==', Number(payment.bookingId)))
    );
    if (bSnap.empty) {
      throw new AppError('Pemesanan terkait tidak ditemukan.', 404);
    }
    const booking = bSnap.docs[0].data() as any;

    if (!isAdmin && booking.userId !== Number(userId)) {
      throw new AppError('Anda tidak memiliki akses ke pembayaran ini.', 403);
    }

    if (payment.status === 'paid') {
      return { payment, booking };
    }

    if (payment.status !== 'pending') {
      throw new AppError('Status pembayaran tidak lagi aktif.', 400);
    }

    if (new Date(payment.expiresAt).getTime() < Date.now()) {
      await updateDoc(doc(firestore, 'payments', pSnap.docs[0].id), {
        status: 'expired',
      });
      throw new AppError('Batas waktu pembayaran telah berakhir.', 400);
    }

    const updatedPayment = {
      ...payment,
      status: 'paid',
      paidAt: new Date().toISOString(),
    };
    await updateDoc(doc(firestore, 'payments', pSnap.docs[0].id), updatedPayment);

    const updatedBooking = {
      ...booking,
      status: 'confirmed',
      updatedAt: new Date().toISOString(),
    };
    await updateDoc(doc(firestore, 'bookings', bSnap.docs[0].id), updatedBooking);

    return { payment: updatedPayment, booking: updatedBooking };
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error('Firestore error in confirmPayment:', error);
    throw new Error('Gagal memverifikasi pembayaran.', { cause: error });
  }
}

export async function cancelBooking(
  bookingId: number,
  userId: number,
  isAdmin: boolean
) {
  try {
    const bSnap = await getDocs(
      query(collection(firestore, 'bookings'), where('id', '==', Number(bookingId)))
    );
    if (bSnap.empty) {
      throw new AppError('Pemesanan tidak ditemukan.', 404);
    }
    const booking = bSnap.docs[0].data() as any;

    if (!isAdmin && booking.userId !== Number(userId)) {
      throw new AppError('Tidak diizinkan membatalkan pesanan ini.', 403);
    }
    if (booking.status === 'completed' || booking.status === 'cancelled') {
      throw new AppError('Pesanan ini sudah tidak dapat dibatalkan.', 400);
    }

    const updatedBooking = {
      ...booking,
      status: 'cancelled',
      updatedAt: new Date().toISOString(),
    };
    await updateDoc(doc(firestore, 'bookings', bSnap.docs[0].id), updatedBooking);

    const pSnap = await getDocs(
      query(collection(firestore, 'payments'), where('bookingId', '==', Number(bookingId)))
    );
    for (const pDoc of pSnap.docs) {
      if (pDoc.data().status === 'pending') {
        await updateDoc(doc(firestore, 'payments', pDoc.id), { status: 'expired' });
      }
    }

    if (booking.status === 'active') {
      const vSnap = await getDocs(
        query(collection(firestore, 'vehicles'), where('id', '==', Number(booking.vehicleId)))
      );
      if (!vSnap.empty) {
        await updateDoc(doc(firestore, 'vehicles', vSnap.docs[0].id), {
          status: 'available',
          updatedAt: new Date().toISOString(),
        });
      }
    }

    return updatedBooking;
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error('Firestore error in cancelBooking:', error);
    throw new Error('Gagal membatalkan pemesanan.', { cause: error });
  }
}

export async function listUserBookings(userId: number) {
  try {
    const bSnap = await getDocs(
      query(collection(firestore, 'bookings'), where('userId', '==', Number(userId)))
    );
    if (bSnap.empty) return [];

    const userBookings = bSnap.docs
      .map((d) => d.data() as any)
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

    const [vSnap, pSnap] = await Promise.all([
      getDocs(collection(firestore, 'vehicles')),
      getDocs(collection(firestore, 'payments')),
    ]);

    const vehicleMap = new Map(vSnap.docs.map((d) => [d.data().id, d.data()]));
    const paymentMap = new Map(pSnap.docs.map((d) => [d.data().bookingId, d.data()]));

    return userBookings.map((b) => ({
      ...b,
      vehicle: vehicleMap.get(b.vehicleId) || null,
      payment: paymentMap.get(b.id) || null,
    }));
  } catch (error) {
    console.error('Firestore error in listUserBookings:', error);
    throw new Error('Gagal memuat riwayat pemesanan.', { cause: error });
  }
}

export async function listAllBookings() {
  try {
    const [bSnap, vSnap, pSnap] = await Promise.all([
      getDocs(collection(firestore, 'bookings')),
      getDocs(collection(firestore, 'vehicles')),
      getDocs(collection(firestore, 'payments')),
    ]);

    if (bSnap.empty) return [];

    const allBookings = bSnap.docs
      .map((d) => d.data() as any)
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

    const vehicleMap = new Map(vSnap.docs.map((d) => [d.data().id, d.data()]));
    const paymentMap = new Map(pSnap.docs.map((d) => [d.data().bookingId, d.data()]));

    return allBookings.map((b) => ({
      ...b,
      vehicle: vehicleMap.get(b.vehicleId) || null,
      payment: paymentMap.get(b.id) || null,
    }));
  } catch (error) {
    console.error('Firestore error in listAllBookings:', error);
    throw new Error('Gagal memuat daftar seluruh pemesanan.', { cause: error });
  }
}

export async function updateBookingStatus(bookingId: number, status: string) {
  const allowed = ['pending_payment', 'confirmed', 'active', 'completed', 'cancelled'];
  if (!allowed.includes(status)) {
    throw new AppError('Status pemesanan tidak valid.', 400);
  }

  try {
    const bSnap = await getDocs(
      query(collection(firestore, 'bookings'), where('id', '==', Number(bookingId)))
    );
    if (bSnap.empty) {
      throw new AppError('Pemesanan tidak ditemukan.', 404);
    }
    const existing = bSnap.docs[0].data() as any;

    const updated = {
      ...existing,
      status,
      updatedAt: new Date().toISOString(),
    };
    await updateDoc(doc(firestore, 'bookings', bSnap.docs[0].id), updated);

    const vSnap = await getDocs(
      query(collection(firestore, 'vehicles'), where('id', '==', Number(existing.vehicleId)))
    );
    if (!vSnap.empty) {
      if (status === 'active') {
        await updateDoc(doc(firestore, 'vehicles', vSnap.docs[0].id), {
          status: 'rented',
          updatedAt: new Date().toISOString(),
        });
      } else if (status === 'completed' || status === 'cancelled') {
        await updateDoc(doc(firestore, 'vehicles', vSnap.docs[0].id), {
          status: 'available',
          updatedAt: new Date().toISOString(),
        });
      }
    }

    return updated;
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error('Firestore error in updateBookingStatus:', error);
    throw new Error('Gagal memperbarui status pemesanan.', { cause: error });
  }
}

export async function createVehicle(input: {
  name: string;
  brand: string;
  category: string;
  plateNumber: string;
  year: number;
  transmission: string;
  fuelType: string;
  seats: number;
  dailyRate: number;
  driverDailyFee: number;
  location: string;
  mileageKm: number;
  status: string;
  imageUrl: string;
  description: string;
  features: string[];
  isFeatured: boolean;
}) {
  try {
    const newId = generateNumericId();
    const nowIso = new Date().toISOString();
    const created = {
      id: newId,
      name: input.name.trim(),
      brand: input.brand.trim(),
      category: input.category.trim(),
      plateNumber: input.plateNumber.trim().toUpperCase(),
      year: Number(input.year),
      transmission: input.transmission.trim(),
      fuelType: input.fuelType.trim(),
      seats: Number(input.seats),
      dailyRate: Number(input.dailyRate),
      driverDailyFee: Number(input.driverDailyFee),
      location: input.location.trim(),
      mileageKm: Number(input.mileageKm),
      status: input.status || 'available',
      imageUrl: input.imageUrl.trim(),
      description: input.description.trim(),
      features: JSON.stringify(input.features),
      isFeatured: Boolean(input.isFeatured),
      createdAt: nowIso,
      updatedAt: nowIso,
    };
    await setDoc(doc(firestore, 'vehicles', String(newId)), created);
    return created;
  } catch (error) {
    console.error('Firestore error in createVehicle:', error);
    throw new Error('Gagal menambahkan unit armada baru.', { cause: error });
  }
}

export async function updateVehicle(
  vehicleId: number,
  input: Partial<{
    name: string;
    brand: string;
    category: string;
    plateNumber: string;
    year: number;
    transmission: string;
    fuelType: string;
    seats: number;
    dailyRate: number;
    driverDailyFee: number;
    location: string;
    mileageKm: number;
    status: string;
    imageUrl: string;
    description: string;
    features: string[];
    isFeatured: boolean;
  }>
) {
  try {
    const vSnap = await getDocs(
      query(collection(firestore, 'vehicles'), where('id', '==', Number(vehicleId)))
    );
    if (vSnap.empty) {
      throw new AppError('Unit kendaraan tidak ditemukan.', 404);
    }
    const existing = vSnap.docs[0].data() as any;

    const patch: Record<string, unknown> = { updatedAt: new Date().toISOString() };
    if (input.name !== undefined) patch.name = input.name.trim();
    if (input.brand !== undefined) patch.brand = input.brand.trim();
    if (input.category !== undefined) patch.category = input.category.trim();
    if (input.plateNumber !== undefined)
      patch.plateNumber = input.plateNumber.trim().toUpperCase();
    if (input.year !== undefined) patch.year = Number(input.year);
    if (input.transmission !== undefined)
      patch.transmission = input.transmission.trim();
    if (input.fuelType !== undefined) patch.fuelType = input.fuelType.trim();
    if (input.seats !== undefined) patch.seats = Number(input.seats);
    if (input.dailyRate !== undefined) patch.dailyRate = Number(input.dailyRate);
    if (input.driverDailyFee !== undefined)
      patch.driverDailyFee = Number(input.driverDailyFee);
    if (input.location !== undefined) patch.location = input.location.trim();
    if (input.mileageKm !== undefined) patch.mileageKm = Number(input.mileageKm);
    if (input.status !== undefined) patch.status = input.status;
    if (input.imageUrl !== undefined) patch.imageUrl = input.imageUrl.trim();
    if (input.description !== undefined)
      patch.description = input.description.trim();
    if (input.features !== undefined)
      patch.features = JSON.stringify(input.features);
    if (input.isFeatured !== undefined)
      patch.isFeatured = Boolean(input.isFeatured);

    const updated = { ...existing, ...patch };
    await updateDoc(doc(firestore, 'vehicles', vSnap.docs[0].id), patch);
    return updated;
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error('Firestore error in updateVehicle:', error);
    throw new Error('Gagal memperbarui data kendaraan.', { cause: error });
  }
}

export async function deleteVehicle(vehicleId: number) {
  try {
    const bSnap = await getDocs(
      query(collection(firestore, 'bookings'), where('vehicleId', '==', Number(vehicleId)))
    );
    if (!bSnap.empty) {
      throw new AppError(
        'Unit memiliki riwayat pemesanan sehingga tidak dapat dihapus. Ubah status ke Perawatan jika ingin menonaktifkan.',
        409
      );
    }

    const mSnap = await getDocs(
      query(
        collection(firestore, 'maintenanceLogs'),
        where('vehicleId', '==', Number(vehicleId))
      )
    );
    for (const mDoc of mSnap.docs) {
      await deleteDoc(doc(firestore, 'maintenanceLogs', mDoc.id));
    }

    const vSnap = await getDocs(
      query(collection(firestore, 'vehicles'), where('id', '==', Number(vehicleId)))
    );
    if (vSnap.empty) {
      throw new AppError('Unit kendaraan tidak ditemukan.', 404);
    }

    const deletedData = vSnap.docs[0].data();
    await deleteDoc(doc(firestore, 'vehicles', vSnap.docs[0].id));
    return deletedData;
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error('Firestore error in deleteVehicle:', error);
    throw new Error('Gagal menghapus unit kendaraan.', { cause: error });
  }
}

export async function listMaintenanceLogs() {
  try {
    const [mSnap, vSnap] = await Promise.all([
      getDocs(collection(firestore, 'maintenanceLogs')),
      getDocs(collection(firestore, 'vehicles')),
    ]);
    if (mSnap.empty) return [];

    const logs = mSnap.docs
      .map((d) => d.data() as any)
      .sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));

    const vehicleMap = new Map(vSnap.docs.map((d) => [d.data().id, d.data()]));

    return logs.map((l) => ({
      ...l,
      vehicle: vehicleMap.get(l.vehicleId) || null,
    }));
  } catch (error) {
    console.error('Firestore error in listMaintenanceLogs:', error);
    throw new Error('Gagal memuat catatan perawatan armada.', { cause: error });
  }
}

export async function createMaintenanceLog(input: {
  vehicleId: number;
  title: string;
  serviceDate: string;
  cost: number;
  status: string;
  notes?: string;
}) {
  try {
    const vehicle = await getVehicleById(input.vehicleId);
    if (!vehicle) {
      throw new AppError('Unit kendaraan tidak ditemukan.', 404);
    }

    const newId = generateNumericId();
    const log = {
      id: newId,
      vehicleId: Number(input.vehicleId),
      title: input.title.trim(),
      serviceDate: input.serviceDate,
      cost: Number(input.cost) || 0,
      status: input.status || 'scheduled',
      notes: input.notes?.trim() || null,
      createdAt: new Date().toISOString(),
    };

    await setDoc(doc(firestore, 'maintenanceLogs', String(newId)), log);

    if (input.status === 'in_progress') {
      await updateVehicle(input.vehicleId, { status: 'maintenance' });
    }

    return log;
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error('Firestore error in createMaintenanceLog:', error);
    throw new Error('Gagal mencatat jadwal perawatan.', { cause: error });
  }
}

export async function updateMaintenanceLogStatus(logId: number, status: string) {
  const allowed = ['scheduled', 'in_progress', 'completed'];
  if (!allowed.includes(status)) {
    throw new AppError('Status perawatan tidak valid.', 400);
  }

  try {
    const mSnap = await getDocs(
      query(collection(firestore, 'maintenanceLogs'), where('id', '==', Number(logId)))
    );
    if (mSnap.empty) {
      throw new AppError('Catatan perawatan tidak ditemukan.', 404);
    }
    const existing = mSnap.docs[0].data() as any;

    const updated = { ...existing, status };
    await updateDoc(doc(firestore, 'maintenanceLogs', mSnap.docs[0].id), { status });

    if (status === 'in_progress') {
      await updateVehicle(existing.vehicleId, { status: 'maintenance' });
    } else if (status === 'completed') {
      await updateVehicle(existing.vehicleId, { status: 'available' });
    }

    return updated;
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error('Firestore error in updateMaintenanceLogStatus:', error);
    throw new Error('Gagal memperbarui status perawatan.', { cause: error });
  }
}

export async function getFleetAnalytics() {
  try {
    const [vSnap, bSnap, pSnap] = await Promise.all([
      getDocs(collection(firestore, 'vehicles')),
      getDocs(collection(firestore, 'bookings')),
      getDocs(collection(firestore, 'payments')),
    ]);

    const allVehicles = vSnap.docs.map((d) => d.data() as any);
    const allBookings = bSnap.docs.map((d) => d.data() as any);
    const allPayments = pSnap.docs.map((d) => d.data() as any);

    const totalVehicles = allVehicles.length;
    const availableCount = allVehicles.filter((v) => v.status === 'available').length;
    const rentedCount = allVehicles.filter((v) => v.status === 'rented').length;
    const maintenanceCount = allVehicles.filter((v) => v.status === 'maintenance').length;

    const paidRevenue = allPayments
      .filter((p) => p.status === 'paid')
      .reduce((sum, p) => sum + p.amount, 0);

    const pendingRevenue = allPayments
      .filter((p) => p.status === 'pending')
      .reduce((sum, p) => sum + p.amount, 0);

    const activeBookingsCount = allBookings.filter((b) =>
      ['confirmed', 'active'].includes(b.status)
    ).length;

    const utilizationRate =
      totalVehicles > 0
        ? Math.round(((rentedCount + activeBookingsCount) / totalVehicles) * 100)
        : 0;

    return {
      totalVehicles,
      availableCount,
      rentedCount,
      maintenanceCount,
      paidRevenue,
      pendingRevenue,
      activeBookingsCount,
      totalBookingsCount: allBookings.length,
      utilizationRate: Math.min(utilizationRate, 100),
    };
  } catch (error) {
    console.error('Firestore error in getFleetAnalytics:', error);
    throw new Error('Gagal menghitung statistik armada.', { cause: error });
  }
}