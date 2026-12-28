import { Skeleton } from "@/components/ui/Skeleton";

export default function TodayLoading() {
  return (
    <div
      role="status"
      aria-label="Loading Today"
      className="mx-auto w-full max-w-3xl min-w-0 space-y-5 pb-16 sm:space-y-7"
    >
      <div className="border-b border-[var(--hairline)] pb-4 sm:pb-5">
        <Skeleton className="h-8 w-28" />
        <Skeleton className="mt-2 h-4 w-56 max-w-full" />
        <div className="mt-4 flex items-center gap-3">
          <Skeleton className="h-3.5 w-16" />
          <Skeleton className="h-2 flex-1 rounded-full" />
          <Skeleton className="h-8 w-20" />
        </div>
      </div>
      <div className="atelier-hero-sheet p-5 sm:p-8">
        <Skeleton className="h-3 w-36" />
        <Skeleton className="mt-3 h-8 w-2/3 max-w-md" />
        <Skeleton className="mt-2.5 h-4 w-5/6 max-w-lg" />
        <Skeleton className="mt-5 h-12 w-full rounded-[var(--radius)]" />
        <Skeleton className="mt-6 h-12 w-44 rounded-[var(--radius)]" />
      </div>
      <div className="atelier-ledger divide-y divide-[var(--hairline)] overflow-hidden">
        <div className="p-5 sm:p-6">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="mt-2 h-5 w-1/2" />
        </div>
        <div className="p-5 sm:p-6">
          <Skeleton className="h-3 w-32" />
          <Skeleton className="mt-2 h-5 w-2/5" />
        </div>
      </div>
    </div>
  );
}
