import { Skeleton } from "@/components/ui/Skeleton";

export default function SettingsLoading() {
  return (
    <div
      role="status"
      aria-label="Loading Settings"
      className="mx-auto w-full max-w-2xl min-w-0 space-y-6 pb-14"
    >
      <div className="border-b border-[var(--hairline)] pb-4">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="mt-2 h-9 w-36" />
      </div>
      <div className="flex gap-2">
        <Skeleton className="h-10 w-28" />
        <Skeleton className="h-10 w-24" />
        <Skeleton className="h-10 w-24" />
        <Skeleton className="h-10 w-24" />
      </div>
      <div className="atelier-ledger space-y-4 p-5 sm:p-6">
        <Skeleton className="h-5 w-40" />
        <div className="grid gap-3 sm:grid-cols-2">
          <Skeleton className="h-24 w-full rounded-[var(--radius-lg)]" />
          <Skeleton className="h-24 w-full rounded-[var(--radius-lg)]" />
          <Skeleton className="h-24 w-full rounded-[var(--radius-lg)]" />
          <Skeleton className="h-24 w-full rounded-[var(--radius-lg)]" />
        </div>
      </div>
    </div>
  );
}
