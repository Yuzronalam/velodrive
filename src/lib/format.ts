export function formatIDR(amount: number): string {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    maximumFractionDigits: 0,
  }).format(amount);
}

export function formatDateID(dateStr: string): string {
  if (!dateStr) return '-';
  const d = new Date(dateStr.includes('T') ? dateStr : `${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return new Intl.DateTimeFormat('id-ID', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(d);
}

export function todayISO(offsetDays = 0): string {
  const d = new Date();
  d.setDate(d.getDate() + offsetDays);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function diffDaysInclusive(startDate: string, endDate: string): number {
  if (!startDate || !endDate) return 1;
  const s = new Date(`${startDate}T00:00:00Z`);
  const e = new Date(`${endDate}T00:00:00Z`);
  if (Number.isNaN(s.getTime()) || Number.isNaN(e.getTime())) return 1;
  const diff = Math.round((e.getTime() - s.getTime()) / 86400000) + 1;
  return diff > 0 ? diff : 0;
}

export function parseFeatures(raw: string): string[] {
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(String) : [];
  } catch {
    return [];
  }
}

export const VEHICLE_STATUS_LABEL: Record<string, string> = {
  available: 'Tersedia',
  rented: 'Sedang Disewa',
  maintenance: 'Perawatan',
};

export const BOOKING_STATUS_LABEL: Record<string, string> = {
  pending_payment: 'Menunggu Pembayaran',
  confirmed: 'Terkonfirmasi',
  active: 'Sedang Berjalan',
  completed: 'Selesai',
  cancelled: 'Dibatalkan',
};

export const PAYMENT_STATUS_LABEL: Record<string, string> = {
  pending: 'Menunggu Bayar',
  paid: 'Lunas',
  expired: 'Kedaluwarsa',
  refunded: 'Dikembalikan',
  failed: 'Gagal',
};

export const PAYMENT_METHOD_OPTIONS = [
  {
    id: 'QRIS',
    label: 'QRIS Instan',
    sublabel: 'Scan semua e-wallet & m-banking',
  },
  {
    id: 'VA_BCA',
    label: 'BCA Virtual Account',
    sublabel: 'Verifikasi otomatis 24 jam',
  },
  {
    id: 'VA_MANDIRI',
    label: 'Mandiri Virtual Account',
    sublabel: 'Livin & ATM Mandiri',
  },
  {
    id: 'VA_BNI',
    label: 'BNI Virtual Account',
    sublabel: 'Transfer antarbank & m-banking',
  },
  {
    id: 'EWALLET_GOPAY',
    label: 'GoPay / Dompet Digital',
    sublabel: 'Checkout cepat tanpa biaya tambahan',
  },
  {
    id: 'CARD',
    label: 'Kartu Kredit / Debit',
    sublabel: 'Visa & Mastercard 3DS',
  },
];

export const PAYMENT_METHOD_MAP: Record<string, string> = Object.fromEntries(
  PAYMENT_METHOD_OPTIONS.map((m) => [m.id, m.label])
);

export const FLEET_LOCATIONS = [
  'Jakarta Selatan',
  'Jakarta Pusat',
  'Bandung',
  'Surabaya',
  'Bali (Denpasar)',
  'Yogyakarta',
];

export const VEHICLE_CATEGORIES = [
  'Semua',
  'City Car',
  'MPV',
  'SUV',
  'Sedan',
  'Electric',
];

export const STUDIO_IMAGE_PRESETS = [
  {
    label: 'City Hatchback (Putih)',
    url: '/src/assets/images/car_city_hatchback_1796113926621.jpg',
  },
  {
    label: 'Family MPV (Silver)',
    url: '/src/assets/images/car_family_mpv_1796113927083.jpg',
  },
  {
    label: 'Executive Sedan (Hitam)',
    url: '/src/assets/images/car_executive_sedan_1796113925932.jpg',
  },
  {
    label: 'Adventure SUV (Abu Titanium)',
    url: '/src/assets/images/car_adventure_suv_1796113927212.jpg',
  },
  {
    label: 'Electric Crossover EV (Biru Es)',
    url: '/src/assets/images/car_electric_ev_1796113927348.jpg',
  },
  {
    label: 'Luxury SUV (Grafit)',
    url: '/src/assets/images/hero_luxury_suv_1796113927170.jpg',
  },
  {
    label: 'Audi_RS6',
    url: '/src/assets/images/Audi_RS6.jpg',
  },
  {
    label: 'BMW M3',
    url: '/src/assets/images/bmw_m3.jpg',
  },
  {
    label: 'Mercedes AMG G63',
    url: '/src/assets/images/amg_g63.jpg',
  },
  {
    label: 'Porsche Taycan Turbo S',
    url: '/src/assets/images/taycan.jpg',
  },
  {
    label: 'MINI Cooper S 3-Door',
    url: '/src/assets/images/mini_cooper.jpg',
  },
];
