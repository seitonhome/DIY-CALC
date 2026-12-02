import { describe, expect, it } from "vitest";
import { isAllowedAdminEmail } from "./admin";

describe("isAllowedAdminEmail", () => {
  it("fails closed without the env list", () => {
    expect(isAllowedAdminEmail("a@b.co", undefined)).toBe(false);
    expect(isAllowedAdminEmail("a@b.co", "")).toBe(false);
  });
  it("matches case-insensitively and ignores spaces", () => {
    expect(isAllowedAdminEmail("Owner@Example.com", " owner@example.com , x@y.z")).toBe(true);
  });
  it("rejects emails not on the list and missing emails", () => {
    expect(isAllowedAdminEmail("intruso@example.com", "owner@example.com")).toBe(false);
    expect(isAllowedAdminEmail(null, "owner@example.com")).toBe(false);
  });
});
