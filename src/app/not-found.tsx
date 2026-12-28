import { ButtonLink } from "@/components/ui/button";
import { PageHeader } from "@/components/ui/page-header";

export default function NotFound() {
  return (
    <>
      <PageHeader title="There is no page here"><p>The link may be old or mistyped.</p></PageHeader>
      <ButtonLink href="/today">Go to Today</ButtonLink>
    </>
  );
}
