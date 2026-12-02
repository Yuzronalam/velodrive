import crypto from 'crypto';
import dotenv from 'dotenv';
import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  AppError,
  cancelBooking,
  checkVehicleAvailability,
  confirmPayment,
  createBookingWithPayment,
  createMaintenanceLog,
  createVehicle,
  deleteVehicle,
  getFleetAnalytics,
  getVehicleById,
  listAllBookings,
  listMaintenanceLogs,
  listUserBookings,
  listVehicles,
  updateBookingStatus,
  updateMaintenanceLogStatus,
  updateVehicle,
} from './src/db/queries.ts';
import {
  requireAdmin,
  requireAuth,
  type AuthRequest,
} from './src/middleware/auth.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT || 3000);

function parsePositiveInt(raw: string | undefined): number | null {
  if (!raw) return null;
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

function handleRouteError(res: express.Response, error: unknown, fallback: string) {
  if (error instanceof AppError) {
    return res.status(error.statusCode).json({ error: error.message });
  }
  const message =
    error instanceof Error && error.message ? error.message : fallback;
  return res.status(500).json({ error: message });
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok', service: 'velodrive-api' });
  });

  app.get('/api/me', requireAuth, (req: AuthRequest, res) => {
    res.json({ user: req.dbUser });
  });

  app.get('/api/vehicles', async (req, res) => {
    try {
      const category =
        typeof req.query.category === 'string' ? req.query.category : undefined;
      const location =
        typeof req.query.location === 'string' ? req.query.location : undefined;
      const search =
        typeof req.query.search === 'string' ? req.query.search : undefined;
      const status =
        typeof req.query.status === 'string' ? req.query.status : undefined;

      const items = await listVehicles({ category, location, search, status });
      res.json({ vehicles: items });
    } catch (error) {
      handleRouteError(res, error, 'Gagal memuat daftar kendaraan.');
    }
  });

  app.get('/api/vehicles/:id', async (req, res) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'ID kendaraan tidak valid.' });
    }
    try {
      const vehicle = await getVehicleById(id);
      if (!vehicle) {
        return res.status(404).json({ error: 'Kendaraan tidak ditemukan.' });
      }
      res.json({ vehicle });
    } catch (error) {
      handleRouteError(res, error, 'Gagal memuat detail kendaraan.');
    }
  });

  app.get('/api/vehicles/:id/availability', async (req, res) => {
    const id = parsePositiveInt(req.params.id);
    const startDate =
      typeof req.query.startDate === 'string' ? req.query.startDate : '';
    const endDate =
      typeof req.query.endDate === 'string' ? req.query.endDate : '';

    if (!id || !startDate || !endDate) {
      return res.status(400).json({
        error: 'Parameter id, startDate, dan endDate wajib diisi.',
      });
    }

    try {
      const result = await checkVehicleAvailability(id, startDate, endDate);
      res.json(result);
    } catch (error) {
      handleRouteError(res, error, 'Gagal memeriksa ketersediaan.');
    }
  });

  app.post('/api/bookings', requireAuth, async (req: AuthRequest, res) => {
    try {
      const body = req.body || {};
      const vehicleId = parsePositiveInt(String(body.vehicleId ?? ''));
      const customerName = String(body.customerName ?? '').trim();
      const customerPhone = String(body.customerPhone ?? '').trim();
      const customerEmail = String(
        body.customerEmail ?? req.dbUser?.email ?? ''
      ).trim();
      const pickupLocation = String(body.pickupLocation ?? '').trim();
      const dropoffLocation = String(body.dropoffLocation ?? '').trim();
      const startDate = String(body.startDate ?? '').trim();
      const endDate = String(body.endDate ?? '').trim();
      const withDriver = Boolean(body.withDriver);
      const insuranceTier = String(body.insuranceTier ?? 'standard');
      const paymentMethod = String(body.paymentMethod ?? 'QRIS');
      const notes = typeof body.notes === 'string' ? body.notes : undefined;

      if (
        !vehicleId ||
        !customerName ||
        !customerPhone ||
        !customerEmail ||
        !pickupLocation ||
        !dropoffLocation ||
        !startDate ||
        !endDate
      ) {
        return res.status(400).json({
          error: 'Semua data pemesanan wajib dilengkapi.',
        });
      }

      if (customerPhone.length < 8 || customerPhone.length > 20) {
        return res.status(400).json({
          error: 'Nomor telepon tidak valid.',
        });
      }

      const result = await createBookingWithPayment({
        userId: req.dbUser!.id,
        vehicleId,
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
      });

      res.status(201).json(result);
    } catch (error) {
      handleRouteError(res, error, 'Gagal membuat pemesanan.');
    }
  });

  app.get('/api/bookings/me', requireAuth, async (req: AuthRequest, res) => {
    try {
      const items = await listUserBookings(req.dbUser!.id);
      res.json({ bookings: items });
    } catch (error) {
      handleRouteError(res, error, 'Gagal memuat riwayat pesanan.');
    }
  });

  app.post('/api/bookings/:id/cancel', requireAuth, async (req: AuthRequest, res) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'ID pemesanan tidak valid.' });
    }
    try {
      const booking = await cancelBooking(
        id,
        req.dbUser!.id,
        req.dbUser!.role === 'admin'
      );
      res.json({ booking });
    } catch (error) {
      handleRouteError(res, error, 'Gagal membatalkan pesanan.');
    }
  });

  app.post('/api/payments/:id/confirm', requireAuth, async (req: AuthRequest, res) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ error: 'ID pembayaran tidak valid.' });
    }
    try {
      const result = await confirmPayment(
        id,
        req.dbUser!.id,
        req.dbUser!.role === 'admin'
      );
      res.json(result);
    } catch (error) {
      handleRouteError(res, error, 'Gagal memverifikasi pembayaran.');
    }
  });

  // Optional live Midtrans webhook handler when MIDTRANS_SERVER_KEY is configured
  app.post('/api/payments/midtrans-webhook', async (req, res) => {
    const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim();
    if (!serverKey) {
      return res.status(503).json({ error: 'Gateway webhook belum dikonfigurasi.' });
    }

    const { order_id, status_code, gross_amount, signature_key, transaction_status } =
      req.body || {};

    if (!order_id || !status_code || !gross_amount || !signature_key) {
      return res.status(400).json({ error: 'Payload webhook tidak lengkap.' });
    }

    const expectedSig = crypto
      .createHash('sha512')
      .update(`${order_id}${status_code}${gross_amount}${serverKey}`)
      .digest('hex');

    const sigBuf = Buffer.from(String(signature_key));
    const expectedBuf = Buffer.from(expectedSig);
    if (
      sigBuf.length !== expectedBuf.length ||
      !crypto.timingSafeEqual(sigBuf, expectedBuf)
    ) {
      return res.status(403).json({ error: 'Signature webhook tidak valid.' });
    }

    res.json({ received: true, status: transaction_status });
  });

  // Admin Fleet Management APIs
  app.get(
    '/api/fleet/analytics',
    requireAuth,
    requireAdmin,
    async (_req, res) => {
      try {
        const analytics = await getFleetAnalytics();
        res.json({ analytics });
      } catch (error) {
        handleRouteError(res, error, 'Gagal memuat analitik armada.');
      }
    }
  );

  app.post(
    '/api/fleet/vehicles',
    requireAuth,
    requireAdmin,
    async (req, res) => {
      try {
        const b = req.body || {};
        if (
          !b.name ||
          !b.brand ||
          !b.category ||
          !b.plateNumber ||
          !b.dailyRate ||
          !b.location
        ) {
          return res.status(400).json({
            error: 'Nama, merek, kategori, pelat nomor, tarif harian, dan lokasi wajib diisi.',
          });
        }

        const features = Array.isArray(b.features)
          ? b.features.map(String)
          : String(b.features || '')
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean);

        const vehicle = await createVehicle({
          name: String(b.name),
          brand: String(b.brand),
          category: String(b.category),
          plateNumber: String(b.plateNumber),
          year: Number(b.year) || 2025,
          transmission: String(b.transmission || 'Otomatis'),
          fuelType: String(b.fuelType || 'Bensin'),
          seats: Number(b.seats) || 5,
          dailyRate: Number(b.dailyRate),
          driverDailyFee: Number(b.driverDailyFee) || 200000,
          location: String(b.location),
          mileageKm: Number(b.mileageKm) || 0,
          status: String(b.status || 'available'),
          imageUrl: String(
            b.imageUrl || '/src/assets/images/car_family_mpv_1796113927083.jpg'
          ),
          description: String(
            b.description || 'Unit armada VeloDrive terawat dan siap jalan.'
          ),
          features: features.length > 0 ? features : ['Asuransi Dasar', 'AC Dingin'],
          isFeatured: Boolean(b.isFeatured),
        });

        res.status(201).json({ vehicle });
      } catch (error) {
        handleRouteError(res, error, 'Gagal menambahkan unit armada.');
      }
    }
  );

  app.patch(
    '/api/fleet/vehicles/:id',
    requireAuth,
    requireAdmin,
    async (req, res) => {
      const id = parsePositiveInt(req.params.id);
      if (!id) {
        return res.status(400).json({ error: 'ID unit tidak valid.' });
      }
      try {
        const b = req.body || {};
        const vehicle = await updateVehicle(id, {
          ...(b.name !== undefined ? { name: String(b.name) } : {}),
          ...(b.brand !== undefined ? { brand: String(b.brand) } : {}),
          ...(b.category !== undefined ? { category: String(b.category) } : {}),
          ...(b.plateNumber !== undefined
            ? { plateNumber: String(b.plateNumber) }
            : {}),
          ...(b.year !== undefined ? { year: Number(b.year) } : {}),
          ...(b.transmission !== undefined
            ? { transmission: String(b.transmission) }
            : {}),
          ...(b.fuelType !== undefined ? { fuelType: String(b.fuelType) } : {}),
          ...(b.seats !== undefined ? { seats: Number(b.seats) } : {}),
          ...(b.dailyRate !== undefined ? { dailyRate: Number(b.dailyRate) } : {}),
          ...(b.driverDailyFee !== undefined
            ? { driverDailyFee: Number(b.driverDailyFee) }
            : {}),
          ...(b.location !== undefined ? { location: String(b.location) } : {}),
          ...(b.mileageKm !== undefined ? { mileageKm: Number(b.mileageKm) } : {}),
          ...(b.status !== undefined ? { status: String(b.status) } : {}),
          ...(b.imageUrl !== undefined ? { imageUrl: String(b.imageUrl) } : {}),
          ...(b.description !== undefined
            ? { description: String(b.description) }
            : {}),
          ...(b.isFeatured !== undefined
            ? { isFeatured: Boolean(b.isFeatured) }
            : {}),
          ...(Array.isArray(b.features)
            ? { features: b.features.map(String) }
            : {}),
        });
        res.json({ vehicle });
      } catch (error) {
        handleRouteError(res, error, 'Gagal memperbarui data unit.');
      }
    }
  );

  app.delete(
    '/api/fleet/vehicles/:id',
    requireAuth,
    requireAdmin,
    async (req, res) => {
      const id = parsePositiveInt(req.params.id);
      if (!id) {
        return res.status(400).json({ error: 'ID unit tidak valid.' });
      }
      try {
        await deleteVehicle(id);
        res.json({ deleted: true });
      } catch (error) {
        handleRouteError(res, error, 'Gagal menghapus unit armada.');
      }
    }
  );

  app.get(
    '/api/fleet/bookings',
    requireAuth,
    requireAdmin,
    async (_req, res) => {
      try {
        const items = await listAllBookings();
        res.json({ bookings: items });
      } catch (error) {
        handleRouteError(res, error, 'Gagal memuat daftar pemesanan.');
      }
    }
  );

  app.patch(
    '/api/fleet/bookings/:id/status',
    requireAuth,
    requireAdmin,
    async (req, res) => {
      const id = parsePositiveInt(req.params.id);
      const status = String(req.body?.status ?? '');
      if (!id || !status) {
        return res.status(400).json({ error: 'ID dan status wajib diisi.' });
      }
      try {
        const booking = await updateBookingStatus(id, status);
        res.json({ booking });
      } catch (error) {
        handleRouteError(res, error, 'Gagal mengubah status pemesanan.');
      }
    }
  );

  app.get(
    '/api/fleet/maintenance',
    requireAuth,
    requireAdmin,
    async (_req, res) => {
      try {
        const logs = await listMaintenanceLogs();
        res.json({ logs });
      } catch (error) {
        handleRouteError(res, error, 'Gagal memuat jadwal perawatan.');
      }
    }
  );

  app.post(
    '/api/fleet/maintenance',
    requireAuth,
    requireAdmin,
    async (req, res) => {
      try {
        const b = req.body || {};
        const vehicleId = parsePositiveInt(String(b.vehicleId ?? ''));
        const title = String(b.title ?? '').trim();
        const serviceDate = String(b.serviceDate ?? '').trim();
        if (!vehicleId || !title || !serviceDate) {
          return res.status(400).json({
            error: 'Unit armada, judul servis, dan tanggal servis wajib diisi.',
          });
        }
        const log = await createMaintenanceLog({
          vehicleId,
          title,
          serviceDate,
          cost: Number(b.cost) || 0,
          status: String(b.status || 'scheduled'),
          notes: typeof b.notes === 'string' ? b.notes : undefined,
        });
        res.status(201).json({ log });
      } catch (error) {
        handleRouteError(res, error, 'Gagal menambahkan catatan perawatan.');
      }
    }
  );

  app.patch(
    '/api/fleet/maintenance/:id',
    requireAuth,
    requireAdmin,
    async (req, res) => {
      const id = parsePositiveInt(req.params.id);
      const status = String(req.body?.status ?? '');
      if (!id || !status) {
        return res.status(400).json({ error: 'ID dan status wajib diisi.' });
      }
      try {
        const log = await updateMaintenanceLogStatus(id, status);
        res.json({ log });
      } catch (error) {
        handleRouteError(res, error, 'Gagal memperbarui status perawatan.');
      }
    }
  );

  if (process.env.VERCEL || process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  // Jalankan server lokal hanya jika tidak berjalan di Vercel
  if (!process.env.VERCEL) {
    app.listen(PORT, '0.0.0.0', () => {
      console.log(`VeloDrive server listening on http://0.0.0.0:${PORT}`);
    });
  }

  return app;
}

const appPromise = startServer();

export default async function handler(req: any, res: any) {
  const app = await appPromise;
  return app(req, res);
}