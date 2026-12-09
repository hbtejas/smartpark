import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import app from "../src/app";
import { prisma } from "../src/config/prisma";

/**
 * Concurrency: N vehicles race for the SAME slot. Exactly one allocation must win.
 * Guaranteed by the conditional `updateMany(status: AVAILABLE)` plus the partial
 * unique index on active sessions per slot.
 */
let agent: ReturnType<typeof request.agent>;
let slotId: string;
const suffix = String(Date.now()).slice(-4);

beforeAll(async () => {
  agent = request.agent(app);
  await agent.post("/api/auth/login").send({ email: "admin@smartpark.com", password: "Password123!" });
  const slot = await agent.post("/api/parking-slots").send({
    slotNumber: `C${suffix}`,
    floor: "C",
    category: "Concurrency",
    vehicleType: "BUS",
    status: "AVAILABLE",
  });
  expect(slot.status).toBe(201);
  slotId = slot.body.data.id;
});

afterAll(async () => {
  await prisma.payment.deleteMany({ where: { session: { slotId } } });
  await prisma.parkingSession.deleteMany({ where: { slotId } });
  await prisma.vehicle.deleteMany({ where: { registrationNumber: { startsWith: `KA99CC${suffix}` } } });
  await prisma.parkingSlot.deleteMany({ where: { id: slotId } });
  await prisma.$disconnect();
});

describe("concurrent slot allocation", () => {
  it("allows exactly one of many simultaneous entries to take the last slot", async () => {
    const attempts = Array.from({ length: 6 }).map((_, i) =>
      agent.post("/api/parking-sessions/entry").send({
        registrationNumber: `KA99CC${suffix}${i}`,
        vehicleType: "BUS",
        ownerName: `Racer ${i}`,
        ownerPhone: `98765000${10 + i}`,
        slotId,
      })
    );

    const results = await Promise.all(attempts);
    const created = results.filter((r) => r.status === 201);
    const conflicts = results.filter((r) => r.status === 409);

    expect(created).toHaveLength(1);
    expect(conflicts).toHaveLength(5);

    const active = await prisma.parkingSession.count({ where: { slotId, status: "ACTIVE" } });
    expect(active).toBe(1);
  });
});
