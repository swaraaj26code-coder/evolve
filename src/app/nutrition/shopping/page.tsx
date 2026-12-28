import type { Metadata } from "next";
import { Shopping } from "@/components/nutrition/shopping";
import { PageHeader } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "Shopping list" };

export default function ShoppingPage() {
  return (
    <>
      <PageHeader title="Shopping list"><p>One week for one person, at your portions.</p></PageHeader>
      <Shopping />
    </>
  );
}
