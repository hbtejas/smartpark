import { z } from "zod";
import { VehicleType, SlotStatus, PaymentMethod, PaymentStatus, Role } from "@prisma/client";
import { isValidIndianRegistration } from "../utils/registration";

const phoneRegex = /^[6-9]\d{9}$/;

export const vehicleSchema = {
  create: z.object({
    registrationNumber: z.string().transform(s => s.trim().toUpperCase().replace(/\s+/g, "")).refine(val => isValidIndianRegistration(val), "Invalid Indian registration number format"),
    type: z.nativeEnum(VehicleType),
    ownerName: z.string().min(2),
    ownerPhone: z.string().regex(phoneRegex, "Must be a valid Indian mobile number"),
    description: z.string().optional(),
  }),
  update: z.object({
    registrationNumber: z.string().optional().transform(s => s ? s.trim().toUpperCase().replace(/\s+/g, "") : undefined).refine(val => !val || isValidIndianRegistration(val), "Invalid registration number"),
    type: z.nativeEnum(VehicleType).optional(),
    ownerName: z.string().min(2).optional(),
    ownerPhone: z.string().regex(phoneRegex).optional(),
    description: z.string().optional(),
  }),
  idParam: z.object({
    id: z.string().uuid(),
  }),
};

export const parkingSlotSchema = {
  create: z.object({
    slotNumber: z.string(),
    floor: z.string(),
    category: z.string().optional(),
    vehicleType: z.nativeEnum(VehicleType),
    status: z.nativeEnum(SlotStatus).default("AVAILABLE"),
  }),
  update: z.object({
    slotNumber: z.string().optional(),
    floor: z.string().optional(),
    category: z.string().optional(),
    vehicleType: z.nativeEnum(VehicleType).optional(),
    status: z.nativeEnum(SlotStatus).optional(),
  }),
  idParam: z.object({
    id: z.string().uuid(),
  }),
};

export const entrySchema = z.object({
  registrationNumber: z.string().transform(s => s.trim().toUpperCase().replace(/\s+/g, "")).refine(val => isValidIndianRegistration(val), "Enter a valid registration number, e.g. KA01AB1234"),
  vehicleType: z.nativeEnum(VehicleType),
  ownerName: z.string().min(2, "Owner name must be at least 2 characters").optional(),
  ownerPhone: z.string().regex(phoneRegex, "Must be a valid 10-digit Indian mobile number").optional(),
  slotId: z.string().uuid().optional(),
});

export const exitSchema = z.object({
  paymentMethod: z.nativeEnum(PaymentMethod).default("CASH"),
  transactionRef: z.string().optional(),
});

export const paymentSchema = {
  create: z.object({
    sessionId: z.string().uuid(),
    amount: z.number().positive(),
    method: z.nativeEnum(PaymentMethod),
    transactionRef: z.string().optional(),
  }),
  updateStatus: z.object({
    status: z.nativeEnum(PaymentStatus),
    transactionRef: z.string().optional(),
  }),
};

export const rateSchema = {
  create: z.object({
    vehicleType: z.nativeEnum(VehicleType),
    hourlyRate: z.number().positive(),
    minimumCharge: z.number().nonnegative(),
    gracePeriodMinutes: z.number().int().nonnegative().default(0),
    maxDailyCharge: z.number().positive().optional().nullable(),
    roundingPolicy: z.enum(["CEIL_TO_HOUR", "PER_MINUTE"]).default("CEIL_TO_HOUR"),
  }),
  update: z.object({
    hourlyRate: z.number().positive().optional(),
    minimumCharge: z.number().nonnegative().optional(),
    gracePeriodMinutes: z.number().int().nonnegative().optional(),
    maxDailyCharge: z.number().positive().optional().nullable(),
    roundingPolicy: z.enum(["CEIL_TO_HOUR", "PER_MINUTE"]).optional(),
  }),
};

export const userSchema = {
  create: z.object({
    name: z.string().min(2),
    email: z.string().email(),
    password: z.string().min(6),
    role: z.nativeEnum(Role).default("STAFF"),
  }),
  update: z.object({
    name: z.string().min(2).optional(),
    email: z.string().email().optional(),
    role: z.nativeEnum(Role).optional(),
    isActive: z.boolean().optional(),
  }),
};

export const settingsSchema = {
  update: z.object({
    lotName: z.string().min(1).optional(),
    address: z.string().optional(),
    contactEmail: z.string().email().optional(),
    contactPhone: z.string().optional(),
    totalFloors: z.number().int().positive().optional(),
    currency: z.string().optional(),
    timezone: z.string().optional(),
    receiptFooter: z.string().optional(),
    gracePeriodMinutes: z.number().int().nonnegative().optional(),
  }),
};
