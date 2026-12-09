import type { NextFunction, Request, Response } from "express";
import { ZodError } from "zod";
import { Prisma } from "@prisma/client";
import { AppError } from "./AppError";
import { env } from "../config/env";

export interface ApiErrorBody {
  success: false;
  error: { message: string; code: string; details?: unknown };
}

export function notFoundHandler(_req: Request, res: Response): void {
  res.status(404).json({ success: false, error: { message: "Endpoint not found", code: "NOT_FOUND" } });
}

export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction): void {
  if (err instanceof AppError) {
    res.status(err.status).json({ success: false, error: { message: err.message, code: err.code } });
    return;
  }

  if (err instanceof ZodError) {
    const details = err.errors.map((e) => ({ path: e.path.join("."), message: e.message }));
    const first = err.errors[0];
    const field = first && first.path.length ? `${first.path.join(".")}: ` : "";
    res.status(400).json({
      success: false,
      error: {
        message: first ? `${field}${first.message}` : "Validation failed",
        code: "VALIDATION_ERROR",
        details,
      },
    });
    return;
  }

  // Malformed JSON from body-parser is a client error, not a server error.
  if (
    err instanceof SyntaxError &&
    (err as { type?: string }).type === "entity.parse.failed"
  ) {
    res.status(400).json({ success: false, error: { message: "Malformed JSON body", code: "INVALID_JSON" } });
    return;
  }

  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      res.status(409).json({
        success: false,
        error: { message: "A record with this value already exists", code: "UNIQUE_CONSTRAINT" },
      });
      return;
    }
    if (err.code === "P2025") {
      res.status(404).json({ success: false, error: { message: "Record not found", code: "NOT_FOUND" } });
      return;
    }
    if (err.code === "P2003") {
      res.status(409).json({
        success: false,
        error: {
          message: "This record is still referenced by other data and cannot be changed.",
          code: "FOREIGN_KEY_CONSTRAINT",
        },
      });
      return;
    }
    if (err.code === "P2000") {
      res.status(400).json({
        success: false,
        error: { message: "A value is too long for its field", code: "VALUE_TOO_LONG" },
      });
      return;
    }
  }

  // Log full details server-side only; never leak internals to the client.
  console.error("[Unhandled error]", err);
  res.status(500).json({
    success: false,
    error: {
      message: env.isProd ? "An unexpected error occurred" : "An unexpected error occurred",
      code: "INTERNAL_ERROR",
    },
  });
}
