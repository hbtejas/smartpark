import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { VehicleType, Prisma } from "@prisma/client";
import { prisma } from "../config/prisma";
import { ok, parsePagination, paginationMeta } from "../utils/response";
import { BadRequest, NotFound, Conflict } from "../errors/AppError";
import { vehicleSchema } from "../validators/schemas";

const createSchema = vehicleSchema.create;
const updateSchema = vehicleSchema.update;
const paramSchema = vehicleSchema.idParam;

export const getAll = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { search, type } = req.query as { search?: string; type?: string };
    const { skip, take, page, pageSize } = parsePagination(req.query, 10);
    const where: Prisma.VehicleWhereInput = {
      AND: [
        search ? { registrationNumber: { contains: search, mode: "insensitive" as const } } : {},
        type ? { type: type as VehicleType } : {},
      ],
    };

    const [vehicles, total] = await Promise.all([
      prisma.vehicle.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: "desc" },
      }),
      prisma.vehicle.count({ where }),
    ]);

    ok(res, vehicles, paginationMeta(page, pageSize, total));
  } catch (error) {
    next(error);
  }
};

export const getById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = paramSchema.parse(req.params);
    const vehicle = await prisma.vehicle.findUnique({
      where: { id },
      include: {
        sessions: {
          orderBy: { entryAt: "desc" },
          take: 5,
        },
      },
    });
    if (!vehicle) throw NotFound("Vehicle not found");
    ok(res, vehicle);
  } catch (error) {
    next(error);
  }
};

export const create = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = createSchema.parse(req.body);
    const existing = await prisma.vehicle.findUnique({
      where: { registrationNumber: data.registrationNumber },
    });
    if (existing) throw Conflict("Vehicle with this registration number already exists");

    const vehicle = await prisma.vehicle.create({ data });
    ok(res, vehicle, undefined, 201);
  } catch (error) {
    next(error);
  }
};

export const update = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = paramSchema.parse(req.params);
    const updateData = updateSchema.parse(req.body);
    if (updateData.registrationNumber) {
      const existing = await prisma.vehicle.findFirst({
        where: { registrationNumber: updateData.registrationNumber, id: { not: id } },
      });
      if (existing) throw Conflict("Registration number already in use");
    }
    const vehicle = await prisma.vehicle.update({
      where: { id },
      data: updateData,
    });
    ok(res, vehicle);
  } catch (error) {
    next(error);
  }
};

export const remove = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = paramSchema.parse(req.params);
    const vehicle = await prisma.vehicle.findUnique({
      where: { id },
      include: { sessions: { select: { status: true }, take: 1 } },
    });
    if (!vehicle) throw NotFound("Vehicle not found");
    if (vehicle.sessions.length > 0) {
      throw BadRequest("Cannot delete a vehicle with parking history. Keep it for billing records.");
    }

    await prisma.vehicle.delete({ where: { id } });
    ok(res, { message: "Vehicle deleted" });
  } catch (error) {
    next(error);
  }
};

export const getHistory = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = paramSchema.parse(req.params);
    const { skip, take, page, pageSize } = parsePagination(req.query, 10);
    const [sessions, total] = await Promise.all([
      prisma.parkingSession.findMany({
        where: { vehicleId: id, status: "COMPLETED" },
        include: { slot: true, payment: true },
        orderBy: { entryAt: "desc" },
        skip,
        take,
      }),
      prisma.parkingSession.count({ where: { vehicleId: id, status: "COMPLETED" } }),
    ]);
    ok(res, sessions, paginationMeta(page, pageSize, total));
  } catch (error) {
    next(error);
  }
};
