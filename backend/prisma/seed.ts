/* eslint-disable no-console */
import { PrismaClient, VehicleType, SlotStatus } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

function daysAgo(days: number, hour = 9): Date {
  const d = new Date();
  d.setDate(d.getDate() - days);
  d.setHours(hour, 0, 0, 0);
  return d;
}

async function main() {
  console.log("Seeding SmartPark development data...");

  const passwordHash = await bcrypt.hash("Password123!", 10);

  await prisma.user.upsert({
    where: { email: "admin@smartpark.com" },
    update: { name: "Tejas" },
    create: {
      name: "Tejas",
      email: "admin@smartpark.com",
      passwordHash,
      role: "ADMIN",
    },
  });
  await prisma.user.upsert({
    where: { email: "staff@smartpark.com" },
    update: { name: "Tejas H B" },
    create: {
      name: "Tejas H B",
      email: "staff@smartpark.com",
      passwordHash,
      role: "STAFF",
    },
  });

  await prisma.parkingSettings.upsert({
    where: { id: "singleton" },
    update: {},
    create: {
      id: "singleton",
      lotName: "SmartPark Central Parking",
      address: "12 MG Road, Bengaluru, Karnataka 560001",
      contactEmail: "ops@smartpark.com",
      contactPhone: "+91 80 4000 1234",
      totalFloors: 2,
      receiptFooter: "Thank you for parking with SmartPark!",
    },
  });

  const rates = [
    { vehicleType: VehicleType.BIKE, hourlyRate: 20, minimumCharge: 20, gracePeriodMinutes: 10, maxDailyCharge: 150 },
    { vehicleType: VehicleType.CAR, hourlyRate: 50, minimumCharge: 50, gracePeriodMinutes: 10, maxDailyCharge: 400 },
    { vehicleType: VehicleType.BUS, hourlyRate: 100, minimumCharge: 100, gracePeriodMinutes: 10, maxDailyCharge: 900 },
    { vehicleType: VehicleType.TRUCK, hourlyRate: 120, minimumCharge: 120, gracePeriodMinutes: 10, maxDailyCharge: 1000 },
  ];
  for (const r of rates) {
    await prisma.parkingRate.upsert({
      where: { vehicleType: r.vehicleType },
      update: {},
      create: { ...r, maxDailyCharge: r.maxDailyCharge ?? null },
    });
  }

  const slotCount = await prisma.parkingSlot.count();
  if (slotCount === 0) {
    const types: VehicleType[] = [VehicleType.CAR, VehicleType.BIKE, VehicleType.BUS, VehicleType.TRUCK];
    const slots: {
      slotNumber: string;
      floor: string;
      category: string;
      vehicleType: VehicleType;
      status: SlotStatus;
    }[] = [];
    for (const floor of ["G", "1"]) {
      for (let i = 1; i <= 20; i++) {
        const type = types[i % 4];
        slots.push({
          slotNumber: `${floor}${String(i).padStart(2, "0")}`,
          floor,
          category: type === VehicleType.CAR ? "Standard" : type.charAt(0) + type.slice(1).toLowerCase(),
          vehicleType: type,
          status: SlotStatus.AVAILABLE,
        });
      }
    }
    // A few special statuses for demonstration.
    slots[3].status = SlotStatus.MAINTENANCE;
    slots[7].status = SlotStatus.RESERVED;
    slots[23].status = SlotStatus.MAINTENANCE;
    await prisma.parkingSlot.createMany({ data: slots });
  }

  const vehicleCount = await prisma.vehicle.count();
  if (vehicleCount === 0) {
    const vehicles = [
      { registrationNumber: "KA01AB1234", type: VehicleType.CAR, ownerName: "Rohan Mehta", ownerPhone: "9876543210", description: "Silver sedan" },
      { registrationNumber: "KA02CD5678", type: VehicleType.CAR, ownerName: "Sneha Iyer", ownerPhone: "9876500011", description: "Blue hatchback" },
      { registrationNumber: "KA03EF9012", type: VehicleType.BIKE, ownerName: "Vikram Rao", ownerPhone: "9812345678", description: "Black motorcycle" },
      { registrationNumber: "KA04GH3456", type: VehicleType.BIKE, ownerName: "Ananya Das", ownerPhone: "9898989898", description: "Red scooter" },
      { registrationNumber: "KA05JK7890", type: VehicleType.BUS, ownerName: "City Travels", ownerPhone: "9440011223", description: "42-seat coach" },
      { registrationNumber: "KA06LM2345", type: VehicleType.TRUCK, ownerName: "Gupta Logistics", ownerPhone: "9333444555", description: "Container truck" },
      { registrationNumber: "KA07NP6789", type: VehicleType.CAR, ownerName: "Kavya Nair", ownerPhone: "9765432109", description: "White SUV" },
      { registrationNumber: "KA08QR0123", type: VehicleType.CAR, ownerName: "Dev Kapoor", ownerPhone: "9654321098", description: "Grey coupe" },
    ];
    for (const v of vehicles) {
      await prisma.vehicle.create({ data: v });
    }
  }

  // Historical completed sessions with payments (spread over the last 30 days).
  const historyCount = await prisma.parkingSession.count({ where: { status: "COMPLETED" } });
  if (historyCount === 0) {
    const vehicles = await prisma.vehicle.findMany();
    const slots = await prisma.parkingSlot.findMany({
      where: { status: "AVAILABLE" },
      take: 12,
    });
    const rateRows = await prisma.parkingRate.findMany();
    const rateFor = (t: VehicleType) => rateRows.find((r) => r.vehicleType === t)!;

    let slotIdx = 0;
    for (let day = 1; day <= 14; day++) {
      const sessionsToday = 1 + (day % 3);
      for (let s = 0; s < sessionsToday; s++) {
        const vehicle = vehicles[(day + s) % vehicles.length];
        const slot = slots[slotIdx++ % slots.length];
        const rate = rateFor(vehicle.type);
        const entryAt = daysAgo(day, 8 + s * 2);
        const hours = 1 + ((day + s) % 5);
        const exitAt = new Date(entryAt.getTime() + hours * 60 * 60 * 1000);
        const hourly = Number(rate.hourlyRate);
        const fee = (hourly * hours).toFixed(2);
        const session = await prisma.parkingSession.create({
          data: {
            vehicleId: vehicle.id,
            slotId: slot.id,
            entryAt,
            exitAt,
            durationMinutes: hours * 60,
            appliedHourlyRate: rate.hourlyRate,
            minimumCharge: rate.minimumCharge,
            totalFee: fee,
            status: "COMPLETED",
          },
        });
        await prisma.payment.create({
          data: {
            sessionId: session.id,
            amount: fee,
            method: s % 2 === 0 ? "CASH" : "UPI",
            status: "PAID",
            transactionRef: `SEED-${session.id.slice(0, 8)}`,
            paidAt: exitAt,
          },
        });
      }
    }
  }

  console.log("Seed complete. Admin: admin@smartpark.com / Password123!  Staff: staff@smartpark.com / Password123!");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
