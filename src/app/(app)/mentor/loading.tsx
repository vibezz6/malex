import { Skeleton } from "@/components/ui/Skeleton";

export default function MentorLoading() {
  return (
    <div
      role="status"
      aria-label="Loading Math Tutor"
      className="mx-auto flex w-full max-w-3xl min-w-0 flex-col gap-4 pb-12"
    >
      <div className="flex flex-wrap items-end justify-between gap-3 border-b border-[var(--hairline)] pb-4">
        <div>
          <Skeleton className="h-3 w-28" />
          <Skeleton className="mt-2 h-8 w-40" />
        </div>
        <Skeleton className="h-9 w-36" />
      </div>
      <div className="atelier-hero-sheet flex min-h-[380px] flex-col justify-between p-5 sm:p-6">
        <div className="space-y-3">
          <Skeleton className="h-4 w-3/4" />
          <Skeleton className="h-4 w-2/3" />
          <div className="flex flex-wrap gap-2 pt-2">
            <Skeleton className="h-9 w-40" />
            <Skeleton className="h-9 w-44" />
          </div>
        </div>
        <Skeleton className="h-12 w-full rounded-[var(--radius)]" />
      </div>
    </div>
  );
}
