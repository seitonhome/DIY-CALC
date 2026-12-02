import { describe, expect, it, vi } from "vitest";
import { writeFileSync } from "node:fs";

type TextCall = { page: number; text: string; y: number; pageH: number };
const calls: TextCall[] = [];
const saved: { locale?: string; pages: number }[] = [];

// jsPDF defines its methods per instance, so wrap them in a subclass.
vi.mock("jspdf", async (importOriginal) => {
  const { jsPDF } = await importOriginal<typeof import("jspdf")>();
  type Doc = InstanceType<typeof jsPDF>;
  class SpyPDF extends jsPDF {
    constructor(...args: ConstructorParameters<typeof jsPDF>) {
      super(...args);
      const origText = this.text.bind(this);
      this.text = ((text: string | string[], x: number, y: number, ...rest: unknown[]) => {
        calls.push({ page: this.getCurrentPageInfo().pageNumber, text: [text].flat().join(" "), y, pageH: this.internal.pageSize.getHeight() });
        return (origText as (...args: unknown[]) => Doc)(text, x, y, ...rest);
      }) as Doc["text"];
      this.save = ((filename: string) => {
        saved.push({ locale: filename, pages: this.getNumberOfPages() });
        // GUIDE_PDF_OUT=<dir> writes the file so it can be rendered and reviewed.
        if (process.env.GUIDE_PDF_OUT) writeFileSync(`${process.env.GUIDE_PDF_OUT}/${filename}`, Buffer.from(this.output("arraybuffer")));
        return this;
      }) as unknown as Doc["save"];
    }
  }
  return { jsPDF: SpyPDF, default: SpyPDF };
});

const { exportGuidePDF } = await import("./guide");

describe("guide PDF", () => {
  for (const locale of ["es", "en"] as const) {
    it(`${locale}: 10 pages and the lye safety box sits above the footer`, async () => {
      calls.length = 0;
      saved.length = 0;
      await exportGuidePDF(locale);
      expect(saved[0].pages).toBe(10);
      const label = calls.find((c) => /^(SEGURIDAD|SAFETY):$/.test(c.text));
      expect(label).toBeDefined();
      const body = calls.find((c) => c.page === label!.page && /NaOH/.test(c.text) && c.y > label!.y);
      expect(body).toBeDefined();
      expect(body!.y + 4).toBeLessThan(body!.pageH - 9); // footer band starts at H - 9
    });
  }
});
