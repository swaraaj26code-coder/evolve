import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { SessionLog } from "@/components/training/session-log";
import { PageHeader } from "@/components/ui/page-header";
import { TEMPLATES } from "@/data/sessions";

export const dynamicParams = false;
export const generateStaticParams = () => Object.keys(TEMPLATES).map((id) => ({ id }));

export async function generateMetadata({ params }: PageProps<"/training/session/[id]">): Promise<Metadata> {
  return { title: TEMPLATES[(await params).id]?.name };
}

export default async function SessionPage({ params }: PageProps<"/training/session/[id]">) {
  const { id } = await params;
  const template = TEMPLATES[id];
  if (!template) notFound();
  return (
    <>
      <PageHeader title={template.name}><p>{template.focus}.</p></PageHeader>
      <SessionLog id={id} />
    </>
  );
}
