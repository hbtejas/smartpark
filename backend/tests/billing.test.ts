import { describe, it, expect } from "vitest";
import { calculateFee } from "../src/utils/fee";

const carRate = {
  hourlyRate: "50",
  minimumCharge: "50",
  gracePeriodMinutes: 10,
  maxDailyCharge: "400",
  roundingPolicy: "CEIL_TO_HOUR" as const,
};

describe("billing calculation", () => {
  it("charges nothing within the grace period", () => {
    const entry = new Date("2026-01-01T10:00:00Z");
    const exit = new Date("2026-01-01T10:08:00Z");
    expect(calculateFee(entry, exit, carRate).fee).toBe("0");
  });

  it("rounds billable minutes up to whole hours after grace", () => {
    const entry = new Date("2026-01-01T10:00:00Z");
    const exit = new Date("2026-01-01T11:05:00Z"); // 65 min - 10 grace = 55 -> 1 hour
    const result = calculateFee(entry, exit, carRate);
    expect(result.durationMinutes).toBe(65);
    expect(result.fee).toBe("50");
  });

  it("applies the minimum charge", () => {
    const entry = new Date("2026-01-01T10:00:00Z");
    const exit = new Date("2026-01-01T10:20:00Z"); // 20-10 = 10 min -> 1 hour => 50
    expect(calculateFee(entry, exit, carRate).fee).toBe("50");
  });

  it("scales linearly for multiple hours", () => {
    const entry = new Date("2026-01-01T10:00:00Z");
    const exit = new Date("2026-01-01T13:00:00Z"); // 180-10=170 -> 3h => 150
    expect(calculateFee(entry, exit, carRate).fee).toBe("150");
  });

  it("caps the fee at the max daily charge", () => {
    const entry = new Date("2026-01-01T00:00:00Z");
    const exit = new Date("2026-01-02T12:05:00Z"); // ~36h billable -> 2 days capped
    const result = calculateFee(entry, exit, carRate);
    expect(Number(result.fee)).toBeLessThanOrEqual(800);
  });

  it("never produces floating-point drift", () => {
    const entry = new Date("2026-01-01T10:00:00Z");
    const exit = new Date("2026-01-01T11:01:00Z");
    const res = calculateFee(entry, exit, { ...carRate, hourlyRate: "0.1", minimumCharge: "0" });
    expect(res.fee).toBe("0.1");
  });
});
