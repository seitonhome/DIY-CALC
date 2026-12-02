import { requireActiveLicense } from "@/lib/require-license";

export default async function GatedLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  await requireActiveLicense(locale);
  return children;
}
