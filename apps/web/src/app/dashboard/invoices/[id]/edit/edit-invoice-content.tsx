"use client";

import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { notFound, useRouter } from "next/navigation";
import { toast } from "sonner";

import InvoiceForm from "@/components/invoice-form";
import { queryClient, trpc } from "@/utils/trpc";

export default function EditInvoiceContent({ id }: { id: string }) {
  const router = useRouter();
  const { data: invoice } = useSuspenseQuery(trpc.invoice.getById.queryOptions({ id }));

  const updateMutation = useMutation(
    trpc.invoice.update.mutationOptions({
      onSuccess: () => {
        toast.success("Invoice updated");
        queryClient.invalidateQueries(trpc.invoice.getById.queryFilter());
        queryClient.invalidateQueries(trpc.invoice.list.queryFilter());
        queryClient.invalidateQueries(trpc.invoice.dashboardStats.queryFilter());
        router.push(`/dashboard/invoices/${id}`);
      },
      onError: (error) => {
        toast.error(error.message);
      },
    }),
  );

  if (!invoice) {
    notFound();
  }

  return (
    <div className="container mx-auto max-w-3xl px-4 py-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold">Edit Invoice</h1>
        <p className="text-muted-foreground">{invoice.invoiceNumber}</p>
      </div>
      <InvoiceForm
        mode="edit"
        initialData={{
          clientName: invoice.clientName,
          clientEmail: invoice.clientEmail,
          clientAddress: invoice.clientAddress,
          invoiceDate: invoice.invoiceDate,
          dueDate: invoice.dueDate,
          discountPercent: invoice.discountPercent,
          taxPercent: invoice.taxPercent,
          notes: invoice.notes,
          items: invoice.items.map((item, i) => ({
            description: item.description,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            subtotal: item.subtotal,
            sortOrder: item.sortOrder ?? i,
          })),
        }}
        onSubmit={async (data) => {
          await updateMutation.mutateAsync({ id, ...data });
        }}
      />
    </div>
  );
}
