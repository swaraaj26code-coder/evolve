import type { ReactNode } from "react";

/** Page title and one plain sentence on what the page is for. */
export function PageHeader({ title, children, actions }: { title: string; children?: ReactNode; actions?: ReactNode }) {
  return (
    <header className="mb-10 flex flex-wrap items-end justify-between gap-x-10 gap-y-5">
      <div className="max-w-[46rem]">
        <h1 className="type-display">{title}</h1>
        {children && <div className="mt-4 max-w-[40rem] text-lg text-ink-soft">{children}</div>}
      </div>
      {actions && <div className="flex flex-wrap gap-3">{actions}</div>}
    </header>
  );
}

interface SectionProps {
  id?: string;
  title: string;
  lead?: ReactNode;
  children: ReactNode;
}

/** A titled section, separated by a rule and space rather than a box. */
export function Section({ id, title, lead, children }: SectionProps) {
  return (
    <section id={id} aria-labelledby={id ? `${id}-title` : undefined} className="border-t border-line pt-7 pb-14">
      <h2 id={id ? `${id}-title` : undefined} className="type-title">
        {title}
      </h2>
      {lead && <div className="mt-2.5 max-w-[42rem] text-ink-soft">{lead}</div>}
      <div className="mt-7">{children}</div>
    </section>
  );
}
