import { Skeleton } from "@/components/ui/Skeleton";

export default function SessionLoading() {
  return (
    <div
      role="status"
      aria-label="Loading study session"
      className="atelier-canvas flex min-h-dvh w-full min-w-0 flex-col"
    >
      <div className="flex h-12 items-center justify-between gap-4 border-b border-[var(--hairline)] bg-[var(--surface)]/95 px-3 sm:px-5">
        <Skeleton className="h-7 w-16" />
        <Skeleton className="h-2 w-full max-w-md rounded-full" />
        <Skeleton className="h-8 w-20" />
      </div>
      <div className="px-3 py-4 sm:px-6 sm:py-8">
        <div className="atelier-hero-sheet mx-auto flex min-h-[320px] w-full max-w-[660px] flex-col justify-between border-t-2 border-t-[color-mix(in_srgb,var(--accent)_45%,var(--hairline))] p-4 sm:p-8">
          <div className="space-y-4">
            <Skeleton className="h-3.5 w-36" />
            <Skeleton className="mx-auto mt-6 h-8 w-3/4" />
            <Skeleton className="mx-auto h-12 w-full max-w-md" />
          </div>
          <div className="flex justify-end pt-6">
            <Skeleton className="h-11 w-32" />
          </div>
        </div>
      </div>
    </div>
  );
}
