import { describe, it, expect, beforeAll, afterAll } from "vitest";
import request from "supertest";
import app from "../src/app";
import { prisma } from "../src/config/prisma";

let agent: ReturnType<typeof request.agent>;
let slotId: string;
const reg = `KA01AB${String(Date.now()).slice(-4)}`;
const createdVehicleIds: string[] = [];

beforeAll(async () => {
  agent = request.agent(app);
  await agent.post("/api/auth/login").send({ email: "admin@smartpark.com", password: "Password123!" });
  const slot = await agent.post("/api/parking-slots").send({
    slotNumber: `T${String(Date.now()).slice(-4)}`,
    floor: "T",
    category: "Test",
    vehicleType: "TRUCK",
    status: "AVAILABLE",
  });
  expect(slot.status).toBe(201);
  slotId = slot.body.data.id;
});

afterAll(async () => {
  await prisma.payment.deleteMany({ where: { session: { vehicleId: { in: createdVehicleIds } } } });
  await prisma.parkingSession.deleteMany({ where: { vehicleId: { in: createdVehicleIds } } });
  await prisma.vehicle.deleteMany({ where: { id: { in: createdVehicleIds } } });
  if (slotId) await prisma.parkingSlot.deleteMany({ where: { id: slotId } });
  await prisma.$disconnect();
});

describe("vehicle entry and exit", () => {
  it("checks a vehicle in, generating a server-side entry timestamp", async () => {
    const res = await agent.post("/api/parking-sessions/entry").send({
      registrationNumber: reg,
      vehicleType: "TRUCK",
      ownerName: "Integration Test",
      ownerPhone: "9876500000",
    });
    expect(res.status).toBe(201);
    expect(res.body.data.status).toBe("ACTIVE");
    expect(res.body.data.entryAt).toBeTruthy();
    createdVehicleIds.push(res.body.data.vehicleId);
  });

  it("rejects a duplicate active session for the same vehicle", async () => {
    const res = await agent.post("/api/parking-sessions/entry").send({
      registrationNumber: reg,
      vehicleType: "TRUCK",
    });
    expect(res.status).toBe(409);
  });

  it("rejects entry when no compatible slot is available", async () => {
    // Occupy every remaining TRUCK slot so the lot is full for this type.
    await prisma.parkingSlot.updateMany({ where: { vehicleType: "TRUCK", status: "AVAILABLE" }, data: { status: "MAINTENANCE" } });
    const res = await agent.post("/api/parking-sessions/entry").send({
      registrationNumber: `KA02CD${String(Date.now()).slice(-4)}`,
      vehicleType: "TRUCK",
      ownerName: "No Slot",
      ownerPhone: "9876500001",
    });
    expect(res.status).toBe(409);
    await prisma.parkingSlot.updateMany({ where: { vehicleType: "TRUCK", status: "MAINTENANCE", floor: { not: "T" } }, data: { status: "AVAILABLE" } });
  });

  it("processes exit, records a payment and releases the slot", async () => {
    const active = await agent.get("/api/parking-sessions/active");
    const session = active.body.data.find((s: any) => s.vehicle.registrationNumber === reg);
    expect(session).toBeTruthy();

    const res = await agent.post(`/api/parking-sessions/${session.id}/exit`).send({ paymentMethod: "CASH" });
    expect(res.status).toBe(200);
    expect(res.body.data.session.status).toBe("COMPLETED");
    expect(res.body.data.payment.status).toBe("PAID");

    const slot = await prisma.parkingSlot.findUnique({ where: { id: session.slotId } });
    expect(slot?.status).toBe("AVAILABLE");
  });

  it("rejects exit for an already completed session", async () => {
    const completed = await prisma.parkingSession.findFirst({
      where: { vehicle: { registrationNumber: reg }, status: "COMPLETED" },
    });
    const res = await agent.post(`/api/parking-sessions/${completed!.id}/exit`).send({ paymentMethod: "CASH" });
    expect(res.status).toBe(400);
  });

  it("rejects an invalid registration number", async () => {
    const res = await agent.post("/api/parking-sessions/entry").send({
      registrationNumber: "AB",
      vehicleType: "CAR",
    });
    expect(res.status).toBe(400);
  });
});
