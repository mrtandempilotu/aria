import type { Metadata } from "next";
import { Studio } from "@/components/app/Studio";
import { brand } from "@/config/site";

export const metadata: Metadata = {
  title: `Stüdyo | ${brand.name}`,
  robots: { index: false, follow: false },
};

export default function AppPage() {
  return <Studio />;
}
