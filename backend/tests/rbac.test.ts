import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app";

async function login(email: string, password = "Password123!") {
  const a = request.agent(app);
  const res = await a.post("/api/auth/login").send({ email, password });
  expect(res.status).toBe(200);
  return a;
}

describe("role-based access control", () => {
  it("blocks staff from admin-only user management", async () => {
    const staff = await login("staff@smartpark.com");
    const res = await staff.get("/api/users");
    expect(res.status).toBe(403);
  });

  it("blocks staff from reports", async () => {
    const staff = await login("staff@smartpark.com");
    const res = await staff.get("/api/reports/revenue");
    expect(res.status).toBe(403);
  });

  it("allows staff to view parking slots", async () => {
    const staff = await login("staff@smartpark.com");
    const res = await staff.get("/api/parking-slots");
    expect(res.status).toBe(200);
  });

  it("allows admin into admin-only endpoints", async () => {
    const admin = await login("admin@smartpark.com");
    const res = await admin.get("/api/users");
    expect(res.status).toBe(200);
    expect(res.body.data[0].passwordHash).toBeUndefined();
  });
});
