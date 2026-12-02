export const PROTECTED_PATHS = ["/dashboard", "/calculators", "/library", "/simulator", "/compare", "/learn", "/settings", "/wizard"];
export const ADMIN_PATHS = ["/admin"];

export type RouteKind = "protected" | "admin" | "public" | "bad";

/**
 * Classifies a request path for the auth/license gate. The path is decoded first:
 * Next serves /es/c%61lculators as /es/calculators, so comparing the raw string
 * let encoded URLs skip the gate (audit A-01).
 */
export function classifyPath(rawPathname: string): RouteKind {
  let pathname: string;
  try {
    pathname = decodeURIComponent(rawPathname);
  } catch {
    return "bad";
  }
  pathname = pathname.replace(/\/{2,}/g, "/");
  const withoutLocale = pathname.replace(/^\/(es|en)(?=\/|$)/, "") || "/";
  const matches = (p: string) => withoutLocale === p || withoutLocale.startsWith(p + "/");
  if (ADMIN_PATHS.some(matches)) return "admin";
  if (PROTECTED_PATHS.some(matches)) return "protected";
  return "public";
}
