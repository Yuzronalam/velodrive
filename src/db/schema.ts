import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  name: text('name').notNull(),
  role: text('role').notNull().default('customer'), // 'admin' | 'customer'
  phone: text('phone'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const vehicles = pgTable('vehicles', {
  id: serial('id').primaryKey(),
  name: text('name').notNull(),
  brand: text('brand').notNull(),
  category: text('category').notNull(), // 'City Car' | 'MPV' | 'Sedan' | 'SUV' | 'Electric'
  plateNumber: text('plate_number').notNull().unique(),
  year: integer('year').notNull(),
  transmission: text('transmission').notNull(), // 'Otomatis' | 'Manual'
  fuelType: text('fuel_type').notNull(), // 'Bensin' | 'Hybrid' | 'Listrik' | 'Diesel'
  seats: integer('seats').notNull(),
  dailyRate: integer('daily_rate').notNull(),
  driverDailyFee: integer('driver_daily_fee').notNull().default(200000),
  location: text('location').notNull(),
  mileageKm: integer('mileage_km').notNull().default(10000),
  status: text('status').notNull().default('available'), // 'available' | 'rented' | 'maintenance'
  imageUrl: text('image_url').notNull(),
  description: text('description').notNull(),
  features: text('features').notNull(), // JSON string array
  isFeatured: boolean('is_featured').notNull().default(false),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const bookings = pgTable('bookings', {
  id: serial('id').primaryKey(),
  bookingCode: text('booking_code').notNull().unique(),
  userId: integer('user_id')
    .references(() => users.id)
    .notNull(),
  vehicleId: integer('vehicle_id')
    .references(() => vehicles.id)
    .notNull(),
  customerName: text('customer_name').notNull(),
  customerPhone: text('customer_phone').notNull(),
  customerEmail: text('customer_email').notNull(),
  pickupLocation: text('pickup_location').notNull(),
  dropoffLocation: text('dropoff_location').notNull(),
  startDate: text('start_date').notNull(), // YYYY-MM-DD
  endDate: text('end_date').notNull(), // YYYY-MM-DD
  totalDays: integer('total_days').notNull(),
  withDriver: boolean('with_driver').notNull().default(false),
  insuranceTier: text('insurance_tier').notNull().default('standard'), // 'standard' | 'full_cover'
  baseAmount: integer('base_amount').notNull(),
  driverAmount: integer('driver_amount').notNull().default(0),
  insuranceAmount: integer('insurance_amount').notNull().default(0),
  serviceFee: integer('service_fee').notNull().default(0),
  totalAmount: integer('total_amount').notNull(),
  status: text('status').notNull().default('pending_payment'), // 'pending_payment' | 'confirmed' | 'active' | 'completed' | 'cancelled'
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const payments = pgTable('payments', {
  id: serial('id').primaryKey(),
  bookingId: integer('booking_id')
    .references(() => bookings.id)
    .notNull(),
  transactionRef: text('transaction_ref').notNull().unique(),
  gateway: text('gateway').notNull(), // 'VeloPay Gateway' | 'Midtrans Snap'
  method: text('method').notNull(), // 'QRIS' | 'VA_BCA' | 'VA_MANDIRI' | 'VA_BNI' | 'CARD' | 'EWALLET_GOPAY'
  virtualAccountNumber: text('virtual_account_number'),
  qrisPayload: text('qris_payload'),
  amount: integer('amount').notNull(),
  status: text('status').notNull().default('pending'), // 'pending' | 'paid' | 'expired' | 'refunded' | 'failed'
  paidAt: timestamp('paid_at'),
  expiresAt: timestamp('expires_at').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const maintenanceLogs = pgTable('maintenance_logs', {
  id: serial('id').primaryKey(),
  vehicleId: integer('vehicle_id')
    .references(() => vehicles.id)
    .notNull(),
  title: text('title').notNull(),
  serviceDate: text('service_date').notNull(), // YYYY-MM-DD
  cost: integer('cost').notNull().default(0),
  status: text('status').notNull().default('scheduled'), // 'scheduled' | 'in_progress' | 'completed'
  notes: text('notes'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const usersRelations = relations(users, ({ many }) => ({
  bookings: many(bookings),
}));

export const vehiclesRelations = relations(vehicles, ({ many }) => ({
  bookings: many(bookings),
  maintenanceLogs: many(maintenanceLogs),
}));

export const bookingsRelations = relations(bookings, ({ one, many }) => ({
  user: one(users, {
    fields: [bookings.userId],
    references: [users.id],
  }),
  vehicle: one(vehicles, {
    fields: [bookings.vehicleId],
    references: [vehicles.id],
  }),
  payments: many(payments),
}));

export const paymentsRelations = relations(payments, ({ one }) => ({
  booking: one(bookings, {
    fields: [payments.bookingId],
    references: [bookings.id],
  }),
}));

export const maintenanceLogsRelations = relations(maintenanceLogs, ({ one }) => ({
  vehicle: one(vehicles, {
    fields: [maintenanceLogs.vehicleId],
    references: [vehicles.id],
  }),
}));
