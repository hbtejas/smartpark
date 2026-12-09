import { Request, Response, NextFunction } from "express";
import bcrypt from "bcryptjs";
import { z } from "zod";
import { prisma } from "../config/prisma";
import { signAccessToken, signRefreshToken, verifyRefreshToken } from "../utils/jwt";
import { ok } from "../utils/response";
import { BadRequest, Unauthorized, NotFound } from "../errors/AppError";
import { setRefreshTokenCookie, setAccessTokenCookie, clearAuthCookies } from "../middleware/auth";

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const login = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const { email, password } = loginSchema.parse(req.body);
    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) throw Unauthorized("Invalid email or password");
    if (!user.isActive) throw Unauthorized("Account is disabled");

    const valid = await bcrypt.compare(password, user.passwordHash);
    if (!valid) throw Unauthorized("Invalid email or password");

    await prisma.user.update({
      where: { id: user.id },
      data: { lastLoginAt: new Date() },
    });

    const accessToken = signAccessToken(user);
    const refreshToken = signRefreshToken(user);

    setRefreshTokenCookie(res, refreshToken);
    setAccessTokenCookie(res, accessToken);

    ok(res, { id: user.id, name: user.name, email: user.email, role: user.role });
  } catch (error) {
    next(error);
  }
};

export const refresh = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const token = req.cookies.refresh_token;
    if (!token) throw Unauthorized("Missing refresh token");

    const payload = verifyRefreshToken(token);
    if (!payload) throw Unauthorized("Invalid refresh token");

    const user = await prisma.user.findUnique({ where: { id: payload.sub } });
    if (!user || !user.isActive) throw Unauthorized("User not found or inactive");

    const newAccess = signAccessToken(user);
    const newRefresh = signRefreshToken(user);

    setRefreshTokenCookie(res, newRefresh);
    setAccessTokenCookie(res, newAccess);

    ok(res, { id: user.id, name: user.name, email: user.email, role: user.role });
  } catch (error) {
    next(error);
  }
};

export const me = async (req: Request, res: Response, next: NextFunction) => {
  try {
    const user = await prisma.user.findUnique({ where: { id: req.user?.sub } });
    if (!user || !user.isActive) throw NotFound("User not found");
    ok(res, { id: user.id, name: user.name, email: user.email, role: user.role });
  } catch (error) {
    next(error);
  }
};

export const logout = async (_req: Request, res: Response) => {
  clearAuthCookies(res);
  ok(res, { message: "Logged out" });
};
