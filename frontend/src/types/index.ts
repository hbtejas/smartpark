export type Role = "ADMIN" | "STAFF";
export type VehicleType = "CAR" | "BIKE" | "BUS" | "TRUCK";
export type SlotStatus = "AVAILABLE" | "OCCUPIED" | "RESERVED" | "MAINTENANCE";
export type SessionStatus = "ACTIVE" | "COMPLETED";
export type PaymentStatus = "PENDING" | "PAID" | "FAILED" | "REFUNDED";
export type PaymentMethod = "CASH" | "UPI" | "CARD" | "OTHER";

export interface User {
  id: string;
  name: string;
  email: string;
  role: Role;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
}

export interface Vehicle {
  id: string;
  registrationNumber: string;
  type: VehicleType;
  ownerName: string;
  ownerPhone: string;
  description: string | null;
  createdAt: string;
}

export interface ParkingSlot {
  id: string;
  slotNumber: string;
  floor: string;
  category: string;
  vehicleType: VehicleType;
  status: SlotStatus;
}

export interface Payment {
  id: string;
  amount: string;
  method: PaymentMethod;
  status: PaymentStatus;
  transactionRef: string | null;
  paidAt: string | null;
  sessionId: string;
  session?: { vehicle: Vehicle } | null;
}

export interface ParkingSession {
  id: string;
  vehicleId: string;
  slotId: string;
  entryAt: string;
  exitAt: string | null;
  durationMinutes: number | null;
  appliedHourlyRate: string;
  minimumCharge: string;
  totalFee: string | null;
  status: SessionStatus;
  vehicle: Vehicle;
  slot: ParkingSlot;
  payment?: Payment | null;
}

export interface ParkingRate {
  id: string;
  vehicleType: VehicleType;
  hourlyRate: string;
  minimumCharge: string;
  gracePeriodMinutes: number;
  maxDailyCharge: string | null;
  roundingPolicy: "CEIL_TO_HOUR" | "PER_MINUTE";
}
