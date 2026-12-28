import type { Metadata } from "next";
import { AccountPanel } from "@/components/account/account-panel";
import { DataControls, ProfileView } from "@/components/profile/profile-view";
import { PageHeader, Section } from "@/components/ui/page-header";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage() {
  return (
    <>
      <PageHeader title="Profile"><p>What the plan knows, what it assumes and what is missing. Change anything and every page follows.</p></PageHeader>
      <div className="mb-14"><ProfileView /></div>
      <Section id="account" title="Account"><AccountPanel /></Section>
      <Section id="backup" title="Your data"><DataControls /></Section>
    </>
  );
}
