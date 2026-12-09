import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../src/app";
import { prisma } from "../src/config/prisma";

const agent = () => request.agent(app);

describe("authentication", () => {
  it("rejects unauthenticated access to a protected route", async () => {
    const res = await request(app).get("/api/dashboard/stats");
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });

  it("logs in a seeded admin and returns a safe user object", async () => {
    const a = agent();
    const res = await a.post("/api/auth/login").send({ email: "admin@smartpark.com", password: "Password123!" });
    expect(res.status).toBe(200);
    expect(res.body.data.role).toBe("ADMIN");
    expect(res.body.data.passwordHash).toBeUndefined();

    const me = await a.get("/api/auth/me");
    expect(me.status).toBe(200);
    expect(me.body.data.email).toBe("admin@smartpark.com");
  });

  it("rejects a wrong password", async () => {
    const res = await request(app).post("/api/auth/login").send({ email: "admin@smartpark.com", password: "nope" });
    expect(res.status).toBe(401);
  });

  it("refreshes a session via the HttpOnly refresh cookie", async () => {
    const a = agent();
    await a.post("/api/auth/login").send({ email: "staff@smartpark.com", password: "Password123!" });
    const refresh = await a.post("/api/auth/refresh");
    expect(refresh.status).toBe(200);
    expect(refresh.body.data.role).toBe("STAFF");
  });

  it("deactivates login for disabled users", async () => {
    const staff = await prisma.user.findUnique({ where: { email: "staff@smartpark.com" } });
    await prisma.user.update({ where: { id: staff!.id }, data: { isActive: false } });
    const res = await request(app).post("/api/auth/login").send({ email: "staff@smartpark.com", password: "Password123!" });
    expect(res.status).toBe(401);
    await prisma.user.update({ where: { id: staff!.id }, data: { isActive: true } });
  });
});
