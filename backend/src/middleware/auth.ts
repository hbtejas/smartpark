import { Request, Response, NextFunction } from "express";
import { env } from "../config/env";
import { verifyAccessToken, verifyRefreshToken } from "../utils/jwt";
import { Unauthorized, Forbidden } from "../errors/AppError";

declare global {
  namespace Express {
    interface Request {
      user?: { sub: string; email: string; role: "ADMIN" | "STAFF" };
    }
  }
}

export const requireAuth = (req: Request, _res: Response, next: NextFunction): void => {
  const token =
    (req.cookies?.access_token as string | undefined) ??
    req.headers.authorization?.replace("Bearer ", "");
  if (!token) throw Unauthorized();

  const payload = verifyAccessToken(token);
  if (!payload) throw Unauthorized("Invalid or expired session");

  req.user = { sub: payload.sub, email: payload.email, role: payload.role };
  next();
};

export const requireRole = (...roles: Array<"ADMIN" | "STAFF">) =>
  (req: Request, _res: Response, next: NextFunction): void => {
    if (!req.user) return next(Unauthorized());
    if (!roles.includes(req.user.role)) return next(Forbidden());
    next();
  };

export const adminOnly = requireRole("ADMIN");

/**
 * Cookie flags are environment-driven:
 * - dev: SameSite=Lax over http (frontend and API share a site via the Vite proxy)
 * - prod: SameSite=None + Secure so the browser sends cookies across
 *   Vercel -> Render (different sites). Requires HTTPS.
 */
const cookieBase = () => ({
  httpOnly: true,
  secure: env.isProd,
  sameSite: (env.isProd ? "none" : "lax") as "none" | "lax",
});

export function setRefreshTokenCookie(res: Response, token: string): void {
  res.cookie("refresh_token", token, {
    ...cookieBase(),
    path: "/api/auth",
    maxAge: 7 * 24 * 60 * 60 * 1000,
  });
}

export function setAccessTokenCookie(res: Response, token: string): void {
  res.cookie("access_token", token, {
    ...cookieBase(),
    path: "/",
    maxAge: 15 * 60 * 1000,
  });
}

export function clearAuthCookies(res: Response): void {
  res.clearCookie("access_token", { path: "/" });
  res.clearCookie("refresh_token", { path: "/api/auth" });
}

// Kept for tests that need to mint a refresh token directly.
export { verifyRefreshToken };
