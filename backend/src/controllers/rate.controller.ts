import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { ok } from "../utils/response";
import { NotFound, Conflict } from "../errors/AppError";
import { rateSchema } from "../validators/schemas";

const paramSchema = z.object({ id: z.string().uuid() });

export const getAll = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const rates = await prisma.parkingRate.findMany({ orderBy: { vehicleType: "asc" } });
    ok(res, rates);
  } catch (error) {
    next(error);
  }
};

export const getByType = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { vehicleType } = req.params;
    const rate = await prisma.parkingRate.findUnique({ where: { vehicleType: vehicleType as never } });
    if (!rate) throw NotFound(`Rate for ${vehicleType} not found`);
    ok(res, rate);
  } catch (error) {
    next(error);
  }
};

export const create = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = rateSchema.create.parse(req.body);
    const existing = await prisma.parkingRate.findUnique({ where: { vehicleType: data.vehicleType } });
    if (existing) throw Conflict(`Rate for ${data.vehicleType} already exists`);

    const rate = await prisma.parkingRate.create({
      data: {
        vehicleType: data.vehicleType,
        hourlyRate: data.hourlyRate,
        minimumCharge: data.minimumCharge,
        gracePeriodMinutes: data.gracePeriodMinutes,
        maxDailyCharge: data.maxDailyCharge ?? null,
        roundingPolicy: data.roundingPolicy,
      },
    });
    ok(res, rate, undefined, 201);
  } catch (error) {
    next(error);
  }
};

export const update = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = paramSchema.parse(req.params);
    const data = rateSchema.update.parse(req.body);
    const rate = await prisma.parkingRate.update({
      where: { id },
      data: {
        ...data,
        maxDailyCharge: data.maxDailyCharge === undefined ? undefined : (data.maxDailyCharge ?? null),
      },
    });
    ok(res, rate);
  } catch (error) {
    next(error);
  }
};

export const remove = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = paramSchema.parse(req.params);
    await prisma.parkingRate.delete({ where: { id } });
    ok(res, { message: "Rate deleted" });
  } catch (error) {
    next(error);
  }
};
