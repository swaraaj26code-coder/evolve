import type { Metadata } from "next";
import { Suspense } from "react";
import { FoodLab } from "@/components/lab/food-lab";
import { PageHeader } from "@/components/ui/page-header";
import { Loading } from "@/components/ui/states";

export const metadata: Metadata = { title: "Food lab" };

export default function FoodLabPage() {
  return (
    <>
      <PageHeader title="Food lab"><p>Build a meal by weight and see what is in it, where each number comes from and what is not known.</p></PageHeader>
      <Suspense fallback={<Loading lines={10} />}><FoodLab /></Suspense>
    </>
  );
}
