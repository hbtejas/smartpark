import { Request, Response, NextFunction } from "express";
import { prisma } from "../config/prisma";
import { ok } from "../utils/response";

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};
const startOfMonth = () => {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), 1);
};

export const stats = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const [
      totalSpaces,
      availableSpaces,
      occupiedSpaces,
      vehiclesToday,
      vehiclesCurrentlyParked,
      todayRevenue,
      monthlyRevenue,
    ] = await Promise.all([
      prisma.parkingSlot.count(),
      prisma.parkingSlot.count({ where: { status: "AVAILABLE" } }),
      prisma.parkingSlot.count({ where: { status: "OCCUPIED" } }),
      prisma.parkingSession.count({ where: { entryAt: { gte: startOfToday() } } }),
      prisma.parkingSession.count({ where: { status: "ACTIVE" } }),
      prisma.payment.aggregate({ where: { status: "PAID", paidAt: { gte: startOfToday() } }, _sum: { amount: true } }),
      prisma.payment.aggregate({ where: { status: "PAID", paidAt: { gte: startOfMonth() } }, _sum: { amount: true } }),
    ]);

    ok(res, {
      totalSpaces,
      availableSpaces,
      occupiedSpaces,
      vehiclesToday,
      vehiclesCurrentlyParked,
      todayRevenue: todayRevenue._sum.amount ?? 0,
      monthlyRevenue: monthlyRevenue._sum.amount ?? 0,
      occupancyPercentage: totalSpaces ? Math.round((occupiedSpaces / totalSpaces) * 100) : 0,
    });
  } catch (error) {
    next(error);
  }
};

export const revenueChart = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const period = (req.query.period as string) || "week";
    const start = new Date();
    if (period === "day") start.setHours(0, 0, 0, 0);
    else if (period === "week") start.setDate(start.getDate() - 7);
    else if (period === "month") start.setMonth(start.getMonth() - 1);
    else start.setFullYear(start.getFullYear() - 1);

    const payments = await prisma.payment.findMany({
      where: { status: "PAID", paidAt: { gte: start } },
      select: { amount: true, paidAt: true },
      orderBy: { paidAt: "asc" },
    });

    const grouped: Record<string, number> = {};
    for (const p of payments) {
      if (!p.paidAt) continue;
      const key = p.paidAt.toISOString().slice(0, 10);
      grouped[key] = (grouped[key] ?? 0) + Number(p.amount);
    }

    ok(res, Object.entries(grouped).map(([date, revenue]) => ({ date, revenue })));
  } catch (error) {
    next(error);
  }
};

export const vehicleActivity = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const days = Number(req.query.days) || 7;
    const start = new Date();
    start.setDate(start.getDate() - days);

    const sessions = await prisma.parkingSession.findMany({
      where: { OR: [{ entryAt: { gte: start } }, { exitAt: { gte: start } }] },
      select: { entryAt: true, exitAt: true },
    });

    const entries: Record<string, number> = {};
    const exits: Record<string, number> = {};
    for (const s of sessions) {
      if (s.entryAt >= start) {
        const k = s.entryAt.toISOString().slice(0, 10);
        entries[k] = (entries[k] ?? 0) + 1;
      }
      if (s.exitAt && s.exitAt >= start) {
        const k = s.exitAt.toISOString().slice(0, 10);
        exits[k] = (exits[k] ?? 0) + 1;
      }
    }
    const keys = Array.from(new Set([...Object.keys(entries), ...Object.keys(exits)])).sort();
    ok(res, keys.map((date) => ({ date, entries: entries[date] ?? 0, exits: exits[date] ?? 0 })));
  } catch (error) {
    next(error);
  }
};

export const occupancyChart = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const rows = await prisma.parkingSlot.groupBy({ by: ["vehicleType"], _count: { _all: true } });
    const occupied = await prisma.parkingSlot.groupBy({
      by: ["vehicleType"],
      where: { status: "OCCUPIED" },
      _count: { _all: true },
    });
    const occMap = new Map(occupied.map((o) => [o.vehicleType, o._count._all]));
    ok(res, rows.map((r) => ({ vehicleType: r.vehicleType, total: r._count._all, occupied: occMap.get(r.vehicleType) ?? 0 })));
  } catch (error) {
    next(error);
  }
};

export const recentActivity = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const logs = await prisma.activityLog.findMany({
      take: 20,
      orderBy: { createdAt: "desc" },
      include: { user: { select: { name: true } } },
    });
    ok(res, logs);
  } catch (error) {
    next(error);
  }
};

export const recentEntries = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const sessions = await prisma.parkingSession.findMany({
      take: 10,
      orderBy: { entryAt: "desc" },
      include: { vehicle: true, slot: true, payment: true },
    });
    ok(res, sessions);
  } catch (error) {
    next(error);
  }
};
