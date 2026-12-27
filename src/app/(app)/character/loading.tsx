import { Skeleton } from "@/components/ui/Skeleton";

export default function CharacterLoading() {
  return (
    <div
      role="status"
      aria-label="Loading Progress"
      className="mx-auto w-full max-w-4xl min-w-0 space-y-6 pb-14"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[var(--hairline)] pb-5">
        <div>
          <Skeleton className="h-3 w-28" />
          <Skeleton className="mt-2 h-9 w-44" />
        </div>
        <Skeleton className="h-10 w-36" />
      </div>
      <div className="atelier-ledger grid grid-cols-3 divide-x divide-[var(--hairline)] py-5">
        <div className="px-4"><Skeleton className="mx-auto h-3 w-16" /><Skeleton className="mx-auto mt-2 h-7 w-14" /></div>
        <div className="px-4"><Skeleton className="mx-auto h-3 w-16" /><Skeleton className="mx-auto mt-2 h-7 w-14" /></div>
        <div className="px-4"><Skeleton className="mx-auto h-3 w-16" /><Skeleton className="mx-auto mt-2 h-7 w-14" /></div>
      </div>
      <div className="atelier-sheet p-5 sm:p-6">
        <Skeleton className="h-3.5 w-36" />
        <Skeleton className="mt-4 h-24 w-full rounded-[var(--radius)]" />
      </div>
      <div className="atelier-hero-sheet p-5 sm:p-6">
        <Skeleton className="h-3 w-28" />
        <Skeleton className="mt-2 h-6 w-1/2" />
        <Skeleton className="mt-4 h-11 w-40" />
      </div>
    </div>
  );
}
