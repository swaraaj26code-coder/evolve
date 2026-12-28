import { Skeleton } from "@/components/ui/states";

export function TodaySkeleton() {
  return (
    <div role="status">
      <span className="sr-only">Loading today&rsquo;s plan</span>
      <Skeleton className="h-6 w-56" />
      <div className="mt-5 max-w-[46rem] space-y-3">
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-11/12" />
        <Skeleton className="h-10 w-2/3" />
      </div>
      <Skeleton className="mt-10 h-64 w-full" />
      <div className="mt-12 space-y-4">
        {Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-12 w-full" />
        ))}
      </div>
    </div>
  );
}
