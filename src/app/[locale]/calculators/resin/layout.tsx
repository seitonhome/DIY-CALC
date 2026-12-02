import { routeMetadata } from "@/lib/metadata";

export const generateMetadata = routeMetadata("resin");

export default function Layout({ children }: { children: React.ReactNode }) {
  return children;
}
