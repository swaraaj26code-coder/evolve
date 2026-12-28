import type { Metadata } from "next";
import { Claims } from "@/components/evidence/claims";
import { AdequacyTable } from "@/components/nutrition/adequacy";
import { ProteinCost } from "@/components/nutrition/protein-cost";
import { Menu } from "@/components/nutrition/menu";
import { Targets } from "@/components/nutrition/targets";
import { ButtonLink } from "@/components/ui/button";
import { PageHeader, Section } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "Nutrition" };

export default function NutritionPage() {
  return (
    <>
      <PageHeader title="Nutrition" actions={<ButtonLink href="/nutrition/shopping" look="secondary" size="sm">Shopping list</ButtonLink>}><p>Ordinary Maharashtrian food, in portions worked out for you.</p></PageHeader>
      <Section id="menu" title="Seven days of meals" lead="Pulses, grains, vegetables and fruit every day, with eggs, milk or soy where you eat them. This is more fibre than most people eat. Halve the pulses and raw vegetables in week one and build up over four weeks."><Menu /></Section>
      <Section id="prep" title="Cook twice, eat all week" lead="Four fresh meals a day will not survive a working week. Most of this can be made ahead.">
        <div className="grid gap-x-14 gap-y-8 md:grid-cols-2">
          <div><h3 className="type-subheading">Sunday and Wednesday, about 90 minutes</h3><ul className="mt-2 list-disc space-y-1.5 pl-5"><li>Pressure-cook two pulses you soaked overnight. Cool them quickly, then refrigerate for up to three days.</li><li>Make one onion and tomato base for the usal, chole and curry.</li><li>Wash and cut vegetables. Knead dough for two days.</li><li>Boil six eggs and set curd.</li></ul></div>
          <div><h3 className="type-subheading">When there is no time</h3><ul className="mt-2 list-disc space-y-1.5 pl-5"><li>Two boiled eggs, a banana and a glass of milk.</li><li>Curd with roasted chana and papaya.</li><li>Whey in water with peanuts and a guava.</li><li>Moong khichdi with frozen peas in one cooker.</li></ul></div>
        </div>
      </Section>
      <Section id="targets" title="Your targets"><Targets /></Section>
      <Section id="micronutrients" title="Vitamins and minerals"><AdequacyTable /></Section>
      <Section id="cost" title="What protein costs" lead="Rupees for 20 g of protein, from the cheapest up."><ProteinCost /></Section>
      <Section id="energy" title="Energy and weight"><Claims ids={["n-energy-equation", "n-energy-calibrate", "n-surplus"]} /></Section>
      <Section id="protein" title="Protein"><Claims ids={["n-protein-daily", "n-protein-meal", "n-protein-timing", "n-protein-plant", "n-eggs-cholesterol", "n-egg-cooked", "n-soy-hormones", "n-protein-kidney"]} /></Section>
      <Section id="carbohydrate" title="Carbohydrate and fibre"><Claims ids={["n-carbs-training", "n-fibre", "n-whole-grain-rice", "n-millets"]} /></Section>
      <Section id="fat" title="Fat"><Claims ids={["n-fat-range", "n-satfat", "n-omega3"]} /></Section>
      <Section id="micro-evidence" title="Minerals and vitamins to watch"><Claims ids={["n-b12", "n-vitd", "n-iron", "n-zinc", "n-calcium", "n-iodine", "n-sodium-potassium"]} /></Section>
    </>
  );
}
