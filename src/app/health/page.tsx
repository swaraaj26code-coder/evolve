import type { Metadata } from "next";
import { Claims } from "@/components/evidence/claims";
import { Measurements } from "@/components/health/measurements";
import { HeartRateTracker, PressureTracker, WaistTracker, WeightTracker } from "@/components/health/trackers";
import { BloodTests, SeekCareList } from "@/components/health/tests";
import { PageHeader, Section } from "@/components/ui/page-header";
import { Alert } from "@/components/ui/states";

export const metadata: Metadata = { title: "Health" };

export default function HealthPage() {
  return (
    <>
      <PageHeader title="Health"><p>A few measures worth taking, what they mean, and when to see a doctor.</p></PageHeader>
      <div className="mb-12"><Alert tone="plain" title="When to get help">Call 112 for chest pain, severe breathlessness, fainting, sudden weakness or trouble speaking. This app tracks and explains. It does not diagnose. General advice below comes from published guidance and is not about your results.</Alert></div>
      <Section id="measurements" title="Your record" lead="The newest value of everything you entered, with where it came from. Nothing is filled in for you."><Measurements /></Section>
      <Section id="blood-pressure" title="Blood pressure"><PressureTracker /><div className="mt-12"><Claims ids={["h-bp-classes", "h-bp-urgent", "t-bp", "n-sodium-potassium"]} /></div></Section>
      <Section id="heart-rate" title="Heart rate and fitness"><HeartRateTracker /><div className="mt-12"><Claims ids={["h-rhr", "t-fitness-mortality", "t-strength-health"]} /></div></Section>
      <Section id="waist" title="Waist"><WaistTracker /><div className="mt-12"><Claims ids={["n-waist"]} /></div></Section>
      <Section id="weight" title="Weight"><WeightTracker /><div className="mt-12"><Claims ids={["n-bmi-asian", "n-recomposition"]} /></div></Section>
      <Section id="bones" title="Bones and joints"><Claims ids={["t-bone", "t-tendon", "n-calcium", "n-vitd"]} /></Section>
      <Section id="digestion" title="Digestion and reflux"><Claims ids={["g-reflux", "f-legume-gas"]} /></Section>
      <Section id="skin-hair" title="Skin and hair"><Claims ids={["sk-sunscreen", "sk-acne-glycaemic", "sk-acne-dairy-whey", "hr-deficiency", "hr-rapid-weight-loss", "hr-biotin"]} /></Section>
      <Section id="see-a-doctor" title="When to see a doctor"><SeekCareList /></Section>
      <Section id="tests" title="Blood tests"><Claims ids={["n-tests"]} /><div className="mt-8"><BloodTests /></div></Section>
    </>
  );
}
