import { Request, Response, NextFunction } from "express";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { ok, parsePagination, paginationMeta } from "../utils/response";
import { NotFound, BadRequest, Forbidden } from "../errors/AppError";
import { paymentSchema } from "../validators/schemas";

const paramSchema = z.object({ id: z.string().uuid() });

export const getAll = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { status, method, from, to, search } = req.query;
    const { skip, take, page, pageSize } = parsePagination(req.query, 10);
    const filters: object[] = [];
    if (status) filters.push({ status: String(status) });
    if (method) filters.push({ method: String(method) });
    if (from || to) {
      filters.push({
        paidAt: {
          ...(from ? { gte: new Date(String(from)) } : {}),
          ...(to ? { lte: new Date(String(to)) } : {}),
        },
      });
    }
    if (search) {
      filters.push({
        OR: [
          { session: { vehicle: { registrationNumber: { contains: String(search), mode: "insensitive" } } } },
          { transactionRef: { contains: String(search), mode: "insensitive" } },
        ],
      });
    }
    const where = filters.length ? { AND: filters } : {};

    const [payments, total] = await Promise.all([
      prisma.payment.findMany({
        where,
        include: { session: { include: { vehicle: true } } },
        orderBy: { paidAt: "desc" },
        skip,
        take,
      }),
      prisma.payment.count({ where }),
    ]);
    ok(res, payments, paginationMeta(page, pageSize, total));
  } catch (error) {
    next(error);
  }
};

export const getById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = paramSchema.parse(req.params);
    const payment = await prisma.payment.findUnique({
      where: { id },
      include: { session: { include: { vehicle: true, slot: true } } },
    });
    if (!payment) throw NotFound("Payment not found");
    ok(res, payment);
  } catch (error) {
    next(error);
  }
};

export const create = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = paymentSchema.create.parse(req.body);
    if (req.user?.role !== "ADMIN") throw Forbidden("Only admin can create payments manually");

    const session = await prisma.parkingSession.findUnique({
      where: { id: data.sessionId },
      include: { payment: true },
    });
    if (!session) throw NotFound("Session not found");
    if (session.payment) throw BadRequest("Session already has a payment");

    const payment = await prisma.payment.create({
      data: {
        sessionId: data.sessionId,
        amount: data.amount,
        method: data.method,
        status: "PAID",
        transactionRef: data.transactionRef ?? null,
        paidAt: new Date(),
      },
    });
    ok(res, payment, undefined, 201);
  } catch (error) {
    next(error);
  }
};

export const updateStatus = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = paramSchema.parse(req.params);
    const update = paymentSchema.updateStatus.parse(req.body);
    const payment = await prisma.payment.update({
      where: { id },
      data: {
        status: update.status,
        transactionRef: update.transactionRef,
        ...(update.status === "PAID" ? { paidAt: new Date() } : {}),
      },
    });
    ok(res, payment);
  } catch (error) {
    next(error);
  }
};

export const downloadCsv = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { from, to } = req.query;
    const paidFilter: object = {
      ...(from || to
        ? {
            paidAt: {
              ...(from ? { gte: new Date(String(from)) } : {}),
              ...(to ? { lte: new Date(String(to)) } : {}),
            },
          }
        : {}),
    };
    const payments = await prisma.payment.findMany({
      where: { status: "PAID", ...paidFilter },
      include: { session: { include: { vehicle: true } } },
      orderBy: { paidAt: "desc" },
    });

    const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
    const header = "id,amount,method,status,transactionRef,paidAt,registrationNumber";
    const rows = payments.map((p) =>
      [p.id, p.amount, p.method, p.status, p.transactionRef ?? "", p.paidAt?.toISOString() ?? "", p.session?.vehicle?.registrationNumber ?? ""].map(esc).join(",")
    );
    res.setHeader("Content-Type", "text/csv");
    res.setHeader("Content-Disposition", "attachment; filename=payments.csv");
    res.send([header, ...rows].join("\n"));
  } catch (error) {
    next(error);
  }
};
