import { Request, Response, NextFunction } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { ok, parsePagination, paginationMeta } from "../utils/response";
import { BadRequest, NotFound, Forbidden, Conflict } from "../errors/AppError";
import { userSchema } from "../validators/schemas";

const paramSchema = z.object({ id: z.string().uuid() });
const resetSchema = z.object({ newPassword: z.string().min(6) });

const sanitize = (user: { passwordHash: string } & Record<string, unknown>) => {
  const { passwordHash, ...safe } = user;
  void passwordHash;
  return safe;
};

export const getAll = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { skip, take, page, pageSize } = parsePagination(req.query, 10);
    const [users, total] = await Promise.all([
      prisma.user.findMany({ skip, take, orderBy: { createdAt: "desc" } }),
      prisma.user.count(),
    ]);
    ok(res, users.map(sanitize), paginationMeta(page, pageSize, total));
  } catch (error) {
    next(error);
  }
};

export const getById = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = paramSchema.parse(req.params);
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw NotFound("User not found");
    ok(res, sanitize(user));
  } catch (error) {
    next(error);
  }
};

export const create = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const data = userSchema.create.parse(req.body);
    const existing = await prisma.user.findUnique({ where: { email: data.email } });
    if (existing) throw Conflict("User with this email already exists");

    const passwordHash = await bcrypt.hash(data.password, 10);
    const user = await prisma.user.create({
      data: {
        name: data.name,
        email: data.email,
        role: data.role,
        passwordHash,
      },
    });
    ok(res, sanitize(user), undefined, 201);
  } catch (error) {
    next(error);
  }
};

export const update = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = paramSchema.parse(req.params);
    const data = userSchema.update.parse(req.body);
    if (data.email) {
      const existing = await prisma.user.findFirst({ where: { email: data.email, id: { not: id } } });
      if (existing) throw Conflict("Email already taken");
    }

    const target = await prisma.user.findUnique({ where: { id } });
    if (!target) throw NotFound("User not found");

    // Guard the last active administrator from being locked out.
    const demotesSelf = req.user?.sub === id && (data.role === "STAFF" || data.isActive === false);
    const demotesAdmin = target.role === "ADMIN" && (data.role === "STAFF" || data.isActive === false);
    if (demotesSelf || demotesAdmin) {
      const activeAdmins = await prisma.user.count({ where: { role: "ADMIN", isActive: true } });
      if (activeAdmins <= 1) throw BadRequest("At least one active administrator must remain");
    }

    const user = await prisma.user.update({ where: { id }, data });
    ok(res, sanitize(user));
  } catch (error) {
    next(error);
  }
};

export const resetPassword = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = paramSchema.parse(req.params);
    const { newPassword } = resetSchema.parse(req.body);
    if (req.user?.role !== "ADMIN" && req.user?.sub !== id) {
      throw Forbidden("You can only reset your own password");
    }
    const passwordHash = await bcrypt.hash(newPassword, 10);
    await prisma.user.update({ where: { id }, data: { passwordHash } });
    ok(res, { message: "Password updated" });
  } catch (error) {
    next(error);
  }
};

export const remove = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { id } = paramSchema.parse(req.params);
    if (req.user?.sub === id) throw BadRequest("You cannot delete your own account");
    await prisma.user.delete({ where: { id } });
    ok(res, { message: "User deleted" });
  } catch (error) {
    next(error);
  }
};
