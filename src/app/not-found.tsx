import Link from "next/link";
import "./globals.css";

// Only for URLs outside /es and /en that the proxy doesn't redirect (e.g. a
// missing static file). Everything else uses [locale]/not-found.tsx.
export default function RootNotFound() {
  return (
    <html lang="es">
      <body style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "var(--bg)", fontFamily: "system-ui, sans-serif", padding: 24 }}>
        <main style={{ maxWidth: 420, textAlign: "center", background: "white", borderRadius: 20, border: "1px solid var(--border)", padding: "40px 32px" }}>
          <p style={{ color: "var(--gold-ink)", fontWeight: 600, margin: 0 }}>404</p>
          <h1 style={{ fontSize: 22, color: "var(--ink)", margin: "6px 0 12px" }}>Esta página no existe</h1>
          <p lang="en" style={{ color: "var(--ink-muted)", margin: "0 0 24px" }}>This page doesn&apos;t exist</p>
          <Link href="/es/login" style={{ display: "inline-block", padding: "12px 24px", background: "var(--gold)", color: "var(--ink)", borderRadius: 10, fontWeight: 700, textDecoration: "none" }}>
            DIY Calc Pro
          </Link>
        </main>
      </body>
    </html>
  );
}
