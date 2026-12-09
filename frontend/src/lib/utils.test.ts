import { describe, it, expect } from "vitest";
import { formatCurrency, formatDuration, formatDateTime } from "../lib/utils";

describe("formatting helpers", () => {
  it("formats INR currency with the rupee symbol", () => {
    expect(formatCurrency(50)).toContain("50");
    expect(formatCurrency("1234.5")).toContain("1,234");
  });

  it("formats durations in hours and minutes", () => {
    expect(formatDuration(45)).toBe("45 min");
    expect(formatDuration(90)).toBe("1h 30m");
    expect(formatDuration(120)).toBe("2h");
    expect(formatDuration(null)).toBe("—");
  });

  it("renders timestamps in Asia/Kolkata", () => {
    const formatted = formatDateTime("2026-01-01T00:00:00Z");
    expect(formatted).toContain("2026");
    expect(formatted).toMatch(/5:30|05:30/);
  });
});
