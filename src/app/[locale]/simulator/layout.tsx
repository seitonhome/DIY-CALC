import { requireActiveLicense } from "@/lib/require-license";
import { routeMetadata } from "@/lib/metadata";

export const generateMetadata = routeMetadata("simulator");

export default async function GatedLayout({ children, params }: { children: React.ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  await requireActiveLicense(locale);
  return children;
}
