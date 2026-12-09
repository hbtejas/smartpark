import { Request, Response, NextFunction } from "express";
import { prisma } from "../config/prisma";
import { ok } from "../utils/response";
import { settingsSchema } from "../validators/schemas";

export const get = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    let settings = await prisma.parkingSettings.findUnique({ where: { id: "singleton" } });
    if (!settings) settings = await prisma.parkingSettings.create({ data: {} });
    ok(res, settings);
  } catch (error) {
    next(error);
  }
};

export const update = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = settingsSchema.update.parse(req.body);
    const settings = await prisma.parkingSettings.upsert({
      where: { id: "singleton" },
      update: data,
      create: data,
    });
    ok(res, settings);
  } catch (error) {
    next(error);
  }
};
