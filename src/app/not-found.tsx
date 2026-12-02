import Link from "next/link";
import "./globals.css";

// Only for URLs outside /es and /en that the proxy doesn't redirect (e.g. a
// missing static file). Everything else uses [locale]/not-found.tsx.
export default function RootNotFound() {
  return (
    <html lang="es">
      <body style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#F5F0EA", fontFamily: "system-ui, sans-serif", padding: 24 }}>
        <main style={{ maxWidth: 420, textAlign: "center", background: "white", borderRadius: 20, border: "1px solid #EDE8E1", padding: "40px 32px" }}>
          <p style={{ color: "#8A6A1A", fontWeight: 600, margin: 0 }}>404</p>
          <h1 style={{ fontSize: 22, color: "#2C2C2C", margin: "6px 0 12px" }}>Esta página no existe</h1>
          <p lang="en" style={{ color: "#6B6460", margin: "0 0 24px" }}>This page doesn&apos;t exist</p>
          <Link href="/es/login" style={{ display: "inline-block", padding: "12px 24px", background: "#C9A347", color: "#1F1D1A", borderRadius: 10, fontWeight: 700, textDecoration: "none" }}>
            DIY Calc Pro
          </Link>
        </main>
      </body>
    </html>
  );
}
