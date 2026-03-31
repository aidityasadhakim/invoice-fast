import { Skeleton } from "@code-fast-example/ui/components/skeleton";

export default function EditInvoiceLoading() {
  return (
    <div className="container mx-auto max-w-3xl px-4 py-8">
      <Skeleton className="mb-2 h-8 w-40" />
      <Skeleton className="mb-8 h-4 w-24" />
      <div className="space-y-6">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={`section-${i}`} className="space-y-4">
            <Skeleton className="h-6 w-40" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-8 w-full" />
          </div>
        ))}
      </div>
    </div>
  );
}
