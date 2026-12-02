import { describe, expect, it } from "vitest";
import { classifyPath } from "./route-guard";

describe("classifyPath", () => {
  it("protects the plain app routes", () => {
    expect(classifyPath("/es/calculators/candles")).toBe("protected");
    expect(classifyPath("/en/dashboard")).toBe("protected");
    expect(classifyPath("/es/library/materials")).toBe("protected");
    expect(classifyPath("/es/admin")).toBe("admin");
  });

  it("decodes percent-encoded paths before comparing (A-01)", () => {
    for (const p of ["/es/c%61lculators/candles", "/es/simul%61tor", "/es/compar%65", "/es/le%61rn", "/es/wiz%61rd", "/es/s%65ttings", "/es/%64ashboard", "/es/libr%61ry/materials", "/en/%63alculators/soap"]) {
      expect(classifyPath(p), p).toBe("protected");
    }
    expect(classifyPath("/es/%61dmin")).toBe("admin");
    expect(classifyPath("/%65s/calculators/soap")).toBe("protected");
  });

  it("collapses repeated slashes", () => {
    expect(classifyPath("/es//calculators/candles")).toBe("protected");
  });

  it("rejects malformed encoding", () => {
    expect(classifyPath("/es/%E0%A4%A")).toBe("bad");
  });

  it("leaves public pages public", () => {
    for (const p of ["/es/login", "/en/register", "/es/terms", "/es/privacy", "/es/support", "/es", "/"]) {
      expect(classifyPath(p), p).toBe("public");
    }
  });
});
