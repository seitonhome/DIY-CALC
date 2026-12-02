import { routeMetadata } from "@/lib/metadata";

export const generateMetadata = routeMetadata("concrete");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
