import { Skeleton } from "@code-fast-example/ui/components/skeleton";

export default function InvoiceDetailLoading() {
  return (
    <div className="container mx-auto max-w-3xl px-4 py-8">
      <div className="mb-8 flex items-center justify-between">
        <div>
          <Skeleton className="mb-2 h-8 w-32" />
          <Skeleton className="h-4 w-48" />
        </div>
        <Skeleton className="h-5 w-16" />
      </div>
      <div className="mb-8 flex gap-2">
        <Skeleton className="h-8 w-16" />
        <Skeleton className="h-8 w-28" />
        <Skeleton className="h-8 w-16" />
      </div>
      <Skeleton className="mb-8 h-px w-full" />
      <div className="mb-8 grid gap-6 sm:grid-cols-2">
        <Skeleton className="h-24 w-full" />
        <Skeleton className="h-24 w-full" />
      </div>
      <Skeleton className="mb-8 h-48 w-full" />
      <Skeleton className="ml-auto h-32 w-64" />
    </div>
  );
}
