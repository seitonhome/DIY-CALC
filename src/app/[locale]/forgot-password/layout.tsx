import { routeMetadata } from "@/lib/metadata";

export const generateMetadata = routeMetadata("forgotPassword");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
