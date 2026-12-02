import React, { useCallback, useEffect, useState } from 'react';
import {
  Pencil,
  Plus,
  Search,
  ShieldAlert,
  Trash2,
  Wrench,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import {
  BOOKING_STATUS_LABEL,
  FLEET_LOCATIONS,
  formatDateID,
  formatIDR,
  PAYMENT_METHOD_MAP,
  PAYMENT_STATUS_LABEL,
  STUDIO_IMAGE_PRESETS,
  todayISO,
  VEHICLE_STATUS_LABEL,
} from '../lib/format.ts';
import type {
  Booking,
  FleetAnalytics,
  MaintenanceLog,
  Vehicle,
} from '../types.ts';

type FleetSubTab = 'units' | 'bookings' | 'maintenance';

export const FleetDashboardView: React.FC<{ onFleetUpdated: () => void }> = ({
  onFleetUpdated,
}) => {
  const { dbUser, firebaseUser, getFreshToken, signInWithGoogle } = useAuth();
  const [subTab, setSubTab] = useState<FleetSubTab>('units');

  const [analytics, setAnalytics] = useState<FleetAnalytics | null>(null);
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [maintenanceLogs, setMaintenanceLogs] = useState<MaintenanceLog[]>([]);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [unitSearch, setUnitSearch] = useState('');
  const [unitStatusFilter, setUnitStatusFilter] = useState('all');

  // Vehicle form modal state
  const [vehicleModalOpen, setVehicleModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [vForm, setVForm] = useState({
    name: '',
    brand: '',
    category: 'MPV',
    plateNumber: '',
    year: 2025,
    transmission: 'Otomatis',
    fuelType: 'Bensin',
    seats: 7,
    dailyRate: 650000,
    driverDailyFee: 200000,
    location: 'Jakarta Selatan',
    mileageKm: 5000,
    status: 'available',
    imageUrl: STUDIO_IMAGE_PRESETS[1].url,
    description: '',
    features: 'Apple CarPlay, Kamera Mundur, Asuransi Dasar',
    isFeatured: true,
  });

  // Maintenance modal state
  const [maintModalOpen, setMaintModalOpen] = useState(false);
  const [mForm, setMForm] = useState({
    vehicleId: 0,
    title: '',
    serviceDate: todayISO(0),
    cost: 750000,
    status: 'in_progress',
    notes: '',
  });

  const loadDashboard = useCallback(async () => {
    if (!firebaseUser || dbUser?.role !== 'admin') return;
    setLoading(true);
    setErrorMsg(null);
    try {
      const token = await getFreshToken();
      const headers = { Authorization: `Bearer ${token}` };

      const [aRes, vRes, bRes, mRes] = await Promise.all([
        fetch('/api/fleet/analytics', { headers }),
        fetch('/api/vehicles'),
        fetch('/api/fleet/bookings', { headers }),
        fetch('/api/fleet/maintenance', { headers }),
      ]);

      if (!aRes.ok) {
        const err = await aRes.json();
        setErrorMsg(err.error || 'Gagal memuat dashboard armada.');
        return;
      }

      const [aData, vData, bData, mData] = await Promise.all([
        aRes.json(),
        vRes.json(),
        bRes.json(),
        mRes.json(),
      ]);

      setAnalytics(aData.analytics);
      setVehicles(vData.vehicles || []);
      setBookings(bData.bookings || []);
      setMaintenanceLogs(mData.logs || []);
    } catch {
      setErrorMsg('Gagal terhubung ke server manajemen armada.');
    } finally {
      setLoading(false);
    }
  }, [firebaseUser, dbUser?.role, getFreshToken]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const openAddVehicle = () => {
    setEditingVehicle(null);
    setVForm({
      name: '',
      brand: '',
      category: 'MPV',
      plateNumber: '',
      year: 2025,
      transmission: 'Otomatis',
      fuelType: 'Bensin',
      seats: 7,
      dailyRate: 650000,
      driverDailyFee: 200000,
      location: 'Jakarta Selatan',
      mileageKm: 5000,
      status: 'available',
      imageUrl: STUDIO_IMAGE_PRESETS[1].url,
      description: '',
      features: 'Apple CarPlay, Kamera Mundur, Asuransi Dasar',
      isFeatured: true,
    });
    setVehicleModalOpen(true);
  };

  const openEditVehicle = (v: Vehicle) => {
    let featList = '';
    try {
      featList = JSON.parse(v.features).join(', ');
    } catch {
      featList = v.features;
    }
    setEditingVehicle(v);
    setVForm({
      name: v.name,
      brand: v.brand,
      category: v.category,
      plateNumber: v.plateNumber,
      year: v.year,
      transmission: v.transmission,
      fuelType: v.fuelType,
      seats: v.seats,
      dailyRate: v.dailyRate,
      driverDailyFee: v.driverDailyFee,
      location: v.location,
      mileageKm: v.mileageKm,
      status: v.status,
      imageUrl: v.imageUrl,
      description: v.description,
      features: featList,
      isFeatured: v.isFeatured,
    });
    setVehicleModalOpen(true);
  };

  const handleSaveVehicle = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      const token = await getFreshToken();
      const payload = {
        ...vForm,
        features: vForm.features
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      };

      const url = editingVehicle
        ? `/api/fleet/vehicles/${editingVehicle.id}`
        : '/api/fleet/vehicles';
      const method = editingVehicle ? 'PATCH' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Gagal menyimpan unit armada.');
        return;
      }

      setVehicleModalOpen(false);
      await loadDashboard();
      onFleetUpdated();
    } catch {
      setErrorMsg('Gagal menyimpan perubahan ke database.');
    }
  };

  const handleQuickVehicleStatus = async (vehicleId: number, status: string) => {
    try {
      const token = await getFreshToken();
      const res = await fetch(`/api/fleet/vehicles/${vehicleId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        await loadDashboard();
        onFleetUpdated();
      }
    } catch {
      // handled cleanly
    }
  };

  const handleDeleteVehicle = async (vehicleId: number) => {
    setErrorMsg(null);
    try {
      const token = await getFreshToken();
      const res = await fetch(`/api/fleet/vehicles/${vehicleId}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Unit tidak dapat dihapus.');
        return;
      }
      await loadDashboard();
      onFleetUpdated();
    } catch {
      setErrorMsg('Gagal menghapus unit.');
    }
  };

  const handleBookingStatusChange = async (bookingId: number, status: string) => {
    try {
      const token = await getFreshToken();
      const res = await fetch(`/api/fleet/bookings/${bookingId}/status`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        await loadDashboard();
        onFleetUpdated();
      }
    } catch {
      // handled
    }
  };

  const handleCreateMaintenance = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    try {
      const token = await getFreshToken();
      const res = await fetch('/api/fleet/maintenance', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(mForm),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Gagal mencatat perawatan.');
        return;
      }
      setMaintModalOpen(false);
      await loadDashboard();
      onFleetUpdated();
    } catch {
      setErrorMsg('Gagal menyimpan jadwal perawatan.');
    }
  };

  const handleMaintenanceStatusChange = async (logId: number, status: string) => {
    try {
      const token = await getFreshToken();
      const res = await fetch(`/api/fleet/maintenance/${logId}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        await loadDashboard();
        onFleetUpdated();
      }
    } catch {
      // handled
    }
  };

  if (!firebaseUser || dbUser?.role !== 'admin') {
    return (
      <section className="max-w-3xl mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-slate-200 rounded-2xl p-10 space-y-4">
          <ShieldAlert className="w-10 h-10 text-slate-500 mx-auto" />
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Akses Khusus Admin Armada
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            {firebaseUser
              ? `Akun Anda (${dbUser?.email || firebaseUser.email}) terdaftar sebagai pelanggan. Masuk menggunakan akun admin armada untuk mengelola unit, transaksi, dan jadwal servis.`
              : 'Masuk dengan akun Google admin armada untuk mengakses kontrol inventaris, kalender perawatan, dan settlement transaksi.'}
          </p>
          {!firebaseUser && (
            <button
              type="button"
              onClick={signInWithGoogle}
              className="mt-2 px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
            >
              Masuk Google Admin
            </button>
          )}
        </div>
      </section>
    );
  }

  const filteredVehicles = vehicles.filter((v) => {
    if (unitStatusFilter !== 'all' && v.status !== unitStatusFilter) return false;
    if (unitSearch.trim()) {
      const q = unitSearch.toLowerCase();
      return `${v.name} ${v.plateNumber} ${v.location} ${v.category}`
        .toLowerCase()
        .includes(q);
    }
    return true;
  });

  return (
    <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-slate-500">
            Operasional / Manajemen Armada
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Konsol Manajemen Armada
          </h1>
        </div>
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => {
              setMForm({
                vehicleId: vehicles[0]?.id || 0,
                title: '',
                serviceDate: todayISO(0),
                cost: 750000,
                status: 'in_progress',
                notes: '',
              });
              setMaintModalOpen(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-800 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Wrench className="w-4 h-4" />
            <span>Catat Servis</span>
          </button>
          <button
            type="button"
            onClick={openAddVehicle}
            className="inline-flex items-center gap-2 px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>Tambah Unit</span>
          </button>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {errorMsg}
        </div>
      )}

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Total Armada</p>
          <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-1">
            {analytics ? analytics.totalVehicles : '-'} Unit
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {analytics?.maintenanceCount ?? 0} dalam perawatan bengkel
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Siap Sewa Sekarang</p>
          <p className="font-mono text-2xl font-bold text-emerald-700 tabular-nums mt-1">
            {analytics ? analytics.availableCount : '-'} Unit
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {analytics?.rentedCount ?? 0} unit sedang beroperasi
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">Utilisasi Armada</p>
          <p className="font-mono text-2xl font-bold text-slate-900 tabular-nums mt-1">
            {analytics ? `${analytics.utilizationRate}%` : '-'}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            {analytics?.activeBookingsCount ?? 0} pesanan aktif / terjadwal
          </p>
        </div>
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <p className="text-xs font-medium text-slate-500">
            Pendapatan Terkonfirmasi
          </p>
          <p className="font-mono text-2xl font-bold text-blue-700 tabular-nums mt-1">
            {analytics ? formatIDR(analytics.paidRevenue) : '-'}
          </p>
          <p className="text-xs text-slate-500 mt-1 tabular-nums">
            Tertunda: {analytics ? formatIDR(analytics.pendingRevenue) : 'Rp 0'}
          </p>
        </div>
      </div>

      {/* Sub-navigation segmented tabs */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-3">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setSubTab('units')}
            className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'units'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Daftar Armada ({vehicles.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('bookings')}
            className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'bookings'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Pemesanan & Pembayaran ({bookings.length})
          </button>
          <button
            type="button"
            onClick={() => setSubTab('maintenance')}
            className={`px-3.5 py-1.5 text-sm font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap ${
              subTab === 'maintenance'
                ? 'bg-white text-slate-900 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            Jadwal Perawatan ({maintenanceLogs.length})
          </button>
        </div>

        {subTab === 'units' && (
          <div className="flex items-center gap-2.5">
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={unitSearch}
                onChange={(e) => setUnitSearch(e.target.value)}
                placeholder="Cari unit atau pelat..."
                className="h-9 pl-9 pr-3 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>
            <select
              value={unitStatusFilter}
              onChange={(e) => setUnitStatusFilter(e.target.value)}
              className="h-9 px-3 text-sm bg-white border border-slate-300 rounded-lg"
            >
              <option value="all">Semua Status</option>
              <option value="available">Tersedia</option>
              <option value="rented">Sedang Disewa</option>
              <option value="maintenance">Perawatan</option>
            </select>
          </div>
        )}
      </div>

      {/* Tab 1: Units Data Table */}
      {subTab === 'units' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Unit Armada</th>
                <th className="py-3 px-4">Pelat Nomor</th>
                <th className="py-3 px-4">Lokasi Cabang</th>
                <th className="py-3 px-4 text-right">Odometer</th>
                <th className="py-3 px-4 text-right">Tarif / Hari</th>
                <th className="py-3 px-4">Status Operasional</th>
                <th className="py-3 px-4 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading && vehicles.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    Memuat data armada...
                  </td>
                </tr>
              ) : filteredVehicles.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-slate-500">
                    Tidak ada unit armada yang sesuai filter.
                  </td>
                </tr>
              ) : (
                filteredVehicles.map((v) => (
                  <tr key={v.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">
                        {v.name}
                      </div>
                      <div className="text-xs text-slate-500">
                        {v.category} · {v.transmission} · {v.year}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs font-medium text-slate-800">
                      {v.plateNumber}
                    </td>
                    <td className="py-3 px-4 text-slate-700">{v.location}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-700">
                      {v.mileageKm.toLocaleString('id-ID')} km
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-slate-900">
                      {formatIDR(v.dailyRate)}
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={v.status}
                        onChange={(e) =>
                          handleQuickVehicleStatus(v.id, e.target.value)
                        }
                        aria-label={`Ubah status ${v.name}`}
                        className={`h-8 px-2.5 text-xs font-semibold rounded-md border ${
                          v.status === 'available'
                            ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                            : v.status === 'rented'
                            ? 'bg-blue-50 border-blue-200 text-blue-800'
                            : 'bg-amber-50 border-amber-200 text-amber-800'
                        }`}
                      >
                        <option value="available">
                          {VEHICLE_STATUS_LABEL.available}
                        </option>
                        <option value="rented">
                          {VEHICLE_STATUS_LABEL.rented}
                        </option>
                        <option value="maintenance">
                          {VEHICLE_STATUS_LABEL.maintenance}
                        </option>
                      </select>
                    </td>
                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEditVehicle(v)}
                          title="Edit unit"
                          className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md cursor-pointer"
                        >
                          <Pencil className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteVehicle(v.id)}
                          title="Hapus unit"
                          className="p-1.5 text-slate-500 hover:text-red-600 hover:bg-red-50 rounded-md cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 2: Bookings & Payments Table */}
      {subTab === 'bookings' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Kode & Penyewa</th>
                <th className="py-3 px-4">Unit Armada</th>
                <th className="py-3 px-4">Jadwal Sewa</th>
                <th className="py-3 px-4">Pembayaran</th>
                <th className="py-3 px-4 text-right">Total</th>
                <th className="py-3 px-4">Status Operasional</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {bookings.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-500">
                    Belum ada pemesanan masuk.
                  </td>
                </tr>
              ) : (
                bookings.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4">
                      <div className="font-mono text-xs font-semibold text-slate-900">
                        {b.bookingCode}
                      </div>
                      <div className="text-xs text-slate-600">
                        {b.customerName} · {b.customerPhone}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">
                        {b.vehicle?.name || `#${b.vehicleId}`}
                      </div>
                      <div className="text-xs text-slate-500">
                        {b.withDriver ? 'Dengan Supir' : 'Lepas Kunci'} ·{' '}
                        {b.pickupLocation}
                      </div>
                    </td>
                    <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums">
                      {formatDateID(b.startDate)} – {formatDateID(b.endDate)} (
                      {b.totalDays}h)
                    </td>
                    <td className="py-3 px-4 text-xs">
                      {b.payment ? (
                        <div>
                          <span className="font-medium text-slate-900">
                            {PAYMENT_METHOD_MAP[b.payment.method] ||
                              b.payment.method}
                          </span>
                          <div
                            className={
                              b.payment.status === 'paid'
                                ? 'text-emerald-700 font-semibold'
                                : 'text-amber-700'
                            }
                          >
                            {PAYMENT_STATUS_LABEL[b.payment.status] ||
                              b.payment.status}
                          </div>
                        </div>
                      ) : (
                        '-'
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums text-slate-900">
                      {formatIDR(b.totalAmount)}
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={b.status}
                        onChange={(e) =>
                          handleBookingStatusChange(b.id, e.target.value)
                        }
                        className="h-8 px-2.5 text-xs font-medium bg-white border border-slate-300 rounded-md"
                      >
                        <option value="pending_payment">
                          {BOOKING_STATUS_LABEL.pending_payment}
                        </option>
                        <option value="confirmed">
                          {BOOKING_STATUS_LABEL.confirmed}
                        </option>
                        <option value="active">
                          {BOOKING_STATUS_LABEL.active}
                        </option>
                        <option value="completed">
                          {BOOKING_STATUS_LABEL.completed}
                        </option>
                        <option value="cancelled">
                          {BOOKING_STATUS_LABEL.cancelled}
                        </option>
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Tab 3: Maintenance Logs Table */}
      {subTab === 'maintenance' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-left border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Tanggal</th>
                <th className="py-3 px-4">Unit Armada</th>
                <th className="py-3 px-4">Pekerjaan Servis</th>
                <th className="py-3 px-4 text-right">Estimasi Biaya</th>
                <th className="py-3 px-4">Status Pengerjaan</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {maintenanceLogs.length === 0 ? (
                <tr>
                  <td colSpan={5} className="py-8 text-center text-slate-500">
                    Belum ada catatan perawatan bengkel.
                  </td>
                </tr>
              ) : (
                maintenanceLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-slate-50/70">
                    <td className="py-3 px-4 font-mono text-xs text-slate-700 tabular-nums">
                      {formatDateID(log.serviceDate)}
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">
                        {log.vehicle?.name || `#${log.vehicleId}`}
                      </div>
                      <div className="font-mono text-xs text-slate-500">
                        {log.vehicle?.plateNumber}
                      </div>
                    </td>
                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-900">
                        {log.title}
                      </div>
                      {log.notes && (
                        <div className="text-xs text-slate-500">{log.notes}</div>
                      )}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900">
                      {formatIDR(log.cost)}
                    </td>
                    <td className="py-3 px-4">
                      <select
                        value={log.status}
                        onChange={(e) =>
                          handleMaintenanceStatusChange(log.id, e.target.value)
                        }
                        className="h-8 px-2.5 text-xs font-medium bg-white border border-slate-300 rounded-md"
                      >
                        <option value="scheduled">Terjadwal</option>
                        <option value="in_progress">Sedang Dikerjakan</option>
                        <option value="completed">Selesai (Unit Siap)</option>
                      </select>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal: Add/Edit Vehicle */}
      {vehicleModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4 overflow-y-auto"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleSaveVehicle}
            className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto p-6 space-y-5 shadow-xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="font-display text-lg font-bold text-slate-900">
                {editingVehicle ? 'Edit Unit Armada' : 'Tambah Unit Armada Baru'}
              </h3>
              <button
                type="button"
                onClick={() => setVehicleModalOpen(false)}
                className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Nama Model
                </label>
                <input
                  type="text"
                  required
                  value={vForm.name}
                  onChange={(e) => setVForm({ ...vForm, name: e.target.value })}
                  placeholder="Toyota Innova Zenix Q"
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Merek
                </label>
                <input
                  type="text"
                  required
                  value={vForm.brand}
                  onChange={(e) => setVForm({ ...vForm, brand: e.target.value })}
                  placeholder="Toyota"
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Kategori
                </label>
                <select
                  value={vForm.category}
                  onChange={(e) =>
                    setVForm({ ...vForm, category: e.target.value })
                  }
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="City Car">City Car</option>
                  <option value="MPV">MPV</option>
                  <option value="SUV">SUV</option>
                  <option value="Sedan">Sedan</option>
                  <option value="Electric">Electric</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Pelat Nomor
                </label>
                <input
                  type="text"
                  required
                  value={vForm.plateNumber}
                  onChange={(e) =>
                    setVForm({ ...vForm, plateNumber: e.target.value })
                  }
                  placeholder="B 1234 VLD"
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg font-mono uppercase"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Tarif Harian (IDR)
                </label>
                <input
                  type="number"
                  required
                  min={100000}
                  value={vForm.dailyRate}
                  onChange={(e) =>
                    setVForm({ ...vForm, dailyRate: Number(e.target.value) })
                  }
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Biaya Supir / Hari (IDR)
                </label>
                <input
                  type="number"
                  required
                  min={0}
                  value={vForm.driverDailyFee}
                  onChange={(e) =>
                    setVForm({
                      ...vForm,
                      driverDailyFee: Number(e.target.value),
                    })
                  }
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Lokasi Cabang
                </label>
                <select
                  value={vForm.location}
                  onChange={(e) =>
                    setVForm({ ...vForm, location: e.target.value })
                  }
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {FLEET_LOCATIONS.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Transmisi & Bahan Bakar
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <select
                    value={vForm.transmission}
                    onChange={(e) =>
                      setVForm({ ...vForm, transmission: e.target.value })
                    }
                    className="h-10 px-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Otomatis">Otomatis</option>
                    <option value="Manual">Manual</option>
                  </select>
                  <select
                    value={vForm.fuelType}
                    onChange={(e) =>
                      setVForm({ ...vForm, fuelType: e.target.value })
                    }
                    className="h-10 px-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    <option value="Bensin">Bensin</option>
                    <option value="Hybrid">Hybrid</option>
                    <option value="Listrik">Listrik</option>
                    <option value="Diesel">Diesel</option>
                  </select>
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Kapasitas Kursi & Tahun
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={2}
                    max={12}
                    value={vForm.seats}
                    onChange={(e) =>
                      setVForm({ ...vForm, seats: Number(e.target.value) })
                    }
                    className="h-10 px-3 text-sm border border-slate-300 rounded-lg font-mono"
                  />
                  <input
                    type="number"
                    min={2018}
                    max={2027}
                    value={vForm.year}
                    onChange={(e) =>
                      setVForm({ ...vForm, year: Number(e.target.value) })
                    }
                    className="h-10 px-3 text-sm border border-slate-300 rounded-lg font-mono"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Odometer (km)
                </label>
                <input
                  type="number"
                  min={0}
                  value={vForm.mileageKm}
                  onChange={(e) =>
                    setVForm({ ...vForm, mileageKm: Number(e.target.value) })
                  }
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg font-mono"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Preset Foto Studio Armada
                </label>
                <select
                  value={vForm.imageUrl}
                  onChange={(e) =>
                    setVForm({ ...vForm, imageUrl: e.target.value })
                  }
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {STUDIO_IMAGE_PRESETS.map((p) => (
                    <option key={p.url} value={p.url}>
                      {p.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Deskripsi Singkat
                </label>
                <textarea
                  rows={2}
                  value={vForm.description}
                  onChange={(e) =>
                    setVForm({ ...vForm, description: e.target.value })
                  }
                  placeholder="Ringkasan keunggulan kenyamanan dan performa kendaraan."
                  className="w-full p-3 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="sm:col-span-2">
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Fitur (pisahkan dengan koma)
                </label>
                <input
                  type="text"
                  value={vForm.features}
                  onChange={(e) =>
                    setVForm({ ...vForm, features: e.target.value })
                  }
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
                />
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-200">
              <button
                type="button"
                onClick={() => setVehicleModalOpen(false)}
                className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
              >
                {editingVehicle ? 'Simpan Perubahan' : 'Tambahkan Unit'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Modal: Maintenance Log */}
      {maintModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleCreateMaintenance}
            className="bg-white border border-slate-200 rounded-2xl w-full max-w-lg p-6 space-y-4 shadow-xl"
          >
            <div className="flex items-center justify-between pb-3 border-b border-slate-200">
              <h3 className="font-display text-lg font-bold text-slate-900">
                Catat Jadwal Perawatan Armada
              </h3>
              <button
                type="button"
                onClick={() => setMaintModalOpen(false)}
                className="p-1.5 text-slate-500 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Pilih Unit Armada
              </label>
              <select
                required
                value={mForm.vehicleId}
                onChange={(e) =>
                  setMForm({ ...mForm, vehicleId: Number(e.target.value) })
                }
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
              >
                {vehicles.map((v) => (
                  <option key={v.id} value={v.id}>
                    {v.name} ({v.plateNumber})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Jenis Pekerjaan / Servis
              </label>
              <input
                type="text"
                required
                value={mForm.title}
                onChange={(e) => setMForm({ ...mForm, title: e.target.value })}
                placeholder="Ganti oli & pengecekan rem 20.000 km"
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Tanggal Servis
                </label>
                <input
                  type="date"
                  required
                  value={mForm.serviceDate}
                  onChange={(e) =>
                    setMForm({ ...mForm, serviceDate: e.target.value })
                  }
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg font-mono"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Biaya (IDR)
                </label>
                <input
                  type="number"
                  min={0}
                  value={mForm.cost}
                  onChange={(e) =>
                    setMForm({ ...mForm, cost: Number(e.target.value) })
                  }
                  className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg font-mono"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Status
              </label>
              <select
                value={mForm.status}
                onChange={(e) => setMForm({ ...mForm, status: e.target.value })}
                className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="scheduled">Terjadwal</option>
                <option value="in_progress">
                  Sedang Dikerjakan (Otomatis kunci unit)
                </option>
                <option value="completed">Selesai</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">
                Catatan Bengkel
              </label>
              <textarea
                rows={2}
                value={mForm.notes}
                onChange={(e) => setMForm({ ...mForm, notes: e.target.value })}
                className="w-full p-3 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setMaintModalOpen(false)}
                className="px-4 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg cursor-pointer"
              >
                Batal
              </button>
              <button
                type="submit"
                className="px-5 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
              >
                Simpan Jadwal
              </button>
            </div>
          </form>
        </div>
      )}
    </section>
  );
};
