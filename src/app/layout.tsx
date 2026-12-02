// The real root layout (<html lang>) lives in [locale]/layout.tsx so the page
// language follows the URL. This one only exists because app/not-found.tsx needs it.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return children;
}
