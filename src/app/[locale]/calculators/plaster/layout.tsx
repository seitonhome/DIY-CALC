import { routeMetadata } from "@/lib/metadata";

export const generateMetadata = routeMetadata("plaster");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
