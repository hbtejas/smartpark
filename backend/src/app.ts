import express from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import swaggerUi from "swagger-ui-express";
import { requestLogger } from "./middleware/logger";
import { errorHandler, notFoundHandler } from "./errors/handler";
import { apiLimiter, authLimiter } from "./middleware/rateLimit";
import authRoutes from "./routes/auth.routes";
import vehicleRoutes from "./routes/vehicle.routes";
import slotRoutes from "./routes/slot.routes";
import sessionRoutes from "./routes/session.routes";
import paymentRoutes from "./routes/payment.routes";
import rateRoutes from "./routes/rate.routes";
import userRoutes from "./routes/user.routes";
import settingsRoutes from "./routes/settings.routes";
import dashboardRoutes from "./routes/dashboard.routes";
import reportRoutes from "./routes/report.routes";

const app = express();

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(cors({ origin: process.env.FRONTEND_URL || "http://localhost:5173", credentials: true }));
app.use(helmet());
if (process.env.NODE_ENV === "production") {
  app.use(apiLimiter);
  app.use("/api/auth", authLimiter);
}
app.use(requestLogger);

// Health check
app.get("/health", (_req, res) => res.json({ status: "ok" }));

// API documentation. Loaded defensively so a packaging issue with the spec
// asset can never take down the whole function at startup.
try {
  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const openapi = require("./swagger/openapi.json");
  app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(openapi));
} catch (error) {
  console.error("[SmartPark] API docs unavailable:", error);
  app.get("/api/docs", (_req, res) =>
    res.status(503).json({ success: false, error: { message: "API docs are unavailable" } })
  );
}

// API Routes
app.use("/api/auth", authRoutes);
app.use("/api/vehicles", vehicleRoutes);
app.use("/api/parking-slots", slotRoutes);
app.use("/api/parking-sessions", sessionRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/rates", rateRoutes);
app.use("/api/users", userRoutes);
app.use("/api/settings", settingsRoutes);
app.use("/api/dashboard", dashboardRoutes);
app.use("/api/reports", reportRoutes);

// 404
app.use(notFoundHandler);
// Error handling
app.use(errorHandler);

export default app;
