import { Request, Response, NextFunction } from "express";
import { prisma } from "../config/prisma";
import { ok } from "../utils/response";

export const dailyVehicleReport = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const date = req.query.date ? new Date(String(req.query.date)) : new Date();
    const start = new Date(date);
    start.setHours(0, 0, 0, 0);
    const end = new Date(date);
    end.setHours(23, 59, 59, 999);

    const entries = await prisma.parkingSession.findMany({
      where: { entryAt: { gte: start, lte: end } },
      include: { vehicle: true, slot: true, payment: true },
      orderBy: { entryAt: "asc" },
    });
    ok(res, entries);
  } catch (error) {
    next(error);
  }
};

export const monthlyReport = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const now = req.query.month ? new Date(String(req.query.month)) : new Date();
    const start = new Date(now.getFullYear(), now.getMonth(), 1);
    const end = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

    const sessions = await prisma.parkingSession.findMany({
      where: { entryAt: { gte: start, lte: end } },
      include: { vehicle: true, slot: true, payment: true },
      orderBy: { entryAt: "asc" },
    });

    const revenue = sessions.reduce((sum, s) => sum + Number(s.totalFee ?? 0), 0);
    ok(res, {
      month: `${start.getFullYear()}-${String(start.getMonth() + 1).padStart(2, "0")}`,
      totalSessions: sessions.length,
      totalRevenue: revenue,
      sessions,
    });
  } catch (error) {
    next(error);
  }
};

export const revenueReport = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const to = req.query.to ? new Date(String(req.query.to)) : new Date();
    const from = req.query.from ? new Date(String(req.query.from)) : new Date(to.getTime() - 30 * 86400000);

    const payments = await prisma.payment.findMany({
      where: { status: "PAID", paidAt: { gte: from, lte: to } },
      include: { session: { include: { vehicle: true } } },
      orderBy: { paidAt: "desc" },
    });

    const grouped: Record<string, { revenue: number; count: number }> = {};
    for (const p of payments) {
      if (!p.paidAt) continue;
      const k = p.paidAt.toISOString().slice(0, 10);
      grouped[k] = { revenue: (grouped[k]?.revenue ?? 0) + Number(p.amount), count: (grouped[k]?.count ?? 0) + 1 };
    }
    ok(res, Object.entries(grouped).map(([date, v]) => ({ date, ...v })).sort((a, b) => a.date.localeCompare(b.date)));
  } catch (error) {
    next(error);
  }
};

export const occupancyReport = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const slots = await prisma.parkingSlot.findMany({
      include: { sessions: { where: { status: "COMPLETED" }, select: { durationMinutes: true } } },
    });
    ok(res, slots.map((s) => ({
      slotId: s.id,
      slotNumber: s.slotNumber,
      floor: s.floor,
      vehicleType: s.vehicleType,
      status: s.status,
      completedSessions: s.sessions.length,
      totalMinutes: s.sessions.reduce((sum, x) => sum + (x.durationMinutes ?? 0), 0),
    })));
  } catch (error) {
    next(error);
  }
};

export const vehicleTypeReport = async (_req: Request, res: Response, next: NextFunction) => {
  try {
    const rows = await prisma.parkingSession.groupBy({
      by: ["status"],
      _count: { _all: true },
    });
    const byType = await prisma.vehicle.groupBy({ by: ["type"], _count: { _all: true } });
    ok(res, { sessions: rows.map((r) => ({ status: r.status, count: r._count._all })), vehicles: byType.map((v) => ({ type: v.type, count: v._count._all })) });
  } catch (error) {
    next(error);
  }
};
