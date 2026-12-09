/**
 * Production bootstrap for SmartPark.
 *
 * Creates only what a fresh production database needs:
 * - the singleton ParkingSettings row
 * - one administrator from env vars
 *
 * Idempotent. Never seeds demo vehicles/sessions/payments.
 *
 * Usage (against Neon):
 *   ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='a-strong-password' ADMIN_NAME='Owner' \
 *   DATABASE_URL="postgres://..." DIRECT_URL="postgres://..." npm run prisma:seed:prod
 */
import { PrismaClient, VehicleType } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

const DEFAULT_RATES = [
  { vehicleType: VehicleType.BIKE, hourlyRate: 20, minimumCharge: 20 },
  { vehicleType: VehicleType.CAR, hourlyRate: 50, minimumCharge: 50 },
  { vehicleType: VehicleType.BUS, hourlyRate: 100, minimumCharge: 100 },
  { vehicleType: VehicleType.TRUCK, hourlyRate: 120, minimumCharge: 120 },
];

async function main() {
  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  const name = process.env.ADMIN_NAME?.trim() || "SmartPark Admin";

  if (!email || !password) {
    throw new Error("ADMIN_EMAIL and ADMIN_PASSWORD are required to bootstrap production.");
  }
  if (password.length < 12) {
    throw new Error("ADMIN_PASSWORD must be at least 12 characters.");
  }

  await prisma.parkingSettings.upsert({
    where: { id: "singleton" },
    update: {},
    create: {
      id: "singleton",
      lotName: process.env.LOT_NAME || "SmartPark Parking",
      timezone: "Asia/Kolkata",
      currency: "INR",
    },
  });

  for (const rate of DEFAULT_RATES) {
    await prisma.parkingRate.upsert({
      where: { vehicleType: rate.vehicleType },
      update: {},
      create: {
        vehicleType: rate.vehicleType,
        hourlyRate: rate.hourlyRate,
        minimumCharge: rate.minimumCharge,
        gracePeriodMinutes: 10,
        roundingPolicy: "CEIL_TO_HOUR",
      },
    });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await prisma.user.upsert({
    where: { email },
    update: { role: "ADMIN", isActive: true },
    create: { email, name, passwordHash, role: "ADMIN" },
  });

  console.log(`Production bootstrap complete. Admin: ${email}`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
