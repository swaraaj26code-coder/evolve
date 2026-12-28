import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { MealDetail } from "@/components/nutrition/meal-detail";
import { PageHeader, Section } from "@/components/ui/page-header";
import { Loading } from "@/components/ui/states";
import { MEAL_BY_ID, MEALS } from "@/data/meals";
import { INTERACTIONS } from "@/research";

export const dynamicParams = false;
export const generateStaticParams = () => MEALS.map((m) => ({ slug: m.id }));

export async function generateMetadata({ params }: PageProps<"/nutrition/meals/[slug]">): Promise<Metadata> {
  return { title: MEAL_BY_ID[(await params).slug]?.name };
}

export default async function MealPage({ params }: PageProps<"/nutrition/meals/[slug]">) {
  const meal = MEAL_BY_ID[(await params).slug];
  if (!meal) notFound();
  const linked = INTERACTIONS.filter((i) => meal.interactions.includes(i.id));
  return (
    <>
      <p className="mb-4 text-sm"><Link className="link" href="/nutrition">Nutrition</Link></p>
      <PageHeader title={meal.name}><p>{meal.why}</p></PageHeader>
      <Suspense fallback={<Loading lines={8} />}><MealDetail id={meal.id} /></Suspense>
      <div className="mt-14">
        <Section title="Method" lead={`About ${meal.minutes} minutes.`}>
          <ol className="max-w-[42rem] list-decimal space-y-2 pl-5">{meal.steps.map((s) => <li key={s}>{s}</li>)}</ol>
          {meal.ahead && <p className="mt-5 max-w-[42rem]"><span className="font-medium">Ahead of time:</span> {meal.ahead}</p>}
        </Section>
        {linked.length > 0 && (
          <Section title="Foods working together">
            <ul className="max-w-[42rem] space-y-4">{linked.map((i) => <li key={i.id}><Link className="link font-medium" href={`/food-science#${i.id}`}>{i.foodA} and {i.foodB.toLowerCase()}</Link><p className="text-ink-soft">{i.recommendation}</p></li>)}</ul>
          </Section>
        )}
      </div>
    </>
  );
}
