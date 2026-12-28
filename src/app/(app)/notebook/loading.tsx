import { Skeleton } from "@/components/ui/Skeleton";

export default function NotebookLoading() {
  return (
    <div
      role="status"
      aria-label="Loading Notes"
      className="mx-auto w-full max-w-4xl min-w-0 space-y-5 pb-14"
    >
      <div className="border-b border-[var(--hairline)] pb-4">
        <Skeleton className="h-3 w-24" />
        <Skeleton className="mt-2 h-9 w-44" />
        <Skeleton className="mt-2 h-4 w-72 max-w-full" />
      </div>
      <div className="atelier-shelf flex flex-wrap items-center gap-3 p-3.5">
        <Skeleton className="h-10 flex-1 min-w-[200px]" />
        <Skeleton className="h-10 w-28" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="atelier-sheet p-5"><Skeleton className="h-4 w-36" /><Skeleton className="mt-3 h-16 w-full" /></div>
        <div className="atelier-sheet p-5"><Skeleton className="h-4 w-32" /><Skeleton className="mt-3 h-16 w-full" /></div>
      </div>
    </div>
  );
}
