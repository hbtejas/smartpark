import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { ok, parsePagination, paginationMeta } from "../utils/response";
import { NotFound } from "../errors/AppError";

const listQuery = z.object({
  status: z.enum(["ACTIVE", "COMPLETED"]).optional(),
  search: z.string().optional(),
  type: z.string().optional(),
  from: z.string().optional(),
  to: z.string().optional(),
});

const idParam = z.object({ id: z.string().uuid() });

export const getAll = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const q = listQuery.parse(req.query);
    const { skip, take, page, pageSize } = parsePagination(req.query, 10);

    const where = {
      AND: [
        q.status ? { status: q.status as "ACTIVE" | "COMPLETED" } : {},
        q.search ? { vehicle: { registrationNumber: { contains: q.search, mode: "insensitive" as const } } } : {},
        q.type ? { vehicle: { type: q.type as never } } : {},
        q.from || q.to
          ? {
              entryAt: {
                ...(q.from ? { gte: new Date(q.from) } : {}),
                ...(q.to ? { lte: new Date(q.to) } : {}),
              },
            }
          : {},
      ],
    };

    const [sessions, total] = await Promise.all([
      prisma.parkingSession.findMany({
        where,
        include: { vehicle: true, slot: true, payment: true },
        orderBy: { entryAt: "desc" },
        skip,
        take,
      }),
      prisma.parkingSession.count({ where }),
    ]);

    ok(res, sessions, paginationMeta(page, pageSize, total));
  } catch (error) {
    next(error);
  }
};

export const getActive = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { skip, take, page, pageSize } = parsePagination(req.query, 10);
    const where = { status: "ACTIVE" as const };
    const [sessions, total] = await Promise.all([
      prisma.parkingSession.findMany({
        where,
        include: { vehicle: true, slot: true },
        orderBy: { entryAt: "desc" },
        skip,
        take,
      }),
      prisma.parkingSession.count({ where }),
    ]);
    ok(res, sessions, paginationMeta(page, pageSize, total));
  } catch (error) {
    next(error);
  }
};

export const getById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = idParam.parse(req.params);
    const session = await prisma.parkingSession.findUnique({
      where: { id },
      include: { vehicle: true, slot: true, payment: true },
    });
    if (!session) throw NotFound("Parking session not found");
    ok(res, session);
  } catch (error) {
    next(error);
  }
};
