// server.ts
import crypto2 from "crypto";
import dotenv from "dotenv";
import express from "express";
import path3 from "path";
import { fileURLToPath } from "url";

// src/db/queries.ts
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { initializeApp, getApps } from "firebase/app";
import {
  getFirestore,
  collection,
  doc,
  getDocs,
  setDoc,
  updateDoc,
  deleteDoc,
  query,
  where
} from "firebase/firestore";
var configPath = path.resolve(process.cwd(), "firebase-applet-config.json");
var firebaseConfig = JSON.parse(fs.readFileSync(configPath, "utf-8"));
var firebaseApp = getApps().length === 0 ? initializeApp(firebaseConfig) : getApps()[0];
var firestore = getFirestore(firebaseApp);
var DEFAULT_ADMIN_EMAIL = "agustoyuzron002@gmail.com";
function getAdminEmailSet() {
  const raw = process.env.ADMIN_EMAILS || "";
  const list = raw.split(",").map((e) => e.trim().toLowerCase()).filter(Boolean);
  list.push(DEFAULT_ADMIN_EMAIL);
  return new Set(list);
}
var AppError = class extends Error {
  constructor(message, statusCode = 400) {
    super(message);
    this.statusCode = statusCode;
  }
};
function generateNumericId() {
  return Date.now() + crypto.randomInt(1, 9999);
}
async function getOrCreateUser(uid, email, name) {
  try {
    const normalizedEmail = email.trim().toLowerCase();
    const isAdminEmail = getAdminEmailSet().has(normalizedEmail);
    const usersCol = collection(firestore, "users");
    const q = query(usersCol, where("uid", "==", uid));
    const snap = await getDocs(q);
    if (!snap.empty) {
      const existingDoc = snap.docs[0];
      const existingData = existingDoc.data();
      const targetRole = isAdminEmail ? "admin" : existingData.role;
      const updated = {
        ...existingData,
        id: existingData.id,
        uid,
        email: normalizedEmail || existingData.email,
        name: name || existingData.name,
        role: targetRole
      };
      await updateDoc(doc(firestore, "users", existingDoc.id), updated);
      return updated;
    }
    const newId = generateNumericId();
    const newUser = {
      id: newId,
      uid,
      email: normalizedEmail,
      name: name || "Pengguna VeloDrive",
      role: isAdminEmail ? "admin" : "customer",
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    await setDoc(doc(firestore, "users", String(newId)), newUser);
    return newUser;
  } catch (error) {
    console.error("Firestore error in getOrCreateUser:", error);
    throw new Error("Gagal menyinkronkan akun pengguna.", { cause: error });
  }
}
var SEED_VEHICLES = [
  {
    name: "Honda Brio RS CVT",
    brand: "Honda",
    category: "City Car",
    plateNumber: "B 1420 VLD",
    year: 2025,
    transmission: "Otomatis",
    fuelType: "Bensin",
    seats: 5,
    dailyRate: 39e4,
    driverDailyFee: 175e3,
    location: "Jakarta Selatan",
    mileageKm: 12450,
    status: "available",
    imageUrl: "/src/assets/images/car_city_hatchback_1796113926621.jpg",
    description: "Hatchback lincah dan irit bahan bakar untuk mobilitas harian di perkotaan dengan kabin ergonomis serta koneksi Apple CarPlay.",
    features: JSON.stringify([
      "Apple CarPlay & Android Auto",
      "Kamera Parkir Belakang",
      "Keyless Entry",
      "Asuransi Dasar"
    ]),
    isFeatured: true
  },
  {
    name: "Toyota Innova Zenix Q Hybrid",
    brand: "Toyota",
    category: "MPV",
    plateNumber: "B 2810 KJD",
    year: 2025,
    transmission: "Otomatis",
    fuelType: "Hybrid",
    seats: 7,
    dailyRate: 89e4,
    driverDailyFee: 225e3,
    location: "Jakarta Selatan",
    mileageKm: 18200,
    status: "available",
    imageUrl: "/src/assets/images/car_family_mpv_1796113927083.jpg",
    description: "MPV keluarga generasi terbaru dengan Captain Seat elektrik, efisiensi mesin hybrid, dan suspensi halus untuk perjalanan antarkota.",
    features: JSON.stringify([
      "Captain Seat Elektrik",
      "Panoramic Sunroof",
      "Toyota Safety Sense",
      "Dual-Zone AC"
    ]),
    isFeatured: true
  },
  {
    name: "Mercedes-Benz S450 AMG Line",
    brand: "Mercedes-Benz",
    category: "Sedan",
    plateNumber: "B 8801 VLX",
    year: 2025,
    transmission: "Otomatis",
    fuelType: "Bensin",
    seats: 5,
    dailyRate: 295e4,
    driverDailyFee: 35e4,
    location: "Jakarta Pusat",
    mileageKm: 6400,
    status: "available",
    imageUrl: "/src/assets/images/car_executive_sedan_1796113925932.jpg",
    description: "Sedan eksekutif flagship untuk tamu VIP, acara korporat, dan perjalanan bisnis kelas utama dengan kabin kedap suara.",
    features: JSON.stringify([
      "Kursi Pijat Kulit Nappa",
      "Burmester 3D Audio",
      "Chauffeur Ready",
      "Asuransi All-Risk"
    ]),
    isFeatured: true
  },
  {
    name: "Lexus GX 550 Overtrail",
    brand: "Lexus",
    category: "SUV",
    plateNumber: "D 1790 VLD",
    year: 2025,
    transmission: "Otomatis",
    fuelType: "Bensin",
    seats: 7,
    dailyRate: 185e4,
    driverDailyFee: 275e3,
    location: "Bandung",
    mileageKm: 14300,
    status: "available",
    imageUrl: "/src/assets/images/car_adventure_suv_1796113927212.jpg",
    description: "SUV tangguh 4WD dengan ground clearance tinggi untuk medan pegunungan, wisata alam, dan perjalanan keluarga jarak jauh.",
    features: JSON.stringify([
      "4WD All-Terrain",
      "360\xB0 Surround Camera",
      "Roof Rack Ekspedisi",
      "Adaptive Cruise Control"
    ]),
    isFeatured: true
  },
  {
    name: "Hyundai Ioniq 5 Signature Long Range",
    brand: "Hyundai",
    category: "Electric",
    plateNumber: "B 5512 EVD",
    year: 2026,
    transmission: "Otomatis",
    fuelType: "Listrik",
    seats: 5,
    dailyRate: 115e4,
    driverDailyFee: 225e3,
    location: "Jakarta Selatan",
    mileageKm: 8100,
    status: "available",
    imageUrl: "/src/assets/images/car_electric_ev_1796113927348.jpg",
    description: "SUV listrik murni dengan jarak tempuh hingga 481 km, pengisian cepat DC, dan bebas aturan ganjil-genap DKI Jakarta.",
    features: JSON.stringify([
      "Bebas Ganjil-Genap",
      "Jarak Tempuh 481 km",
      "Fast Charging V2L",
      "Smart Regenerative Braking"
    ]),
    isFeatured: true
  },
  {
    name: "Range Rover Velar Dynamic SE",
    brand: "Land Rover",
    category: "SUV",
    plateNumber: "DK 1190 VLD",
    year: 2025,
    transmission: "Otomatis",
    fuelType: "Hybrid",
    seats: 5,
    dailyRate: 245e4,
    driverDailyFee: 3e5,
    location: "Bali (Denpasar)",
    mileageKm: 9850,
    status: "available",
    imageUrl: "/src/assets/images/hero_luxury_suv_1796113927170.jpg",
    description: "SUV mewah bergaya minimalis untuk eksplorasi pesisir Bali maupun agenda eksekutif dengan kenyamanan berkendara superior.",
    features: JSON.stringify([
      "Air Suspension",
      "Meridian Sound System",
      "Apple CarPlay Nirkabel",
      "Pengiriman Bandara Ngurah Rai"
    ]),
    isFeatured: true
  }
];
async function listVehicles(filters) {
  try {
    const vehiclesCol = collection(firestore, "vehicles");
    let snap = await getDocs(vehiclesCol);
    if (snap.empty) {
      let idx = 1;
      for (const item of SEED_VEHICLES) {
        const id = idx++;
        await setDoc(doc(firestore, "vehicles", String(id)), {
          id,
          ...item,
          createdAt: (/* @__PURE__ */ new Date()).toISOString(),
          updatedAt: (/* @__PURE__ */ new Date()).toISOString()
        });
      }
      snap = await getDocs(vehiclesCol);
    }
    const rows = snap.docs.map((d) => d.data()).sort((a, b) => {
      if (a.isFeatured !== b.isFeatured) return a.isFeatured ? -1 : 1;
      return a.dailyRate - b.dailyRate;
    });
    return rows.filter((v) => {
      if (filters?.category && filters.category !== "Semua") {
        if (v.category !== filters.category) return false;
      }
      if (filters?.location && filters.location !== "Semua Lokasi") {
        if (v.location !== filters.location) return false;
      }
      if (filters?.status && filters.status !== "all") {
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
    console.error("Firestore error in listVehicles:", error);
    throw new Error("Gagal memuat data armada kendaraan.", { cause: error });
  }
}
async function getVehicleById(vehicleId) {
  try {
    const q = query(
      collection(firestore, "vehicles"),
      where("id", "==", Number(vehicleId))
    );
    const snap = await getDocs(q);
    return snap.empty ? null : snap.docs[0].data();
  } catch (error) {
    console.error("Firestore error in getVehicleById:", error);
    throw new Error("Gagal memuat detail kendaraan.", { cause: error });
  }
}
async function checkVehicleAvailability(vehicleId, startDate, endDate) {
  try {
    const vehicle = await getVehicleById(vehicleId);
    if (!vehicle) {
      throw new AppError("Kendaraan tidak ditemukan.", 404);
    }
    if (vehicle.status === "maintenance") {
      return {
        available: false,
        reason: "Unit sedang dalam jadwal perawatan bengkel."
      };
    }
    const q = query(
      collection(firestore, "bookings"),
      where("vehicleId", "==", Number(vehicleId))
    );
    const snap = await getDocs(q);
    const activeStatuses = ["pending_payment", "confirmed", "active"];
    const conflicts = snap.docs.map((d) => d.data()).filter(
      (b) => activeStatuses.includes(b.status) && b.startDate <= endDate && b.endDate >= startDate
    );
    if (conflicts.length > 0) {
      return {
        available: false,
        reason: `Tanggal bentrok dengan pemesanan lain (${conflicts[0].startDate} s/d ${conflicts[0].endDate}).`
      };
    }
    return { available: true, reason: null };
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error("Firestore error in checkVehicleAvailability:", error);
    throw new Error("Gagal memeriksa ketersediaan tanggal.", { cause: error });
  }
}
function calculateDaysInclusive(startDate, endDate) {
  const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
  if (!dateRegex.test(startDate) || !dateRegex.test(endDate)) {
    throw new AppError("Format tanggal harus YYYY-MM-DD.", 400);
  }
  const start = /* @__PURE__ */ new Date(`${startDate}T00:00:00Z`);
  const end = /* @__PURE__ */ new Date(`${endDate}T00:00:00Z`);
  if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) {
    throw new AppError("Tanggal sewa tidak valid.", 400);
  }
  const diffDays = Math.round((end.getTime() - start.getTime()) / 864e5) + 1;
  if (diffDays < 1) {
    throw new AppError("Tanggal selesai harus sama atau setelah tanggal mulai.", 400);
  }
  if (diffDays > 90) {
    throw new AppError("Durasi sewa online maksimal 90 hari per transaksi.", 400);
  }
  return diffDays;
}
var VALID_PAYMENT_METHODS = [
  "QRIS",
  "VA_BCA",
  "VA_MANDIRI",
  "VA_BNI",
  "EWALLET_GOPAY",
  "CARD"
];
function generateVirtualAccount(method) {
  const randomSuffix = crypto.randomInt(1e9, 9999999999).toString();
  if (method === "VA_BCA") return `39010${randomSuffix}`;
  if (method === "VA_MANDIRI") return `89022${randomSuffix}`;
  if (method === "VA_BNI") return `88108${randomSuffix}`;
  return null;
}
function generateQrisPayload(ref, amount) {
  return `00020101021226610016ID.CO.VELODRIVE01189360052300001042180215${ref}520455115303360540${amount}5802ID5912VELODRIVE ID6007JAKARTA6304`;
}
async function createBookingWithPayment(input) {
  try {
    const totalDays = calculateDaysInclusive(input.startDate, input.endDate);
    if (!VALID_PAYMENT_METHODS.includes(input.paymentMethod)) {
      throw new AppError("Metode pembayaran tidak didukung.", 400);
    }
    const insuranceTier = input.insuranceTier === "full_cover" ? "full_cover" : "standard";
    const vehicle = await getVehicleById(input.vehicleId);
    if (!vehicle) {
      throw new AppError("Kendaraan tidak ditemukan.", 404);
    }
    if (vehicle.status === "maintenance") {
      throw new AppError(
        "Kendaraan sedang dalam perawatan sehingga belum dapat dipesan.",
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
        "Jadwal kendaraan pada tanggal tersebut sudah terpesan. Silakan pilih tanggal lain.",
        409
      );
    }
    const baseAmount = vehicle.dailyRate * totalDays;
    const driverAmount = input.withDriver ? vehicle.driverDailyFee * totalDays : 0;
    const insuranceAmount = insuranceTier === "full_cover" ? 95e3 * totalDays : 0;
    const subtotal = baseAmount + driverAmount + insuranceAmount;
    const serviceFee = Math.round(subtotal * 0.03);
    const totalAmount = subtotal + serviceFee;
    const dateStamp = input.startDate.replace(/-/g, "");
    const bookingCode = `VLD-${dateStamp}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;
    const bookingId = generateNumericId();
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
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
      status: "pending_payment",
      notes: input.notes?.trim() || null,
      createdAt: nowIso,
      updatedAt: nowIso
    };
    await setDoc(doc(firestore, "bookings", String(bookingId)), createdBooking);
    const transactionRef = `PAY-${crypto.randomBytes(4).toString("hex").toUpperCase()}`;
    const hasMidtransKey = Boolean(process.env.MIDTRANS_SERVER_KEY?.trim());
    const gateway = hasMidtransKey ? "Midtrans Snap" : "VeloPay Gateway";
    const virtualAccountNumber = generateVirtualAccount(input.paymentMethod);
    const qrisPayload = input.paymentMethod === "QRIS" ? generateQrisPayload(transactionRef, totalAmount) : null;
    const paymentId = generateNumericId();
    const expiresAt = new Date(Date.now() + 2 * 60 * 60 * 1e3).toISOString();
    const createdPayment = {
      id: paymentId,
      bookingId,
      transactionRef,
      gateway,
      method: input.paymentMethod,
      virtualAccountNumber,
      qrisPayload,
      amount: totalAmount,
      status: "pending",
      expiresAt,
      paidAt: null,
      createdAt: nowIso
    };
    await setDoc(doc(firestore, "payments", String(paymentId)), createdPayment);
    return {
      booking: createdBooking,
      payment: createdPayment,
      vehicle
    };
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error("Firestore error in createBookingWithPayment:", error);
    throw new Error("Gagal membuat pesanan dan tagihan pembayaran.", {
      cause: error
    });
  }
}
async function confirmPayment(paymentId, userId, isAdmin) {
  try {
    const pSnap = await getDocs(
      query(collection(firestore, "payments"), where("id", "==", Number(paymentId)))
    );
    if (pSnap.empty) {
      throw new AppError("Data pembayaran tidak ditemukan.", 404);
    }
    const payment = pSnap.docs[0].data();
    const bSnap = await getDocs(
      query(collection(firestore, "bookings"), where("id", "==", Number(payment.bookingId)))
    );
    if (bSnap.empty) {
      throw new AppError("Pemesanan terkait tidak ditemukan.", 404);
    }
    const booking = bSnap.docs[0].data();
    if (!isAdmin && booking.userId !== Number(userId)) {
      throw new AppError("Anda tidak memiliki akses ke pembayaran ini.", 403);
    }
    if (payment.status === "paid") {
      return { payment, booking };
    }
    if (payment.status !== "pending") {
      throw new AppError("Status pembayaran tidak lagi aktif.", 400);
    }
    if (new Date(payment.expiresAt).getTime() < Date.now()) {
      await updateDoc(doc(firestore, "payments", pSnap.docs[0].id), {
        status: "expired"
      });
      throw new AppError("Batas waktu pembayaran telah berakhir.", 400);
    }
    const updatedPayment = {
      ...payment,
      status: "paid",
      paidAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    await updateDoc(doc(firestore, "payments", pSnap.docs[0].id), updatedPayment);
    const updatedBooking = {
      ...booking,
      status: "confirmed",
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    await updateDoc(doc(firestore, "bookings", bSnap.docs[0].id), updatedBooking);
    return { payment: updatedPayment, booking: updatedBooking };
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error("Firestore error in confirmPayment:", error);
    throw new Error("Gagal memverifikasi pembayaran.", { cause: error });
  }
}
async function cancelBooking(bookingId, userId, isAdmin) {
  try {
    const bSnap = await getDocs(
      query(collection(firestore, "bookings"), where("id", "==", Number(bookingId)))
    );
    if (bSnap.empty) {
      throw new AppError("Pemesanan tidak ditemukan.", 404);
    }
    const booking = bSnap.docs[0].data();
    if (!isAdmin && booking.userId !== Number(userId)) {
      throw new AppError("Tidak diizinkan membatalkan pesanan ini.", 403);
    }
    if (booking.status === "completed" || booking.status === "cancelled") {
      throw new AppError("Pesanan ini sudah tidak dapat dibatalkan.", 400);
    }
    const updatedBooking = {
      ...booking,
      status: "cancelled",
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    await updateDoc(doc(firestore, "bookings", bSnap.docs[0].id), updatedBooking);
    const pSnap = await getDocs(
      query(collection(firestore, "payments"), where("bookingId", "==", Number(bookingId)))
    );
    for (const pDoc of pSnap.docs) {
      if (pDoc.data().status === "pending") {
        await updateDoc(doc(firestore, "payments", pDoc.id), { status: "expired" });
      }
    }
    if (booking.status === "active") {
      const vSnap = await getDocs(
        query(collection(firestore, "vehicles"), where("id", "==", Number(booking.vehicleId)))
      );
      if (!vSnap.empty) {
        await updateDoc(doc(firestore, "vehicles", vSnap.docs[0].id), {
          status: "available",
          updatedAt: (/* @__PURE__ */ new Date()).toISOString()
        });
      }
    }
    return updatedBooking;
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error("Firestore error in cancelBooking:", error);
    throw new Error("Gagal membatalkan pemesanan.", { cause: error });
  }
}
async function listUserBookings(userId) {
  try {
    const bSnap = await getDocs(
      query(collection(firestore, "bookings"), where("userId", "==", Number(userId)))
    );
    if (bSnap.empty) return [];
    const userBookings = bSnap.docs.map((d) => d.data()).sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
    const [vSnap, pSnap] = await Promise.all([
      getDocs(collection(firestore, "vehicles")),
      getDocs(collection(firestore, "payments"))
    ]);
    const vehicleMap = new Map(vSnap.docs.map((d) => [d.data().id, d.data()]));
    const paymentMap = new Map(pSnap.docs.map((d) => [d.data().bookingId, d.data()]));
    return userBookings.map((b) => ({
      ...b,
      vehicle: vehicleMap.get(b.vehicleId) || null,
      payment: paymentMap.get(b.id) || null
    }));
  } catch (error) {
    console.error("Firestore error in listUserBookings:", error);
    throw new Error("Gagal memuat riwayat pemesanan.", { cause: error });
  }
}
async function listAllBookings() {
  try {
    const [bSnap, vSnap, pSnap] = await Promise.all([
      getDocs(collection(firestore, "bookings")),
      getDocs(collection(firestore, "vehicles")),
      getDocs(collection(firestore, "payments"))
    ]);
    if (bSnap.empty) return [];
    const allBookings = bSnap.docs.map((d) => d.data()).sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
    const vehicleMap = new Map(vSnap.docs.map((d) => [d.data().id, d.data()]));
    const paymentMap = new Map(pSnap.docs.map((d) => [d.data().bookingId, d.data()]));
    return allBookings.map((b) => ({
      ...b,
      vehicle: vehicleMap.get(b.vehicleId) || null,
      payment: paymentMap.get(b.id) || null
    }));
  } catch (error) {
    console.error("Firestore error in listAllBookings:", error);
    throw new Error("Gagal memuat daftar seluruh pemesanan.", { cause: error });
  }
}
async function updateBookingStatus(bookingId, status) {
  const allowed = ["pending_payment", "confirmed", "active", "completed", "cancelled"];
  if (!allowed.includes(status)) {
    throw new AppError("Status pemesanan tidak valid.", 400);
  }
  try {
    const bSnap = await getDocs(
      query(collection(firestore, "bookings"), where("id", "==", Number(bookingId)))
    );
    if (bSnap.empty) {
      throw new AppError("Pemesanan tidak ditemukan.", 404);
    }
    const existing = bSnap.docs[0].data();
    const updated = {
      ...existing,
      status,
      updatedAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    await updateDoc(doc(firestore, "bookings", bSnap.docs[0].id), updated);
    const vSnap = await getDocs(
      query(collection(firestore, "vehicles"), where("id", "==", Number(existing.vehicleId)))
    );
    if (!vSnap.empty) {
      if (status === "active") {
        await updateDoc(doc(firestore, "vehicles", vSnap.docs[0].id), {
          status: "rented",
          updatedAt: (/* @__PURE__ */ new Date()).toISOString()
        });
      } else if (status === "completed" || status === "cancelled") {
        await updateDoc(doc(firestore, "vehicles", vSnap.docs[0].id), {
          status: "available",
          updatedAt: (/* @__PURE__ */ new Date()).toISOString()
        });
      }
    }
    return updated;
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error("Firestore error in updateBookingStatus:", error);
    throw new Error("Gagal memperbarui status pemesanan.", { cause: error });
  }
}
async function createVehicle(input) {
  try {
    const newId = generateNumericId();
    const nowIso = (/* @__PURE__ */ new Date()).toISOString();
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
      status: input.status || "available",
      imageUrl: input.imageUrl.trim(),
      description: input.description.trim(),
      features: JSON.stringify(input.features),
      isFeatured: Boolean(input.isFeatured),
      createdAt: nowIso,
      updatedAt: nowIso
    };
    await setDoc(doc(firestore, "vehicles", String(newId)), created);
    return created;
  } catch (error) {
    console.error("Firestore error in createVehicle:", error);
    throw new Error("Gagal menambahkan unit armada baru.", { cause: error });
  }
}
async function updateVehicle(vehicleId, input) {
  try {
    const vSnap = await getDocs(
      query(collection(firestore, "vehicles"), where("id", "==", Number(vehicleId)))
    );
    if (vSnap.empty) {
      throw new AppError("Unit kendaraan tidak ditemukan.", 404);
    }
    const existing = vSnap.docs[0].data();
    const patch = { updatedAt: (/* @__PURE__ */ new Date()).toISOString() };
    if (input.name !== void 0) patch.name = input.name.trim();
    if (input.brand !== void 0) patch.brand = input.brand.trim();
    if (input.category !== void 0) patch.category = input.category.trim();
    if (input.plateNumber !== void 0)
      patch.plateNumber = input.plateNumber.trim().toUpperCase();
    if (input.year !== void 0) patch.year = Number(input.year);
    if (input.transmission !== void 0)
      patch.transmission = input.transmission.trim();
    if (input.fuelType !== void 0) patch.fuelType = input.fuelType.trim();
    if (input.seats !== void 0) patch.seats = Number(input.seats);
    if (input.dailyRate !== void 0) patch.dailyRate = Number(input.dailyRate);
    if (input.driverDailyFee !== void 0)
      patch.driverDailyFee = Number(input.driverDailyFee);
    if (input.location !== void 0) patch.location = input.location.trim();
    if (input.mileageKm !== void 0) patch.mileageKm = Number(input.mileageKm);
    if (input.status !== void 0) patch.status = input.status;
    if (input.imageUrl !== void 0) patch.imageUrl = input.imageUrl.trim();
    if (input.description !== void 0)
      patch.description = input.description.trim();
    if (input.features !== void 0)
      patch.features = JSON.stringify(input.features);
    if (input.isFeatured !== void 0)
      patch.isFeatured = Boolean(input.isFeatured);
    const updated = { ...existing, ...patch };
    await updateDoc(doc(firestore, "vehicles", vSnap.docs[0].id), patch);
    return updated;
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error("Firestore error in updateVehicle:", error);
    throw new Error("Gagal memperbarui data kendaraan.", { cause: error });
  }
}
async function deleteVehicle(vehicleId) {
  try {
    const bSnap = await getDocs(
      query(collection(firestore, "bookings"), where("vehicleId", "==", Number(vehicleId)))
    );
    if (!bSnap.empty) {
      throw new AppError(
        "Unit memiliki riwayat pemesanan sehingga tidak dapat dihapus. Ubah status ke Perawatan jika ingin menonaktifkan.",
        409
      );
    }
    const mSnap = await getDocs(
      query(
        collection(firestore, "maintenanceLogs"),
        where("vehicleId", "==", Number(vehicleId))
      )
    );
    for (const mDoc of mSnap.docs) {
      await deleteDoc(doc(firestore, "maintenanceLogs", mDoc.id));
    }
    const vSnap = await getDocs(
      query(collection(firestore, "vehicles"), where("id", "==", Number(vehicleId)))
    );
    if (vSnap.empty) {
      throw new AppError("Unit kendaraan tidak ditemukan.", 404);
    }
    const deletedData = vSnap.docs[0].data();
    await deleteDoc(doc(firestore, "vehicles", vSnap.docs[0].id));
    return deletedData;
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error("Firestore error in deleteVehicle:", error);
    throw new Error("Gagal menghapus unit kendaraan.", { cause: error });
  }
}
async function listMaintenanceLogs() {
  try {
    const [mSnap, vSnap] = await Promise.all([
      getDocs(collection(firestore, "maintenanceLogs")),
      getDocs(collection(firestore, "vehicles"))
    ]);
    if (mSnap.empty) return [];
    const logs = mSnap.docs.map((d) => d.data()).sort((a, b) => (b.createdAt || "").localeCompare(a.createdAt || ""));
    const vehicleMap = new Map(vSnap.docs.map((d) => [d.data().id, d.data()]));
    return logs.map((l) => ({
      ...l,
      vehicle: vehicleMap.get(l.vehicleId) || null
    }));
  } catch (error) {
    console.error("Firestore error in listMaintenanceLogs:", error);
    throw new Error("Gagal memuat catatan perawatan armada.", { cause: error });
  }
}
async function createMaintenanceLog(input) {
  try {
    const vehicle = await getVehicleById(input.vehicleId);
    if (!vehicle) {
      throw new AppError("Unit kendaraan tidak ditemukan.", 404);
    }
    const newId = generateNumericId();
    const log = {
      id: newId,
      vehicleId: Number(input.vehicleId),
      title: input.title.trim(),
      serviceDate: input.serviceDate,
      cost: Number(input.cost) || 0,
      status: input.status || "scheduled",
      notes: input.notes?.trim() || null,
      createdAt: (/* @__PURE__ */ new Date()).toISOString()
    };
    await setDoc(doc(firestore, "maintenanceLogs", String(newId)), log);
    if (input.status === "in_progress") {
      await updateVehicle(input.vehicleId, { status: "maintenance" });
    }
    return log;
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error("Firestore error in createMaintenanceLog:", error);
    throw new Error("Gagal mencatat jadwal perawatan.", { cause: error });
  }
}
async function updateMaintenanceLogStatus(logId, status) {
  const allowed = ["scheduled", "in_progress", "completed"];
  if (!allowed.includes(status)) {
    throw new AppError("Status perawatan tidak valid.", 400);
  }
  try {
    const mSnap = await getDocs(
      query(collection(firestore, "maintenanceLogs"), where("id", "==", Number(logId)))
    );
    if (mSnap.empty) {
      throw new AppError("Catatan perawatan tidak ditemukan.", 404);
    }
    const existing = mSnap.docs[0].data();
    const updated = { ...existing, status };
    await updateDoc(doc(firestore, "maintenanceLogs", mSnap.docs[0].id), { status });
    if (status === "in_progress") {
      await updateVehicle(existing.vehicleId, { status: "maintenance" });
    } else if (status === "completed") {
      await updateVehicle(existing.vehicleId, { status: "available" });
    }
    return updated;
  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error("Firestore error in updateMaintenanceLogStatus:", error);
    throw new Error("Gagal memperbarui status perawatan.", { cause: error });
  }
}
async function getFleetAnalytics() {
  try {
    const [vSnap, bSnap, pSnap] = await Promise.all([
      getDocs(collection(firestore, "vehicles")),
      getDocs(collection(firestore, "bookings")),
      getDocs(collection(firestore, "payments"))
    ]);
    const allVehicles = vSnap.docs.map((d) => d.data());
    const allBookings = bSnap.docs.map((d) => d.data());
    const allPayments = pSnap.docs.map((d) => d.data());
    const totalVehicles = allVehicles.length;
    const availableCount = allVehicles.filter((v) => v.status === "available").length;
    const rentedCount = allVehicles.filter((v) => v.status === "rented").length;
    const maintenanceCount = allVehicles.filter((v) => v.status === "maintenance").length;
    const paidRevenue = allPayments.filter((p) => p.status === "paid").reduce((sum, p) => sum + p.amount, 0);
    const pendingRevenue = allPayments.filter((p) => p.status === "pending").reduce((sum, p) => sum + p.amount, 0);
    const activeBookingsCount = allBookings.filter(
      (b) => ["confirmed", "active"].includes(b.status)
    ).length;
    const utilizationRate = totalVehicles > 0 ? Math.round((rentedCount + activeBookingsCount) / totalVehicles * 100) : 0;
    return {
      totalVehicles,
      availableCount,
      rentedCount,
      maintenanceCount,
      paidRevenue,
      pendingRevenue,
      activeBookingsCount,
      totalBookingsCount: allBookings.length,
      utilizationRate: Math.min(utilizationRate, 100)
    };
  } catch (error) {
    console.error("Firestore error in getFleetAnalytics:", error);
    throw new Error("Gagal menghitung statistik armada.", { cause: error });
  }
}

// src/lib/firebase-admin.ts
import { initializeApp as initializeApp2, getApps as getApps2 } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import fs2 from "fs";
import path2 from "path";
var configPath2 = path2.resolve(process.cwd(), "firebase-applet-config.json");
var firebaseConfig2 = JSON.parse(fs2.readFileSync(configPath2, "utf-8"));
if (!getApps2().length) {
  initializeApp2({
    projectId: firebaseConfig2.projectId
  });
}
var adminAuth = getAuth();

// src/middleware/auth.ts
var requireAuth = async (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return res.status(401).json({ error: "Silakan masuk terlebih dahulu." });
  }
  const token = authHeader.slice("Bearer ".length).trim();
  if (!token) {
    return res.status(401).json({ error: "Token autentikasi tidak valid." });
  }
  try {
    const decoded = await adminAuth.verifyIdToken(token);
    req.user = decoded;
    const email = decoded.email || "";
    const displayName = typeof decoded.name === "string" && decoded.name.trim() ? decoded.name.trim() : email.split("@")[0] || "Pengguna";
    req.dbUser = await getOrCreateUser(decoded.uid, email, displayName);
    next();
  } catch (error) {
    console.error("Auth verification failed:", error);
    return res.status(401).json({ error: "Sesi tidak valid atau kedaluwarsa." });
  }
};
var requireAdmin = (req, res, next) => {
  if (!req.dbUser || req.dbUser.role !== "admin") {
    return res.status(403).json({
      error: "Akses ditolak. Hanya admin armada yang dapat melakukan aksi ini."
    });
  }
  next();
};

// server.ts
dotenv.config();
var __filename = fileURLToPath(import.meta.url);
var __dirname = path3.dirname(__filename);
var PORT = Number(process.env.PORT || 3e3);
function parsePositiveInt(raw) {
  if (!raw) return null;
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}
function handleRouteError(res, error, fallback) {
  if (error instanceof AppError) {
    return res.status(error.statusCode).json({ error: error.message });
  }
  const message = error instanceof Error && error.message ? error.message : fallback;
  return res.status(500).json({ error: message });
}
async function startServer() {
  const app = express();
  app.set("trust proxy", 1);
  app.use(express.json({ limit: "1mb" }));
  app.get("/api/health", (_req, res) => {
    res.json({ status: "ok", service: "velodrive-api" });
  });
  app.get("/api/me", requireAuth, (req, res) => {
    res.json({ user: req.dbUser });
  });
  app.get("/api/vehicles", async (req, res) => {
    try {
      const category = typeof req.query.category === "string" ? req.query.category : void 0;
      const location = typeof req.query.location === "string" ? req.query.location : void 0;
      const search = typeof req.query.search === "string" ? req.query.search : void 0;
      const status = typeof req.query.status === "string" ? req.query.status : void 0;
      const items = await listVehicles({ category, location, search, status });
      res.json({ vehicles: items });
    } catch (error) {
      handleRouteError(res, error, "Gagal memuat daftar kendaraan.");
    }
  });
  app.get("/api/vehicles/:id", async (req, res) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ error: "ID kendaraan tidak valid." });
    }
    try {
      const vehicle = await getVehicleById(id);
      if (!vehicle) {
        return res.status(404).json({ error: "Kendaraan tidak ditemukan." });
      }
      res.json({ vehicle });
    } catch (error) {
      handleRouteError(res, error, "Gagal memuat detail kendaraan.");
    }
  });
  app.get("/api/vehicles/:id/availability", async (req, res) => {
    const id = parsePositiveInt(req.params.id);
    const startDate = typeof req.query.startDate === "string" ? req.query.startDate : "";
    const endDate = typeof req.query.endDate === "string" ? req.query.endDate : "";
    if (!id || !startDate || !endDate) {
      return res.status(400).json({
        error: "Parameter id, startDate, dan endDate wajib diisi."
      });
    }
    try {
      const result = await checkVehicleAvailability(id, startDate, endDate);
      res.json(result);
    } catch (error) {
      handleRouteError(res, error, "Gagal memeriksa ketersediaan.");
    }
  });
  app.post("/api/bookings", requireAuth, async (req, res) => {
    try {
      const body = req.body || {};
      const vehicleId = parsePositiveInt(String(body.vehicleId ?? ""));
      const customerName = String(body.customerName ?? "").trim();
      const customerPhone = String(body.customerPhone ?? "").trim();
      const customerEmail = String(
        body.customerEmail ?? req.dbUser?.email ?? ""
      ).trim();
      const pickupLocation = String(body.pickupLocation ?? "").trim();
      const dropoffLocation = String(body.dropoffLocation ?? "").trim();
      const startDate = String(body.startDate ?? "").trim();
      const endDate = String(body.endDate ?? "").trim();
      const withDriver = Boolean(body.withDriver);
      const insuranceTier = String(body.insuranceTier ?? "standard");
      const paymentMethod = String(body.paymentMethod ?? "QRIS");
      const notes = typeof body.notes === "string" ? body.notes : void 0;
      if (!vehicleId || !customerName || !customerPhone || !customerEmail || !pickupLocation || !dropoffLocation || !startDate || !endDate) {
        return res.status(400).json({
          error: "Semua data pemesanan wajib dilengkapi."
        });
      }
      if (customerPhone.length < 8 || customerPhone.length > 20) {
        return res.status(400).json({
          error: "Nomor telepon tidak valid."
        });
      }
      const result = await createBookingWithPayment({
        userId: req.dbUser.id,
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
        notes
      });
      res.status(201).json(result);
    } catch (error) {
      handleRouteError(res, error, "Gagal membuat pemesanan.");
    }
  });
  app.get("/api/bookings/me", requireAuth, async (req, res) => {
    try {
      const items = await listUserBookings(req.dbUser.id);
      res.json({ bookings: items });
    } catch (error) {
      handleRouteError(res, error, "Gagal memuat riwayat pesanan.");
    }
  });
  app.post("/api/bookings/:id/cancel", requireAuth, async (req, res) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ error: "ID pemesanan tidak valid." });
    }
    try {
      const booking = await cancelBooking(
        id,
        req.dbUser.id,
        req.dbUser.role === "admin"
      );
      res.json({ booking });
    } catch (error) {
      handleRouteError(res, error, "Gagal membatalkan pesanan.");
    }
  });
  app.post("/api/payments/:id/confirm", requireAuth, async (req, res) => {
    const id = parsePositiveInt(req.params.id);
    if (!id) {
      return res.status(400).json({ error: "ID pembayaran tidak valid." });
    }
    try {
      const result = await confirmPayment(
        id,
        req.dbUser.id,
        req.dbUser.role === "admin"
      );
      res.json(result);
    } catch (error) {
      handleRouteError(res, error, "Gagal memverifikasi pembayaran.");
    }
  });
  app.post("/api/payments/midtrans-webhook", async (req, res) => {
    const serverKey = process.env.MIDTRANS_SERVER_KEY?.trim();
    if (!serverKey) {
      return res.status(503).json({ error: "Gateway webhook belum dikonfigurasi." });
    }
    const { order_id, status_code, gross_amount, signature_key, transaction_status } = req.body || {};
    if (!order_id || !status_code || !gross_amount || !signature_key) {
      return res.status(400).json({ error: "Payload webhook tidak lengkap." });
    }
    const expectedSig = crypto2.createHash("sha512").update(`${order_id}${status_code}${gross_amount}${serverKey}`).digest("hex");
    const sigBuf = Buffer.from(String(signature_key));
    const expectedBuf = Buffer.from(expectedSig);
    if (sigBuf.length !== expectedBuf.length || !crypto2.timingSafeEqual(sigBuf, expectedBuf)) {
      return res.status(403).json({ error: "Signature webhook tidak valid." });
    }
    res.json({ received: true, status: transaction_status });
  });
  app.get(
    "/api/fleet/analytics",
    requireAuth,
    requireAdmin,
    async (_req, res) => {
      try {
        const analytics = await getFleetAnalytics();
        res.json({ analytics });
      } catch (error) {
        handleRouteError(res, error, "Gagal memuat analitik armada.");
      }
    }
  );
  app.post(
    "/api/fleet/vehicles",
    requireAuth,
    requireAdmin,
    async (req, res) => {
      try {
        const b = req.body || {};
        if (!b.name || !b.brand || !b.category || !b.plateNumber || !b.dailyRate || !b.location) {
          return res.status(400).json({
            error: "Nama, merek, kategori, pelat nomor, tarif harian, dan lokasi wajib diisi."
          });
        }
        const features = Array.isArray(b.features) ? b.features.map(String) : String(b.features || "").split(",").map((s) => s.trim()).filter(Boolean);
        const vehicle = await createVehicle({
          name: String(b.name),
          brand: String(b.brand),
          category: String(b.category),
          plateNumber: String(b.plateNumber),
          year: Number(b.year) || 2025,
          transmission: String(b.transmission || "Otomatis"),
          fuelType: String(b.fuelType || "Bensin"),
          seats: Number(b.seats) || 5,
          dailyRate: Number(b.dailyRate),
          driverDailyFee: Number(b.driverDailyFee) || 2e5,
          location: String(b.location),
          mileageKm: Number(b.mileageKm) || 0,
          status: String(b.status || "available"),
          imageUrl: String(
            b.imageUrl || "/src/assets/images/car_family_mpv_1796113927083.jpg"
          ),
          description: String(
            b.description || "Unit armada VeloDrive terawat dan siap jalan."
          ),
          features: features.length > 0 ? features : ["Asuransi Dasar", "AC Dingin"],
          isFeatured: Boolean(b.isFeatured)
        });
        res.status(201).json({ vehicle });
      } catch (error) {
        handleRouteError(res, error, "Gagal menambahkan unit armada.");
      }
    }
  );
  app.patch(
    "/api/fleet/vehicles/:id",
    requireAuth,
    requireAdmin,
    async (req, res) => {
      const id = parsePositiveInt(req.params.id);
      if (!id) {
        return res.status(400).json({ error: "ID unit tidak valid." });
      }
      try {
        const b = req.body || {};
        const vehicle = await updateVehicle(id, {
          ...b.name !== void 0 ? { name: String(b.name) } : {},
          ...b.brand !== void 0 ? { brand: String(b.brand) } : {},
          ...b.category !== void 0 ? { category: String(b.category) } : {},
          ...b.plateNumber !== void 0 ? { plateNumber: String(b.plateNumber) } : {},
          ...b.year !== void 0 ? { year: Number(b.year) } : {},
          ...b.transmission !== void 0 ? { transmission: String(b.transmission) } : {},
          ...b.fuelType !== void 0 ? { fuelType: String(b.fuelType) } : {},
          ...b.seats !== void 0 ? { seats: Number(b.seats) } : {},
          ...b.dailyRate !== void 0 ? { dailyRate: Number(b.dailyRate) } : {},
          ...b.driverDailyFee !== void 0 ? { driverDailyFee: Number(b.driverDailyFee) } : {},
          ...b.location !== void 0 ? { location: String(b.location) } : {},
          ...b.mileageKm !== void 0 ? { mileageKm: Number(b.mileageKm) } : {},
          ...b.status !== void 0 ? { status: String(b.status) } : {},
          ...b.imageUrl !== void 0 ? { imageUrl: String(b.imageUrl) } : {},
          ...b.description !== void 0 ? { description: String(b.description) } : {},
          ...b.isFeatured !== void 0 ? { isFeatured: Boolean(b.isFeatured) } : {},
          ...Array.isArray(b.features) ? { features: b.features.map(String) } : {}
        });
        res.json({ vehicle });
      } catch (error) {
        handleRouteError(res, error, "Gagal memperbarui data unit.");
      }
    }
  );
  app.delete(
    "/api/fleet/vehicles/:id",
    requireAuth,
    requireAdmin,
    async (req, res) => {
      const id = parsePositiveInt(req.params.id);
      if (!id) {
        return res.status(400).json({ error: "ID unit tidak valid." });
      }
      try {
        await deleteVehicle(id);
        res.json({ deleted: true });
      } catch (error) {
        handleRouteError(res, error, "Gagal menghapus unit armada.");
      }
    }
  );
  app.get(
    "/api/fleet/bookings",
    requireAuth,
    requireAdmin,
    async (_req, res) => {
      try {
        const items = await listAllBookings();
        res.json({ bookings: items });
      } catch (error) {
        handleRouteError(res, error, "Gagal memuat daftar pemesanan.");
      }
    }
  );
  app.patch(
    "/api/fleet/bookings/:id/status",
    requireAuth,
    requireAdmin,
    async (req, res) => {
      const id = parsePositiveInt(req.params.id);
      const status = String(req.body?.status ?? "");
      if (!id || !status) {
        return res.status(400).json({ error: "ID dan status wajib diisi." });
      }
      try {
        const booking = await updateBookingStatus(id, status);
        res.json({ booking });
      } catch (error) {
        handleRouteError(res, error, "Gagal mengubah status pemesanan.");
      }
    }
  );
  app.get(
    "/api/fleet/maintenance",
    requireAuth,
    requireAdmin,
    async (_req, res) => {
      try {
        const logs = await listMaintenanceLogs();
        res.json({ logs });
      } catch (error) {
        handleRouteError(res, error, "Gagal memuat jadwal perawatan.");
      }
    }
  );
  app.post(
    "/api/fleet/maintenance",
    requireAuth,
    requireAdmin,
    async (req, res) => {
      try {
        const b = req.body || {};
        const vehicleId = parsePositiveInt(String(b.vehicleId ?? ""));
        const title = String(b.title ?? "").trim();
        const serviceDate = String(b.serviceDate ?? "").trim();
        if (!vehicleId || !title || !serviceDate) {
          return res.status(400).json({
            error: "Unit armada, judul servis, dan tanggal servis wajib diisi."
          });
        }
        const log = await createMaintenanceLog({
          vehicleId,
          title,
          serviceDate,
          cost: Number(b.cost) || 0,
          status: String(b.status || "scheduled"),
          notes: typeof b.notes === "string" ? b.notes : void 0
        });
        res.status(201).json({ log });
      } catch (error) {
        handleRouteError(res, error, "Gagal menambahkan catatan perawatan.");
      }
    }
  );
  app.patch(
    "/api/fleet/maintenance/:id",
    requireAuth,
    requireAdmin,
    async (req, res) => {
      const id = parsePositiveInt(req.params.id);
      const status = String(req.body?.status ?? "");
      if (!id || !status) {
        return res.status(400).json({ error: "ID dan status wajib diisi." });
      }
      try {
        const log = await updateMaintenanceLogStatus(id, status);
        res.json({ log });
      } catch (error) {
        handleRouteError(res, error, "Gagal memperbarui status perawatan.");
      }
    }
  );
  if (process.env.VERCEL || process.env.NODE_ENV === "production") {
    const distDir = path3.resolve(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path3.join(distDir, "index.html"));
    });
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa"
    });
    app.use(vite.middlewares);
  }
  if (!process.env.VERCEL) {
    app.listen(PORT, "0.0.0.0", () => {
      console.log(`VeloDrive server listening on http://0.0.0.0:${PORT}`);
    });
  }
  return app;
}
var appPromise = startServer();
async function handler(req, res) {
  const app = await appPromise;
  return app(req, res);
}
export {
  handler as default
};
