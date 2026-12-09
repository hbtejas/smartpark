import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { VehicleType, SlotStatus, Prisma } from "@prisma/client";
import { prisma } from "../config/prisma";
import { ok, parsePagination, paginationMeta } from "../utils/response";
import { BadRequest, NotFound, Conflict } from "../errors/AppError";
import { parkingSlotSchema } from "../validators/schemas";

const createSchema = parkingSlotSchema.create;
const updateSchema = parkingSlotSchema.update;
const paramSchema = parkingSlotSchema.idParam;

export const getAll = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { floor, status, vehicleType } = req.query;
    const { skip, take, page, pageSize } = parsePagination(req.query, 20);
    const where: Prisma.ParkingSlotWhereInput = {
      floor: floor ? String(floor) : undefined,
      status: status ? (String(status) as SlotStatus) : undefined,
      vehicleType: vehicleType ? (String(vehicleType) as VehicleType) : undefined,
    };

    const [slots, total] = await Promise.all([
      prisma.parkingSlot.findMany({
        where,
        skip,
        take,
        orderBy: [{ floor: "asc" }, { slotNumber: "asc" }],
      }),
      prisma.parkingSlot.count({ where }),
    ]);

    ok(res, slots, paginationMeta(page, pageSize, total));
  } catch (error) {
    next(error);
  }
};

export const getById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = paramSchema.parse(req.params);
    const slot = await prisma.parkingSlot.findUnique({
      where: { id },
      include: {
        sessions: {
          where: { status: "ACTIVE" },
          include: { vehicle: true },
        },
      },
    });
    if (!slot) throw NotFound("Parking slot not found");
    ok(res, slot);
  } catch (error) {
    next(error);
  }
};

export const create = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = createSchema.parse(req.body);
    // Ensure unique floor+slotNumber
    const existing = await prisma.parkingSlot.findFirst({
      where: { floor: data.floor, slotNumber: data.slotNumber },
    });
    if (existing) throw Conflict("Slot with same floor and number already exists");

    const slot = await prisma.parkingSlot.create({ data });
    ok(res, slot, undefined, 201);
  } catch (error) {
    next(error);
  }
};

export const update = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = paramSchema.parse(req.params);
    const updateData = updateSchema.parse(req.body);
    if (updateData.floor || updateData.slotNumber) {
      const current = await prisma.parkingSlot.findUnique({ where: { id } });
      if (!current) throw NotFound("Parking slot not found");
      const floor = updateData.floor ?? current.floor;
      const slotNumber = updateData.slotNumber ?? current.slotNumber;
      const conflict = await prisma.parkingSlot.findFirst({
        where: { floor, slotNumber, id: { not: id } },
      });
      if (conflict) throw Conflict("Another slot already uses that floor and slot number");
    }
    const slot = await prisma.parkingSlot.update({ where: { id }, data: updateData });
    ok(res, slot);
  } catch (error) {
    next(error);
  }
};

export const remove = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = paramSchema.parse(req.params);
    const slot = await prisma.parkingSlot.findUnique({
      where: { id },
      include: { sessions: { select: { status: true }, take: 1 } },
    });
    if (!slot) throw NotFound("Parking slot not found");
    if (slot.sessions.length > 0) {
      throw BadRequest("Cannot delete a slot with parking history. Keep it for billing records.");
    }
    await prisma.parkingSlot.delete({ where: { id } });
    ok(res, { message: "Slot deleted" });
  } catch (error) {
    next(error);
  }
};

// Visual layout endpoint: returns slots grouped by floor with status for dashboard.
export const getLayout = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const slots = await prisma.parkingSlot.findMany({
      orderBy: [{ floor: "asc" }, { slotNumber: "asc" }],
    });
    const grouped: Record<string, typeof slots> = {};
    for (const slot of slots) {
      if (!grouped[slot.floor]) grouped[slot.floor] = [];
      grouped[slot.floor].push(slot);
    }
    ok(res, grouped);
  } catch (error) {
    next(error);
  }
};
