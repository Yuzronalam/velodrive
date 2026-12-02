import React, { useCallback, useEffect, useState } from 'react';
import { ReceiptText, XCircle } from 'lucide-react';
import { useAuth } from '../context/AuthContext.tsx';
import {
  BOOKING_STATUS_LABEL,
  formatDateID,
  formatIDR,
  PAYMENT_METHOD_MAP,
  PAYMENT_STATUS_LABEL,
} from '../lib/format.ts';
import type { Booking, Payment, Vehicle } from '../types.ts';
import { BookingModal } from './BookingModal.tsx';
import { VehicleImage } from './VehicleImage.tsx';

export const MyBookingsView: React.FC = () => {
  const { firebaseUser, getFreshToken, signInWithGoogle } = useAuth();
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activePayModal, setActivePayModal] = useState<{
    vehicle: Vehicle;
    booking: Booking;
    payment: Payment;
  } | null>(null);

  const loadBookings = useCallback(async () => {
    if (!firebaseUser) return;
    setLoading(true);
    setError(null);
    try {
      const token = await getFreshToken();
      const res = await fetch('/api/bookings/me', {
        headers: { Authorization: `Bearer ${token}` },
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Gagal memuat riwayat pesanan.');
        return;
      }
      setBookings(data.bookings || []);
    } catch {
      setError('Gagal terhubung ke server.');
    } finally {
      setLoading(false);
    }
  }, [firebaseUser, getFreshToken]);

  useEffect(() => {
    loadBookings();
  }, [loadBookings]);

  const handleCancel = async (bookingId: number) => {
    try {
      const token = await getFreshToken();
      const res = await fetch(`/api/bookings/${bookingId}/cancel`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        await loadBookings();
      }
    } catch {
      // handled silently via reload
    }
  };

  if (!firebaseUser) {
    return (
      <section className="max-w-3xl mx-auto px-4 py-16 text-center">
        <div className="bg-white border border-slate-200 rounded-2xl p-10 space-y-4">
          <ReceiptText className="w-10 h-10 text-slate-400 mx-auto" />
          <h2 className="font-display text-2xl font-bold text-slate-900">
            Masuk untuk Melihat Pesanan Anda
          </h2>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Pantau status pembayaran, unduh e-voucher sewa, atau selesaikan
            tagihan yang tertunda dari akun Google Anda.
          </p>
          <button
            type="button"
            onClick={signInWithGoogle}
            className="mt-2 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
          >
            Masuk dengan Google
          </button>
        </div>
      </section>
    );
  }

  return (
    <section className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
            Pesanan & Transaksi Saya
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Riwayat reservasi armada dan status verifikasi pembayaran online.
          </p>
        </div>
        <button
          type="button"
          onClick={loadBookings}
          className="px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
        >
          Muat Ulang
        </button>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-red-50 border border-red-200 text-sm text-red-700">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((i) => (
            <div
              key={i}
              className="h-36 bg-white border border-slate-200 rounded-2xl animate-pulse"
            />
          ))}
        </div>
      ) : bookings.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
          <p className="font-display text-lg font-semibold text-slate-900">
            Belum Ada Pemesanan
          </p>
          <p className="text-sm text-slate-500 mt-1">
            Pilih mobil dari katalog armada untuk memulai pemesanan online
            pertama Anda.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {bookings.map((b) => {
            const pay = b.payment;
            const veh = b.vehicle;
            const statusColor =
              b.status === 'confirmed' || b.status === 'active' || b.status === 'completed'
                ? 'text-emerald-700'
                : b.status === 'pending_payment'
                ? 'text-amber-700'
                : 'text-red-600';

            return (
              <div
                key={b.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-6"
              >
                <div className="flex items-start gap-4">
                  <div className="w-28 h-20 rounded-xl overflow-hidden bg-slate-100 border border-slate-200 shrink-0">
                    <VehicleImage
                      src={veh?.imageUrl || ''}
                      alt={veh?.name || 'Armada'}
                    />
                  </div>
                  <div className="space-y-1">
                    <p className="text-xs text-slate-500 font-mono">
                      {b.bookingCode} ·{' '}
                      {pay
                        ? `${PAYMENT_METHOD_MAP[pay.method] || pay.method} (${
                            PAYMENT_STATUS_LABEL[pay.status] || pay.status
                          })`
                        : 'Tanpa Tagihan'}
                    </p>
                    <h3 className="font-display text-lg font-bold text-slate-900">
                      {veh?.name || `Unit #${b.vehicleId}`}
                    </h3>
                    <p className="text-sm text-slate-600">
                      {formatDateID(b.startDate)} – {formatDateID(b.endDate)} ·{' '}
                      {b.totalDays} hari · {b.pickupLocation}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between lg:justify-end gap-6 pt-4 lg:pt-0 border-t lg:border-t-0 border-slate-100">
                  <div className="text-left lg:text-right">
                    <p className={`text-xs font-semibold ${statusColor}`}>
                      {BOOKING_STATUS_LABEL[b.status] || b.status}
                    </p>
                    <p className="font-mono text-lg font-bold text-slate-900 tabular-nums mt-0.5">
                      {formatIDR(b.totalAmount)}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5">
                    {b.status === 'pending_payment' && pay && veh && (
                      <button
                        type="button"
                        onClick={() =>
                          setActivePayModal({
                            vehicle: veh,
                            booking: b,
                            payment: pay,
                          })
                        }
                        className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer whitespace-nowrap"
                      >
                        Bayar Sekarang
                      </button>
                    )}

                    {['pending_payment', 'confirmed'].includes(b.status) && (
                      <button
                        type="button"
                        onClick={() => handleCancel(b.id)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-medium text-red-600 hover:bg-red-50 border border-red-200 rounded-lg cursor-pointer whitespace-nowrap"
                      >
                        <XCircle className="w-4 h-4" />
                        <span>Batalkan</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {activePayModal && (
        <BookingModal
          vehicle={activePayModal.vehicle}
          initialPaymentBooking={{
            booking: activePayModal.booking,
            payment: activePayModal.payment,
          }}
          onClose={() => setActivePayModal(null)}
          onBookingCompleted={loadBookings}
        />
      )}
    </section>
  );
};
