export interface DbUser {
  id: number;
  uid: string;
  email: string;
  name: string;
  role: 'admin' | 'customer';
  phone: string | null;
}

export interface Vehicle {
  id: number;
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
  status: 'available' | 'rented' | 'maintenance';
  imageUrl: string;
  description: string;
  features: string; // JSON array string
  isFeatured: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Payment {
  id: number;
  bookingId: number;
  transactionRef: string;
  gateway: string;
  method: string;
  virtualAccountNumber: string | null;
  qrisPayload: string | null;
  amount: number;
  status: 'pending' | 'paid' | 'expired' | 'refunded' | 'failed';
  paidAt: string | null;
  expiresAt: string;
  createdAt: string;
}

export interface Booking {
  id: number;
  bookingCode: string;
  userId: number;
  vehicleId: number;
  customerName: string;
  customerPhone: string;
  customerEmail: string;
  pickupLocation: string;
  dropoffLocation: string;
  startDate: string;
  endDate: string;
  totalDays: number;
  withDriver: boolean;
  insuranceTier: 'standard' | 'full_cover';
  baseAmount: number;
  driverAmount: number;
  insuranceAmount: number;
  serviceFee: number;
  totalAmount: number;
  status: 'pending_payment' | 'confirmed' | 'active' | 'completed' | 'cancelled';
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  vehicle?: Vehicle | null;
  payment?: Payment | null;
}

export interface MaintenanceLog {
  id: number;
  vehicleId: number;
  title: string;
  serviceDate: string;
  cost: number;
  status: 'scheduled' | 'in_progress' | 'completed';
  notes: string | null;
  createdAt: string;
  vehicle?: Vehicle | null;
}

export interface FleetAnalytics {
  totalVehicles: number;
  availableCount: number;
  rentedCount: number;
  maintenanceCount: number;
  paidRevenue: number;
  pendingRevenue: number;
  activeBookingsCount: number;
  totalBookingsCount: number;
  utilizationRate: number;
}
