import React, { useEffect, useState } from 'react';
import {
  Check,
  CheckCircle2,
  Copy,
  CreditCard,
  Printer,
  ShieldCheck,
  X,
  AlertCircle,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import {
  diffDaysInclusive,
  FLEET_LOCATIONS,
  formatDateID,
  formatIDR,
  parseFeatures,
  PAYMENT_METHOD_MAP,
  PAYMENT_METHOD_OPTIONS,
  todayISO,
} from '../lib/format.ts';
import type { Booking, Payment, Vehicle } from '../types.ts';
import { QrMatrixSvg } from './QrMatrixSvg.tsx';
import { VehicleImage } from './VehicleImage.tsx';

interface BookingModalProps {
  vehicle: Vehicle;
  initialStartDate?: string;
  initialEndDate?: string;
  initialPaymentBooking?: { booking: Booking; payment: Payment } | null;
  onClose: () => void;
  onBookingCompleted: () => void;
}

export const BookingModal: React.FC<BookingModalProps> = ({
  vehicle,
  initialStartDate,
  initialEndDate,
  initialPaymentBooking,
  onClose,
  onBookingCompleted,
}) => {
  const { firebaseUser, dbUser, getFreshToken, signInWithGoogle } = useAuth();

  const [step, setStep] = useState<'configure' | 'payment' | 'confirmed'>(
    initialPaymentBooking ? 'payment' : 'configure'
  );

  const [startDate, setStartDate] = useState(initialStartDate || todayISO(0));
  const [endDate, setEndDate] = useState(initialEndDate || todayISO(2));
  const [pickupLocation, setPickupLocation] = useState(vehicle.location);
  const [dropoffLocation, setDropoffLocation] = useState(vehicle.location);
  const [withDriver, setWithDriver] = useState(false);
  const [insuranceTier, setInsuranceTier] = useState<'standard' | 'full_cover'>(
    'standard'
  );
  const [paymentMethod, setPaymentMethod] = useState('QRIS');
  const [customerName, setCustomerName] = useState(
    dbUser?.name || firebaseUser?.displayName || ''
  );
  const [customerPhone, setCustomerPhone] = useState(dbUser?.phone || '');
  const [customerEmail, setCustomerEmail] = useState(
    dbUser?.email || firebaseUser?.email || ''
  );
  const [notes, setNotes] = useState('');

  const [availability, setAvailability] = useState<{
    checking: boolean;
    available: boolean;
    reason: string | null;
  }>({ checking: false, available: true, reason: null });

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const [activeBooking, setActiveBooking] = useState<Booking | null>(
    initialPaymentBooking?.booking || null
  );
  const [activePayment, setActivePayment] = useState<Payment | null>(
    initialPaymentBooking?.payment || null
  );

  useEffect(() => {
    if (dbUser) {
      setCustomerName((prev) => prev || dbUser.name);
      setCustomerEmail((prev) => prev || dbUser.email);
    }
  }, [dbUser]);

  useEffect(() => {
    if (step !== 'configure') return;
    const days = diffDaysInclusive(startDate, endDate);
    if (days <= 0) {
      setAvailability({
        checking: false,
        available: false,
        reason: 'Tanggal selesai harus sama atau setelah tanggal mulai.',
      });
      return;
    }

    let cancelled = false;
    setAvailability((prev) => ({ ...prev, checking: true }));
    fetch(
      `/api/vehicles/${vehicle.id}/availability?startDate=${encodeURIComponent(
        startDate
      )}&endDate=${encodeURIComponent(endDate)}`
    )
      .then((r) => r.json())
      .then((data) => {
        if (cancelled) return;
        setAvailability({
          checking: false,
          available: Boolean(data.available),
          reason: data.reason || null,
        });
      })
      .catch(() => {
        if (!cancelled) {
          setAvailability({
            checking: false,
            available: true,
            reason: null,
          });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [vehicle.id, startDate, endDate, step]);

  const totalDays = Math.max(1, diffDaysInclusive(startDate, endDate));
  const baseAmount = vehicle.dailyRate * totalDays;
  const driverAmount = withDriver ? vehicle.driverDailyFee * totalDays : 0;
  const insuranceAmount =
    insuranceTier === 'full_cover' ? 95000 * totalDays : 0;
  const subtotal = baseAmount + driverAmount + insuranceAmount;
  const serviceFee = Math.round(subtotal * 0.03);
  const totalAmount = subtotal + serviceFee;

  const features = parseFeatures(vehicle.features);

  const copyText = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 1800);
  };

  const handleCreateBooking = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!firebaseUser) {
      await signInWithGoogle();
      return;
    }

    if (!availability.available) {
      setErrorMsg(
        availability.reason || 'Jadwal tidak tersedia untuk tanggal ini.'
      );
      return;
    }

    if (!customerName.trim() || !customerPhone.trim() || !customerEmail.trim()) {
      setErrorMsg('Lengkapi nama lengkap, nomor WhatsApp/telepon, dan email.');
      return;
    }

    setSubmitting(true);
    try {
      const token = await getFreshToken();
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          vehicleId: vehicle.id,
          customerName,
          customerPhone,
          customerEmail,
          pickupLocation,
          dropoffLocation,
          startDate,
          endDate,
          withDriver,
          insuranceTier,
          paymentMethod,
          notes,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Gagal membuat pemesanan.');
        return;
      }

      setActiveBooking(data.booking);
      setActivePayment(data.payment);
      setStep('payment');
      onBookingCompleted();
    } catch {
      setErrorMsg('Terjadi gangguan jaringan saat membuat pemesanan.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmPayment = async () => {
    if (!activePayment) return;
    setErrorMsg(null);
    setSubmitting(true);
    try {
      const token = await getFreshToken();
      const res = await fetch(`/api/payments/${activePayment.id}/confirm`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Gagal mengonfirmasi pembayaran.');
        return;
      }
      setActivePayment(data.payment);
      setActiveBooking(data.booking);
      setStep('confirmed');
      onBookingCompleted();
    } catch {
      setErrorMsg('Gagal terhubung ke gateway pembayaran.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`Pemesanan ${vehicle.name}`}
    >
      <div className="bg-white border border-slate-200 rounded-2xl w-full max-w-5xl max-h-[92vh] overflow-y-auto shadow-2xl">
        {/* Top bar */}
        <div className="sticky top-0 z-10 bg-white/95 backdrop-blur-xs border-b border-slate-200 px-6 py-4 flex items-center justify-between gap-4 no-print">
          <div>
            <p className="text-xs font-medium text-slate-500">
              {vehicle.category} · {vehicle.plateNumber} · {vehicle.location}
            </p>
            <h2 className="font-display text-lg sm:text-xl font-bold text-slate-900">
              {step === 'configure' && `Pesan ${vehicle.name}`}
              {step === 'payment' && 'Selesaikan Pembayaran Online'}
              {step === 'confirmed' && 'Pemesanan & Pembayaran Terkonfirmasi'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Tutup jendela pemesanan"
            className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Step 1: Configure Booking */}
        {step === 'configure' && (
          <form
            onSubmit={handleCreateBooking}
            className="grid grid-cols-1 lg:grid-cols-12 gap-8 p-6"
          >
            {/* Left column: Vehicle overview */}
            <div className="lg:col-span-5 space-y-5">
              <div className="aspect-[4/3] rounded-xl overflow-hidden bg-slate-100 border border-slate-200">
                <VehicleImage src={vehicle.imageUrl} alt={vehicle.name} />
              </div>

              <div>
                <div className="flex items-baseline justify-between gap-2">
                  <h3 className="font-display text-xl font-bold text-slate-900">
                    {vehicle.name}
                  </h3>
                  <span className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {formatIDR(vehicle.dailyRate)}
                    <span className="font-sans text-xs font-normal text-slate-500">
                      /hari
                    </span>
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-600 leading-relaxed">
                  {vehicle.description}
                </p>
              </div>

              <div className="pt-4 border-t border-slate-200 grid grid-cols-2 gap-y-2.5 text-sm">
                <div className="text-slate-500">Transmisi</div>
                <div className="font-medium text-slate-900 text-right">
                  {vehicle.transmission}
                </div>
                <div className="text-slate-500">Bahan Bakar</div>
                <div className="font-medium text-slate-900 text-right">
                  {vehicle.fuelType}
                </div>
                <div className="text-slate-500">Kapasitas</div>
                <div className="font-medium text-slate-900 text-right">
                  {vehicle.seats} Penumpang
                </div>
                <div className="text-slate-500">Tahun Unit</div>
                <div className="font-mono font-medium text-slate-900 text-right tabular-nums">
                  {vehicle.year}
                </div>
              </div>

              {features.length > 0 && (
                <div className="pt-4 border-t border-slate-200">
                  <p className="text-xs font-semibold text-slate-900 mb-2.5">
                    Fasilitas Termasuk
                  </p>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600">
                    {features.map((feat) => (
                      <li key={feat} className="flex items-center gap-1.5">
                        <Check className="w-3.5 h-3.5 text-blue-700 shrink-0" />
                        <span>{feat}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>

            {/* Right column: Contiguous booking & payment form */}
            <div className="lg:col-span-7 space-y-6">
              {errorMsg && (
                <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-sm text-red-700">
                  <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                  <span>{errorMsg}</span>
                </div>
              )}

              {/* Rental schedule */}
              <div className="space-y-4">
                <h4 className="font-display text-sm font-semibold text-slate-900">
                  1. Jadwal & Lokasi Pengambilan
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Tanggal Mulai Sewa
                    </label>
                    <input
                      type="date"
                      value={startDate}
                      min={todayISO(0)}
                      onChange={(e) => setStartDate(e.target.value)}
                      required
                      className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Tanggal Pengembalian
                    </label>
                    <input
                      type="date"
                      value={endDate}
                      min={startDate}
                      onChange={(e) => setEndDate(e.target.value)}
                      required
                      className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700 font-mono"
                    />
                  </div>
                </div>

                {!availability.checking && !availability.available && (
                  <p className="text-xs font-medium text-red-600">
                    {availability.reason}
                  </p>
                )}
                {!availability.checking && availability.available && (
                  <p className="text-xs font-medium text-emerald-700">
                    Unit tersedia untuk durasi {totalDays} hari (
                    {formatDateID(startDate)} – {formatDateID(endDate)}).
                  </p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Lokasi Ambil Unit
                    </label>
                    <select
                      value={pickupLocation}
                      onChange={(e) => setPickupLocation(e.target.value)}
                      className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
                    >
                      {FLEET_LOCATIONS.map((loc) => (
                        <option key={loc} value={loc}>
                          {loc}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Lokasi Pengembalian
                    </label>
                    <select
                      value={dropoffLocation}
                      onChange={(e) => setDropoffLocation(e.target.value)}
                      className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg bg-white text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
                    >
                      {FLEET_LOCATIONS.map((loc) => (
                        <option key={loc} value={loc}>
                          {loc}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>

              {/* Service options */}
              <div className="pt-5 border-t border-slate-200 space-y-4">
                <h4 className="font-display text-sm font-semibold text-slate-900">
                  2. Layanan Tambahan & Asuransi
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setWithDriver(false)}
                    className={`p-3.5 text-left rounded-xl border transition-colors cursor-pointer ${
                      !withDriver
                        ? 'border-blue-700 bg-blue-50/50'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <p className="text-sm font-semibold text-slate-900">
                      Lepas Kunci
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Kemudi sendiri, verifikasi SIM A
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setWithDriver(true)}
                    className={`p-3.5 text-left rounded-xl border transition-colors cursor-pointer ${
                      withDriver
                        ? 'border-blue-700 bg-blue-50/50'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <p className="text-sm font-semibold text-slate-900">
                      Dengan Supir (+{formatIDR(vehicle.driverDailyFee)}/hari)
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Pengemudi profesional 12 jam/hari
                    </p>
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setInsuranceTier('standard')}
                    className={`p-3.5 text-left rounded-xl border transition-colors cursor-pointer ${
                      insuranceTier === 'standard'
                        ? 'border-blue-700 bg-blue-50/50'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <p className="text-sm font-semibold text-slate-900">
                      Proteksi Standar (Termasuk)
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      TLO & perlindungan pihak ketiga
                    </p>
                  </button>

                  <button
                    type="button"
                    onClick={() => setInsuranceTier('full_cover')}
                    className={`p-3.5 text-left rounded-xl border transition-colors cursor-pointer ${
                      insuranceTier === 'full_cover'
                        ? 'border-blue-700 bg-blue-50/50'
                        : 'border-slate-200 hover:border-slate-300'
                    }`}
                  >
                    <p className="text-sm font-semibold text-slate-900">
                      All-Risk Full Cover (+{formatIDR(95000)}/hari)
                    </p>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Bebas biaya klaim baret & benturan ringan
                    </p>
                  </button>
                </div>
              </div>

              {/* Contact Info */}
              <div className="pt-5 border-t border-slate-200 space-y-4">
                <h4 className="font-display text-sm font-semibold text-slate-900">
                  3. Data Penyewa
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Nama Lengkap (Sesuai KTP/SIM)
                    </label>
                    <input
                      type="text"
                      value={customerName}
                      onChange={(e) => setCustomerName(e.target.value)}
                      placeholder="Budi Santoso"
                      required
                      className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Nomor WhatsApp / Telepon
                    </label>
                    <input
                      type="tel"
                      value={customerPhone}
                      onChange={(e) => setCustomerPhone(e.target.value)}
                      placeholder="081234567890"
                      required
                      className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700 font-mono"
                    />
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Email E-Voucher
                    </label>
                    <input
                      type="email"
                      value={customerEmail}
                      onChange={(e) => setCustomerEmail(e.target.value)}
                      placeholder="nama@email.com"
                      required
                      className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1.5">
                      Catatan Penjemputan (Opsional)
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder="Contoh: Antar ke Terminal 3"
                      className="w-full h-10 px-3 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-700"
                    />
                  </div>
                </div>
              </div>

              {/* Payment method */}
              <div className="pt-5 border-t border-slate-200 space-y-3">
                <h4 className="font-display text-sm font-semibold text-slate-900">
                  4. Metode Pembayaran Online
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {PAYMENT_METHOD_OPTIONS.map((opt) => (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setPaymentMethod(opt.id)}
                      className={`p-3 text-left rounded-xl border transition-colors cursor-pointer ${
                        paymentMethod === opt.id
                          ? 'border-blue-700 bg-blue-50/50'
                          : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <p className="text-sm font-semibold text-slate-900">
                        {opt.label}
                      </p>
                      <p className="text-xs text-slate-500">{opt.sublabel}</p>
                    </button>
                  ))}
                </div>
              </div>

              {/* Cost Summary */}
              <div className="pt-5 border-t border-slate-200 bg-slate-50 p-4 rounded-xl space-y-2 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>
                    Sewa Kendaraan ({totalDays} hari ×{' '}
                    {formatIDR(vehicle.dailyRate)})
                  </span>
                  <span className="font-mono tabular-nums">
                    {formatIDR(baseAmount)}
                  </span>
                </div>
                {driverAmount > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>Layanan Supir ({totalDays} hari)</span>
                    <span className="font-mono tabular-nums">
                      {formatIDR(driverAmount)}
                    </span>
                  </div>
                )}
                {insuranceAmount > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>Proteksi All-Risk ({totalDays} hari)</span>
                    <span className="font-mono tabular-nums">
                      {formatIDR(insuranceAmount)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between text-slate-600">
                  <span>Biaya Layanan Gateway (3%)</span>
                  <span className="font-mono tabular-nums">
                    {formatIDR(serviceFee)}
                  </span>
                </div>
                <div className="pt-2 border-t border-slate-200 flex justify-between items-baseline font-semibold text-slate-900">
                  <span>Total Tagihan</span>
                  <span className="font-mono text-lg text-blue-700 tabular-nums">
                    {formatIDR(totalAmount)}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="px-4 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={submitting || !availability.available}
                  className="px-6 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  {!firebaseUser
                    ? 'Masuk Google & Lanjut Bayar'
                    : submitting
                    ? 'Memproses Tagihan...'
                    : 'Buat Pesanan & Bayar'}
                </button>
              </div>
            </div>
          </form>
        )}

        {/* Step 2: Payment Gateway Settlement */}
        {step === 'payment' && activeBooking && activePayment && (
          <div className="p-6 sm:p-8 max-w-2xl mx-auto space-y-6">
            {errorMsg && (
              <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 flex items-start gap-2.5 text-sm text-red-700">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{errorMsg}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4 pb-5 border-b border-slate-200">
              <div>
                <p className="text-xs text-slate-500">Kode Pemesanan</p>
                <p className="font-mono text-base font-bold text-slate-900">
                  {activeBooking.bookingCode}
                </p>
              </div>
              <div className="text-right">
                <p className="text-xs text-slate-500">Total Pembayaran</p>
                <p className="font-mono text-2xl font-bold text-blue-700 tabular-nums">
                  {formatIDR(activePayment.amount)}
                </p>
              </div>
            </div>

            <div className="bg-slate-50 border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex items-center justify-between text-xs text-slate-600">
                <span>
                  Metode:{' '}
                  <strong className="text-slate-900">
                    {PAYMENT_METHOD_MAP[activePayment.method] ||
                      activePayment.method}
                  </strong>
                </span>
                <span className="font-mono">
                  Ref: {activePayment.transactionRef}
                </span>
              </div>

              {activePayment.method === 'QRIS' && activePayment.qrisPayload && (
                <div className="flex flex-col items-center text-center space-y-3 py-2">
                  <QrMatrixSvg payload={activePayment.qrisPayload} size={196} />
                  <p className="text-xs text-slate-600 max-w-sm">
                    Pindai kode QRIS di atas melalui aplikasi GoPay, OVO, DANA,
                    BCA Mobile, Livin, atau mobile banking berlogo QRIS.
                  </p>
                  <button
                    type="button"
                    onClick={() =>
                      copyText(activePayment.qrisPayload!, 'qris')
                    }
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700 hover:underline cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    <span>
                      {copiedKey === 'qris'
                        ? 'Payload QRIS Disalin'
                        : 'Salin Payload QRIS'}
                    </span>
                  </button>
                </div>
              )}

              {activePayment.virtualAccountNumber && (
                <div className="space-y-3 py-2">
                  <p className="text-xs font-medium text-slate-500">
                    Nomor Virtual Account
                  </p>
                  <div className="flex items-center justify-between gap-3 bg-white border border-slate-200 rounded-lg px-4 py-3">
                    <span className="font-mono text-lg sm:text-xl font-bold text-slate-900 tracking-wide">
                      {activePayment.virtualAccountNumber}
                    </span>
                    <button
                      type="button"
                      onClick={() =>
                        copyText(activePayment.virtualAccountNumber!, 'va')
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-900 rounded-md cursor-pointer"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>{copiedKey === 'va' ? 'Disalin' : 'Salin'}</span>
                    </button>
                  </div>
                  <p className="text-xs text-slate-500">
                    Masukkan nomor Virtual Account di menu Transfer VA pada
                    aplikasi m-banking Anda. Nominal tagihan terisi otomatis.
                  </p>
                </div>
              )}

              {!activePayment.qrisPayload &&
                !activePayment.virtualAccountNumber && (
                  <div className="flex items-start gap-3 py-2">
                    <CreditCard className="w-5 h-5 text-blue-700 mt-0.5 shrink-0" />
                    <div className="text-sm text-slate-600">
                      <p className="font-semibold text-slate-900">
                        Otorisasi Pembayaran Instan
                      </p>
                      <p className="text-xs mt-1">
                        Klik tombol konfirmasi di bawah untuk menyelesaikan
                        otorisasi pembayaran melalui {activePayment.gateway}.
                      </p>
                    </div>
                  </div>
                )}

              <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-center gap-2 text-xs text-slate-500">
                  <ShieldCheck className="w-4 h-4 text-emerald-600" />
                  <span>Terkoneksi ke {activePayment.gateway}</span>
                </div>
                <button
                  type="button"
                  disabled={submitting}
                  onClick={handleConfirmPayment}
                  className="px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 rounded-lg transition-colors cursor-pointer"
                >
                  {submitting
                    ? 'Memverifikasi Settlement...'
                    : 'Konfirmasi & Verifikasi Pembayaran'}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Step 3: Confirmed E-Voucher Receipt */}
        {step === 'confirmed' && activeBooking && activePayment && (
          <div className="p-6 sm:p-8 max-w-2xl mx-auto space-y-6">
            <div className="flex items-start gap-4 p-5 rounded-xl bg-emerald-50 border border-emerald-200">
              <CheckCircle2 className="w-6 h-6 text-emerald-700 shrink-0 mt-0.5" />
              <div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  Pembayaran Lunas & Unit Terjadwal
                </h3>
                <p className="text-sm text-slate-700 mt-1">
                  E-Voucher untuk pesanan{' '}
                  <span className="font-mono font-semibold">
                    {activeBooking.bookingCode}
                  </span>{' '}
                  telah aktif dan tercatat di sistem armada VeloDrive.
                </p>
              </div>
            </div>

            <div className="border border-slate-200 rounded-xl divide-y divide-slate-200 text-sm">
              <div className="p-4 flex justify-between">
                <span className="text-slate-500">Unit Kendaraan</span>
                <span className="font-semibold text-slate-900">
                  {vehicle.name} ({vehicle.plateNumber})
                </span>
              </div>
              <div className="p-4 flex justify-between">
                <span className="text-slate-500">Jadwal Sewa</span>
                <span className="font-medium text-slate-900 tabular-nums">
                  {formatDateID(activeBooking.startDate)} –{' '}
                  {formatDateID(activeBooking.endDate)} ({activeBooking.totalDays}{' '}
                  hari)
                </span>
              </div>
              <div className="p-4 flex justify-between">
                <span className="text-slate-500">Ambil / Kembali</span>
                <span className="font-medium text-slate-900">
                  {activeBooking.pickupLocation} →{' '}
                  {activeBooking.dropoffLocation}
                </span>
              </div>
              <div className="p-4 flex justify-between">
                <span className="text-slate-500">Metode & Referensi</span>
                <span className="font-mono text-slate-900">
                  {PAYMENT_METHOD_MAP[activePayment.method]} ·{' '}
                  {activePayment.transactionRef}
                </span>
              </div>
              <div className="p-4 flex justify-between items-baseline bg-slate-50 rounded-b-xl">
                <span className="font-semibold text-slate-900">
                  Total Dibayarkan (Lunas)
                </span>
                <span className="font-mono text-lg font-bold text-emerald-700 tabular-nums">
                  {formatIDR(activePayment.amount)}
                </span>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 no-print">
              <button
                type="button"
                onClick={() => window.print()}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
              >
                <Printer className="w-4 h-4" />
                <span>Cetak E-Voucher</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="px-5 py-2.5 text-sm font-semibold text-white bg-slate-900 hover:bg-slate-800 rounded-lg cursor-pointer"
              >
                Selesai
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
