export class AppError extends Error {
  status: number;
  code: string;

  constructor(status: number, message: string, code = "APP_ERROR") {
    super(message);
    this.name = "AppError";
    this.status = status;
    this.code = code;
  }
}

export const BadRequest = (msg = "Invalid request") => new AppError(400, msg, "BAD_REQUEST");
export const Unauthorized = (msg = "Authentication required") => new AppError(401, msg, "UNAUTHORIZED");
export const Forbidden = (msg = "You do not have permission to perform this action") => new AppError(403, msg, "FORBIDDEN");
export const NotFound = (msg = "Resource not found") => new AppError(404, msg, "NOT_FOUND");
export const Conflict = (msg = "Resource conflict") => new AppError(409, msg, "CONFLICT");
export const Unprocessable = (msg = "Request cannot be processed") => new AppError(422, msg, "UNPROCESSABLE");
