import Link from "next/link";
import labels from "@/research/labels.json";

const LABELS = labels as Record<string, string>;

export function refLabel(id: string): string {
  return LABELS[id] ?? id;
}

/** Links to the entry for each source in the Research Lab. */
export function Cite({ refs, className }: { refs: string[]; className?: string }) {
  if (refs.length === 0) return null;
  return (
    <span className={className}>
      {refs.map((id, i) => (
        <span key={id}>
          {i > 0 && ", "}
          <Link href={`/research/${id}`} className="link whitespace-nowrap" prefetch={false}>
            {refLabel(id)}
          </Link>
        </span>
      ))}
    </span>
  );
}
