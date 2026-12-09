import { describe, it, expect } from "vitest";
import { apiErrorMessage } from "./axios";

describe("apiErrorMessage", () => {
  it("returns the backend error envelope message", () => {
    const err = { response: { data: { error: { message: "Invalid email or password" } } } };
    expect(apiErrorMessage(err)).toBe("Invalid email or password");
  });

  it("explains network failures clearly", () => {
    expect(apiErrorMessage({ message: "Network Error" })).toMatch(/cannot reach/i);
  });

  it("falls back when the shape is unknown", () => {
    expect(apiErrorMessage({}, "Try again")).toBe("Try again");
  });
});
