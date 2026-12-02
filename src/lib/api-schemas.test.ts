import { describe, expect, it } from "vitest";
import { activateSchema, registerSchema } from "./api-schemas";
import { rateLimit } from "./rate-limit";

const valid = { name: "Ana", email: "Ana@Example.com ", password: "12345678", code: "abcd-1234-efgh-5678", dataConsent: true, termsAccepted: true };

describe("registerSchema", () => {
  it("accepts and normalizes a valid body", () => {
    const r = registerSchema.parse(valid);
    expect(r.email).toBe("ana@example.com");
    expect(r.code).toBe("ABCD-1234-EFGH-5678");
  });
  it("rejects missing consent, short or huge passwords, odd codes and long names", () => {
    expect(registerSchema.safeParse({ ...valid, dataConsent: false }).success).toBe(false);
    expect(registerSchema.safeParse({ ...valid, termsAccepted: undefined }).success).toBe(false);
    expect(registerSchema.safeParse({ ...valid, password: "1234567" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...valid, password: "x".repeat(73) }).success).toBe(false);
    expect(registerSchema.safeParse({ ...valid, code: { $ne: 1 } }).success).toBe(false);
    expect(registerSchema.safeParse({ ...valid, code: "<script>" }).success).toBe(false);
    expect(registerSchema.safeParse({ ...valid, name: "a".repeat(101) }).success).toBe(false);
  });
});

describe("activateSchema", () => {
  it("only takes a code string", () => {
    expect(activateSchema.safeParse({ code: "ABCD-1234" }).success).toBe(true);
    expect(activateSchema.safeParse({ code: 1234 }).success).toBe(false);
    expect(activateSchema.safeParse({}).success).toBe(false);
  });
});

describe("rateLimit", () => {
  it("blocks after the limit and frees up after the window", () => {
    const key = "test-" + Math.random();
    expect(rateLimit(key, 2, 1000, 0)).toBe(true);
    expect(rateLimit(key, 2, 1000, 10)).toBe(true);
    expect(rateLimit(key, 2, 1000, 20)).toBe(false);
    expect(rateLimit(key, 2, 1000, 1500)).toBe(true);
  });
});
