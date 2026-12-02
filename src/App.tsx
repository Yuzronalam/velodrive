import React, { useCallback, useEffect, useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import { BookingModal } from './components/BookingModal.tsx';
import { FleetDashboardView } from './components/FleetDashboardView.tsx';
import { Header, type ActiveTab } from './components/Header.tsx';
import { MyBookingsView } from './components/MyBookingsView.tsx';
import { VehicleImage } from './components/VehicleImage.tsx';
import { AuthProvider } from './context/AuthContext.tsx';
import {
  FLEET_LOCATIONS,
  formatIDR,
  todayISO,
  VEHICLE_CATEGORIES,
  VEHICLE_STATUS_LABEL,
} from './lib/format.ts';
import type { Vehicle } from './types.ts';

function StorefrontApp() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('storefront');

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [selectedCategory, setSelectedCategory] = useState('Semua');
  const [selectedLocation, setSelectedLocation] = useState('Semua Lokasi');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<'price_asc' | 'price_desc'>('price_asc');
  const [searchStartDate, setSearchStartDate] = useState(todayISO(0));
  const [searchEndDate, setSearchEndDate] = useState(todayISO(2));

  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);

  const fetchVehicles = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const res = await fetch('/api/vehicles');
      const data = await res.json();
      if (!res.ok) {
        setLoadError(data.error || 'Gagal memuat katalog armada.');
        return;
      }
      setVehicles(data.vehicles || []);
    } catch {
      setLoadError('Tidak dapat terhubung ke server katalog.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchVehicles();
  }, [fetchVehicles]);

  const handleNavigate = (tab: ActiveTab, sectionId?: string) => {
    setActiveTab(tab);
    if (sectionId) {
      setTimeout(() => {
        document
          .getElementById(sectionId)
          ?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const filteredVehicles = vehicles
    .filter((v) => {
      if (selectedCategory !== 'Semua' && v.category !== selectedCategory) {
        return false;
      }
      if (
        selectedLocation !== 'Semua Lokasi' &&
        v.location !== selectedLocation
      ) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.trim().toLowerCase();
        const hay = `${v.name} ${v.brand} ${v.category} ${v.location} ${v.fuelType}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    })
    .sort((a, b) =>
      sortBy === 'price_asc'
        ? a.dailyRate - b.dailyRate
        : b.dailyRate - a.dailyRate
    );

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Header activeTab={activeTab} onNavigate={handleNavigate} />

      <main className="flex-1">
        {activeTab === 'storefront' && (
          <>
            {/* Section 1: Architectural Hero Split + Full-Width Availability Strip */}
            <section className="bg-white border-b border-slate-200">
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 space-y-8">
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
                  <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
                    <p className="text-xs font-semibold tracking-wide text-blue-700">
                      Jakarta · Bandung · Surabaya · Bali
                    </p>
                    <h1
                      className="font-display font-bold text-slate-900 tracking-tight leading-[1.12] text-balance"
                      style={{ fontSize: 'clamp(2.25rem, 4vw, 3.35rem)' }}
                    >
                      Sewa Mobil Modern, Pemesanan Instan & Siap Jalan.
                    </h1>
                    <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                      Pilih armada terawat mulai dari city car hemat hingga SUV
                      dan mobil listrik. Cek jadwal secara langsung, bayar aman
                      via QRIS atau Virtual Account, dan ambil unit tanpa antre.
                    </p>
                    <div className="pt-1 flex flex-wrap items-center gap-4">
                      <button
                        type="button"
                        onClick={() =>
                          document
                            .getElementById('katalog-armada')
                            ?.scrollIntoView({ behavior: 'smooth' })
                        }
                        className="inline-flex items-center gap-2 px-6 py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-xl transition-colors cursor-pointer whitespace-nowrap"
                      >
                        <span>Jelajahi Armada</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                      <span className="text-xs text-slate-500">
                        Gratis pembatalan sebelum jadwal sewa
                      </span>
                    </div>
                  </div>

                  <div className="lg:col-span-6">
                    <div className="aspect-[16/9] lg:aspect-auto lg:h-full min-h-[280px] rounded-2xl overflow-hidden bg-slate-100 border border-slate-200">
                      <VehicleImage
                        src="/src/assets/images/hero_luxury_suv_1796113927170.jpg"
                        alt="Armada VeloDrive Luxury SUV"
                        className="w-full h-full object-cover"
                      />
                    </div>
                  </div>
                </div>

                {/* 4-Column Booking Availability Search Strip */}
                <div className="bg-slate-50 border border-slate-200 rounded-2xl p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Lokasi Cabang
                    </label>
                    <select
                      value={selectedLocation}
                      onChange={(e) => setSelectedLocation(e.target.value)}
                      className="w-full h-11 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
                    >
                      <option value="Semua Lokasi">Semua Lokasi</option>
                      {FLEET_LOCATIONS.map((loc) => (
                        <option key={loc} value={loc}>
                          {loc}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Tanggal Mulai
                    </label>
                    <input
                      type="date"
                      value={searchStartDate}
                      min={todayISO(0)}
                      onChange={(e) => setSearchStartDate(e.target.value)}
                      className="w-full h-11 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-blue-700"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Tanggal Kembali
                    </label>
                    <input
                      type="date"
                      value={searchEndDate}
                      min={searchStartDate}
                      onChange={(e) => setSearchEndDate(e.target.value)}
                      className="w-full h-11 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-900 font-mono focus:outline-none focus:ring-2 focus:ring-blue-700"
                    />
                  </div>
                  <div>
                    <button
                      type="button"
                      onClick={() =>
                        document
                          .getElementById('katalog-armada')
                          ?.scrollIntoView({ behavior: 'smooth' })
                      }
                      className="w-full h-11 px-5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                    >
                      Cari Unit Tersedia
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* Section 2: Featured Fleet Catalog Grid */}
            <section
              id="katalog-armada"
              className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8"
            >
              <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
                <div>
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                    Katalog Armada Pilihan
                  </h2>
                  <p className="text-sm text-slate-600 mt-1">
                    Harga sewa harian transparan, siap lepas kunci atau dengan
                    supir profesional.
                  </p>
                </div>

                {/* Filter & Search controls */}
                <div className="flex flex-wrap items-center gap-3">
                  <div className="relative">
                    <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="text"
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari merek atau model..."
                      className="h-10 pl-9 pr-3 text-sm bg-white border border-slate-300 rounded-lg w-56 focus:outline-none focus:ring-2 focus:ring-blue-700"
                    />
                  </div>
                  <select
                    value={sortBy}
                    onChange={(e) =>
                      setSortBy(e.target.value as 'price_asc' | 'price_desc')
                    }
                    aria-label="Urutkan armada"
                    className="h-10 px-3 text-sm bg-white border border-slate-300 rounded-lg text-slate-800"
                  >
                    <option value="price_asc">Tarif Terendah</option>
                    <option value="price_desc">Tarif Tertinggi</option>
                  </select>
                </div>
              </div>

              {/* Segmented Category Filter */}
              <div className="flex items-center gap-1.5 p-1 bg-slate-200/70 rounded-xl w-fit max-w-full overflow-x-auto">
                {VEHICLE_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => setSelectedCategory(cat)}
                    className={`px-4 py-2 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      selectedCategory === cat
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {cat}
                  </button>
                ))}
              </div>

              {loadError && (
                <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
                  {loadError}
                </div>
              )}

              {loading ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {[1, 2, 3, 4, 5, 6].map((n) => (
                    <div
                      key={n}
                      className="h-[380px] bg-white border border-slate-200 rounded-2xl animate-pulse"
                    />
                  ))}
                </div>
              ) : filteredVehicles.length === 0 ? (
                <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center space-y-3">
                  <p className="font-display text-lg font-semibold text-slate-900">
                    Tidak Ada Unit yang Sesuai Filter
                  </p>
                  <p className="text-sm text-slate-500">
                    Ubah kategori, lokasi cabang, atau kata kunci pencarian Anda.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedCategory('Semua');
                      setSelectedLocation('Semua Lokasi');
                      setSearchQuery('');
                    }}
                    className="px-4 py-2 text-sm font-medium text-blue-700 hover:bg-blue-50 rounded-lg cursor-pointer"
                  >
                    Reset Filter
                  </button>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredVehicles.map((v) => {
                    const isAvailable = v.status === 'available';
                    const statusTextColor =
                      v.status === 'available'
                        ? 'text-emerald-700'
                        : v.status === 'rented'
                        ? 'text-blue-700'
                        : 'text-amber-700';

                    return (
                      <article
                        key={v.id}
                        className="group bg-white border border-slate-200 rounded-2xl overflow-hidden flex flex-col transition-all duration-150 hover:-translate-y-0.5 hover:shadow-md"
                      >
                        <div className="aspect-[4/3] bg-slate-100 overflow-hidden">
                          <VehicleImage
                            src={v.imageUrl}
                            alt={v.name}
                            className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.02]"
                          />
                        </div>

                        <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                              <span className="truncate">
                                {v.category} · {v.location} · {v.year}
                              </span>
                              <span className={`font-semibold shrink-0 ${statusTextColor}`}>
                                {VEHICLE_STATUS_LABEL[v.status] || v.status}
                              </span>
                            </div>

                            <h3 className="font-display text-lg font-bold text-slate-900 leading-snug">
                              {v.name}
                            </h3>

                            <p className="text-xs text-slate-500">
                              {v.seats} Kursi · {v.transmission} · {v.fuelType}
                            </p>
                          </div>

                          <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3">
                            <div>
                              <span className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                                {formatIDR(v.dailyRate)}
                              </span>
                              <span className="text-xs text-slate-500">
                                {' '}
                                / hari
                              </span>
                            </div>

                            <button
                              type="button"
                              disabled={v.status === 'maintenance'}
                              onClick={() => setSelectedVehicle(v)}
                              className={`px-4 py-2 text-sm font-semibold rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                                isAvailable
                                  ? 'bg-slate-900 hover:bg-blue-700 text-white'
                                  : v.status === 'rented'
                                  ? 'bg-slate-100 hover:bg-slate-200 text-slate-900'
                                  : 'bg-slate-100 text-slate-400 cursor-not-allowed'
                              }`}
                            >
                              {v.status === 'maintenance'
                                ? 'Perawatan'
                                : 'Pesan Unit'}
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              )}
            </section>

            {/* Section 3: Transparent Rental Process */}
            <section
              id="cara-sewa"
              className="bg-white border-t border-slate-200 py-14"
            >
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-10">
                <div className="max-w-2xl">
                  <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
                    Proses Pemesanan Terstruktur dari Awal hingga Serah Terima
                  </h2>
                  <p className="text-sm sm:text-base text-slate-600 mt-2">
                    Setiap reservasi langsung terhubung ke jadwal armada dan
                    pembayaran digital resmi.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  <div className="pt-5 border-t border-slate-200 space-y-2">
                    <h3 className="font-display text-lg font-semibold text-slate-900">
                      01. Cek Jadwal & Pilih Layanan
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Sistem memvalidasi tanggal ketersediaan unit secara
                      langsung agar bebas bentrok jadwal, lengkap dengan opsi
                      lepas kunci atau supir.
                    </p>
                  </div>
                  <div className="pt-5 border-t border-slate-200 space-y-2">
                    <h3 className="font-display text-lg font-semibold text-slate-900">
                      02. Pembayaran Online Otomatis
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Dukungan QRIS Instan, Virtual Account BCA, Mandiri, BNI,
                      serta kartu kredit/debit dengan e-voucher otomatis setelah
                      settlement.
                    </p>
                  </div>
                  <div className="pt-5 border-t border-slate-200 space-y-2">
                    <h3 className="font-display text-lg font-semibold text-slate-900">
                      03. Armada Terawat & Siap Jalan
                    </h3>
                    <p className="text-sm text-slate-600 leading-relaxed">
                      Setiap unit dipantau melalui konsol manajemen armada
                      terpadu dengan riwayat servis berkala dan inspeksi sebelum
                      penyerahan kunci.
                    </p>
                  </div>
                </div>
              </div>
            </section>
          </>
        )}

        {activeTab === 'bookings' && <MyBookingsView />}

        {activeTab === 'fleet' && (
          <FleetDashboardView onFleetUpdated={fetchVehicles} />
        )}
      </main>

      <footer className="bg-white border-t border-slate-200 py-8 no-print">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <p>© 2026 VeloDrive by AlamRentCar Indonesia. Owner : Agusto Yuzron Alam.</p>
          <div className="flex items-center gap-6">
            <button
              type="button"
              onClick={() => handleNavigate('storefront', 'katalog-armada')}
              className="hover:text-slate-900 cursor-pointer"
            >
              Katalog Armada
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('bookings')}
              className="hover:text-slate-900 cursor-pointer"
            >
              Pesanan Saya
            </button>
            <button
              type="button"
              onClick={() => handleNavigate('fleet')}
              className="hover:text-slate-900 cursor-pointer"
            >
              Manajemen Armada
            </button>
          </div>
        </div>
      </footer>

      {selectedVehicle && (
        <BookingModal
          vehicle={selectedVehicle}
          initialStartDate={searchStartDate}
          initialEndDate={searchEndDate}
          onClose={() => setSelectedVehicle(null)}
          onBookingCompleted={fetchVehicles}
        />
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <StorefrontApp />
    </AuthProvider>
  );
}