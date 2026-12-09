import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { ok } from "../utils/response";
import { BadRequest, Conflict, NotFound } from "../errors/AppError";
import { entrySchema, exitSchema } from "../validators/schemas";
import { calculateFee } from "../utils/fee";

const isActiveConflict = (e: unknown): boolean =>
  typeof e === "object" && e !== null && (e as { code?: string }).code === "P2002";

export const entry = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = entrySchema.parse(req.body);

    const session = await prisma.$transaction(async (tx) => {
      let vehicle = await tx.vehicle.findUnique({
        where: { registrationNumber: data.registrationNumber },
      });

      if (!vehicle) {
        if (!data.ownerName || !data.ownerPhone) {
          throw BadRequest("Owner name and phone are required for a new vehicle");
        }
        vehicle = await tx.vehicle.create({
          data: {
            registrationNumber: data.registrationNumber,
            type: data.vehicleType,
            ownerName: data.ownerName,
            ownerPhone: data.ownerPhone,
          },
        });
      }

      const existingActive = await tx.parkingSession.findFirst({
        where: { vehicleId: vehicle.id, status: "ACTIVE" },
      });
      if (existingActive) throw Conflict("This vehicle already has an active parking session");

      const candidates = await tx.parkingSlot.findMany({
        where: { status: "AVAILABLE", vehicleType: data.vehicleType, ...(data.slotId ? { id: data.slotId } : {}) },
        select: { id: true },
        orderBy: [{ floor: "asc" }, { slotNumber: "asc" }],
        take: data.slotId ? 1 : 5,
      });
      if (candidates.length === 0) throw Conflict("No available slot for this vehicle type");

      let allocatedSlotId: string | null = null;
      for (const candidate of candidates) {
        const updated = await tx.parkingSlot.updateMany({
          where: { id: candidate.id, status: "AVAILABLE" },
          data: { status: "OCCUPIED" },
        });
        if (updated.count === 1) {
          allocatedSlotId = candidate.id;
          break;
        }
      }
      if (!allocatedSlotId) throw Conflict("No available slot for this vehicle type");

      const rate = await tx.parkingRate.findUnique({ where: { vehicleType: data.vehicleType } });
      if (!rate) {
        throw BadRequest(`No parking rate is configured for ${data.vehicleType}. Add one in Settings.`);
      }

      const created = await tx.parkingSession.create({
        data: {
          vehicleId: vehicle.id,
          slotId: allocatedSlotId,
          appliedHourlyRate: rate.hourlyRate,
          minimumCharge: rate.minimumCharge,
          gracePeriodMinutes: rate.gracePeriodMinutes,
          roundingPolicy: rate.roundingPolicy,
          maxDailyCharge: rate.maxDailyCharge,
        },
        include: { vehicle: true, slot: true },
      });

      await tx.activityLog.create({
        data: {
          userId: req.user?.sub ?? null,
          action: "VEHICLE_ENTRY",
          entityType: "ParkingSession",
          entityId: created.id,
          metadata: { registrationNumber: data.registrationNumber },
        },
      });

      return created;
    });

    ok(res, session, undefined, 201);
  } catch (error) {
    if (isActiveConflict(error)) {
      next(Conflict("Slot was just taken by another vehicle, or the vehicle already has an active session"));
      return;
    }
    next(error);
  }
};

export const exit = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = z.object({ id: z.string().uuid() }).parse(req.params);
    const { paymentMethod, transactionRef } = exitSchema.parse(req.body);

    const existing = await prisma.parkingSession.findUnique({
      where: { id },
      include: { vehicle: true, slot: true },
    });
    if (!existing) throw NotFound("Parking session not found");
    if (existing.status !== "ACTIVE") throw BadRequest("Vehicle has already exited");

    const now = new Date();

    const result = await prisma.$transaction(async (tx) => {
      const fee = calculateFee(existing.entryAt, now, {
        hourlyRate: existing.appliedHourlyRate.toString(),
        minimumCharge: existing.minimumCharge.toString(),
        gracePeriodMinutes: existing.gracePeriodMinutes,
        roundingPolicy: existing.roundingPolicy,
        maxDailyCharge: existing.maxDailyCharge?.toString() ?? null,
      });

      const finalSession = await tx.parkingSession.update({
        where: { id },
        data: {
          status: "COMPLETED",
          exitAt: now,
          durationMinutes: fee.durationMinutes,
          totalFee: fee.fee,
        },
        include: { vehicle: true, slot: true },
      });

      await tx.parkingSlot.update({
        where: { id: finalSession.slotId },
        data: { status: "AVAILABLE" },
      });

      const payment = await tx.payment.create({
        data: {
          sessionId: finalSession.id,
          amount: fee.fee,
          method: paymentMethod,
          status: "PAID",
          transactionRef: transactionRef ?? null,
          paidAt: now,
        },
      });

      await tx.activityLog.create({
        data: {
          userId: req.user?.sub ?? null,
          action: "VEHICLE_EXIT",
          entityType: "ParkingSession",
          entityId: finalSession.id,
          metadata: { registrationNumber: finalSession.vehicle.registrationNumber, fee: fee.fee },
        },
      });

      return { session: finalSession, payment };
    });

    ok(res, result);
  } catch (error) {
    next(error);
  }
};

/** Fee preview for an active session without persisting any change. */
export const preview = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = z.object({ id: z.string().uuid() }).parse(req.params);
    const existing = await prisma.parkingSession.findUnique({ where: { id } });
    if (!existing) throw NotFound("Parking session not found");
    if (existing.status !== "ACTIVE") throw BadRequest("Session is not active");

    const now = new Date();
    const fee = calculateFee(existing.entryAt, now, {
      hourlyRate: existing.appliedHourlyRate.toString(),
      minimumCharge: existing.minimumCharge.toString(),
      gracePeriodMinutes: existing.gracePeriodMinutes,
      roundingPolicy: existing.roundingPolicy,
      maxDailyCharge: existing.maxDailyCharge?.toString() ?? null,
    });

    ok(res, { ...fee, entryAt: existing.entryAt, now });
  } catch (error) {
    next(error);
  }
};
