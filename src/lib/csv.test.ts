import { describe, expect, it } from "vitest";
import { csvCell, toCsv } from "./csv";

describe("csvCell", () => {
  it("neutralizes formulas", () => {
    expect(csvCell('=HYPERLINK("http://x","Ver")')).toBe(`"'=HYPERLINK(""http://x"",""Ver"")"`);
    expect(csvCell("+cmd|' /C calc'!A0")).toBe("'+cmd|' /C calc'!A0");
    expect(csvCell("@SUM(A1)")).toBe("'@SUM(A1)");
    expect(csvCell("-1+2")).toBe("'-1+2");
  });
  it("keeps plain numbers and text", () => {
    expect(csvCell("-12.50")).toBe("-12.50");
    expect(csvCell("12.5%")).toBe("12.5%");
    expect(csvCell("María García")).toBe("María García");
    expect(csvCell("a,b")).toBe('"a,b"');
  });
  it("joins rows", () => {
    expect(toCsv([["a", 1], ["=x", "b"]])).toBe("a,1\n'=x,b");
  });
});
