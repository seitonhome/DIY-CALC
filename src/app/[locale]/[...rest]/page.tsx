import { notFound } from "next/navigation";

// Any unknown path under /es or /en renders [locale]/not-found.tsx (branded, translated).
export default function CatchAll() {
  notFound();
}
