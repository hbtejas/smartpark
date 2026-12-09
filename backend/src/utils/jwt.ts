import jwt, { SignOptions } from "jsonwebtoken";
import { env } from "../config/env";
import type { Role } from "@prisma/client";

export interface TokenPayload {
  sub: string;
  email: string;
  role: Role;
  type: "access" | "refresh";
}

export function signAccessToken(user: { id: string; email: string; role: Role }): string {
  const options: SignOptions = {
    subject: user.id,
    expiresIn: env.accessTokenTtl as any,
  };
  return jwt.sign(
    { email: user.email, role: user.role, type: "access" },
    env.jwtAccessSecret,
    options
  );
}

export function signRefreshToken(user: { id: string; email: string; role: Role }): string {
  const options: SignOptions = {
    subject: user.id,
    expiresIn: env.refreshTokenTtl as any,
  };
  return jwt.sign(
    { email: user.email, role: user.role, type: "refresh" },
    env.jwtRefreshSecret,
    options
  );
}

export function verifyAccessToken(token: string): TokenPayload | null {
  try {
    const decoded = jwt.verify(token, env.jwtAccessSecret) as jwt.JwtPayload;
    if (decoded.type !== "access") return null;
    return {
      sub: String(decoded.sub),
      email: String(decoded.email),
      role: decoded.role as Role,
      type: "access",
    };
  } catch {
    return null;
  }
}

export function verifyRefreshToken(token: string): TokenPayload | null {
  try {
    const decoded = jwt.verify(token, env.jwtRefreshSecret) as jwt.JwtPayload;
    if (decoded.type !== "refresh") return null;
    return {
      sub: String(decoded.sub),
      email: String(decoded.email),
      role: decoded.role as Role,
      type: "refresh",
    };
  } catch {
    return null;
  }
}
