import type { Metadata } from "next";
import Link from "next/link";
import { TodayView } from "@/components/today/today-view";

export const metadata: Metadata = { title: "Today" };

export default function TodayPage() {
  return (
    <>
      <p className="first-visit mb-6 max-w-[44rem] border-b border-line pb-5 text-ink-soft sm:text-lg">
        Evolve plans training, food and recovery as one system. Every number says how sure it is, and every recommendation links to its source. <Link className="link" href="/welcome">About Evolve</Link>
      </p>
      <TodayView />
    </>
  );
}
