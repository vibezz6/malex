import { Skeleton } from "@/components/ui/Skeleton";

export default function MapLoading() {
  return (
    <div
      role="status"
      aria-label="Loading Course Map"
      className="flex min-h-[calc(100dvh-var(--nav-h)-2rem)] w-full min-w-0 flex-col gap-4 pb-10"
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hairline)] pb-3.5">
        <div className="flex items-center gap-2">
          <Skeleton className="h-10 w-44" />
          <Skeleton className="h-10 w-28" />
        </div>
        <Skeleton className="h-10 w-56 max-w-full" />
      </div>
      <div className="grid min-w-0 flex-1 gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="atelier-sheet space-y-3 p-5">
          <Skeleton className="h-5 w-48" />
          <div className="grid gap-3 sm:grid-cols-2">
            <Skeleton className="h-24 w-full rounded-[var(--radius-lg)]" />
            <Skeleton className="h-24 w-full rounded-[var(--radius-lg)]" />
            <Skeleton className="h-24 w-full rounded-[var(--radius-lg)]" />
            <Skeleton className="h-24 w-full rounded-[var(--radius-lg)]" />
          </div>
        </div>
        <div className="atelier-sheet hidden space-y-3 p-5 lg:block">
          <Skeleton className="h-3 w-28" />
          <Skeleton className="h-7 w-3/4" />
          <Skeleton className="h-20 w-full" />
          <Skeleton className="h-11 w-full" />
        </div>
      </div>
    </div>
  );
}
