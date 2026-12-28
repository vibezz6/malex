import { Skeleton } from "@/components/ui/Skeleton";

export default function LabsLoading() {
  return (
    <div role="status" aria-label="Loading Interactive Visuals" className="min-w-0 pb-14">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--hairline)] pb-5">
        <div className="min-w-0">
          <Skeleton className="h-3 w-36" />
          <Skeleton className="mt-2 h-9 w-56" />
          <Skeleton className="mt-2 h-4 w-80 max-w-full" />
        </div>
        <Skeleton className="h-7 w-32 rounded-full" />
      </div>
      <div className="mt-5 space-y-3">
        <Skeleton className="h-11 w-full max-w-md" />
        <div className="flex flex-wrap gap-2">
          <Skeleton className="h-9 w-16" />
          <Skeleton className="h-9 w-24" />
          <Skeleton className="h-9 w-24" />
          <Skeleton className="h-9 w-36" />
        </div>
      </div>
      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 6 }).map((_, idx) => (
          <div key={idx} className="atelier-sheet p-4">
            <Skeleton className="h-3 w-32" />
            <Skeleton className="mt-3 h-36 w-full rounded-[var(--radius)]" />
            <div className="mt-3 flex items-center justify-between">
              <Skeleton className="h-5 w-32" />
              <Skeleton className="h-4 w-12" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
