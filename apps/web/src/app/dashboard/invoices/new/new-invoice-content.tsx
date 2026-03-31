"use client";

import { useMutation } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import InvoiceForm from "@/components/invoice-form";
import { queryClient, trpc } from "@/utils/trpc";

export default function NewInvoiceContent() {
  const router = useRouter();

  const createMutation = useMutation(
    trpc.invoice.create.mutationOptions({
      onSuccess: (data) => {
        toast.success("Invoice created");
        queryClient.invalidateQueries(trpc.invoice.list.queryFilter());
        queryClient.invalidateQueries(trpc.invoice.dashboardStats.queryFilter());
        router.push(`/dashboard/invoices/${data.id}`);
      },
      onError: (error) => {
        toast.error(error.message);
      },
    }),
  );

  return (
    <div className="container mx-auto max-w-3xl px-4 py-8">
      <h1 className="mb-8 text-2xl font-bold">Create Invoice</h1>
      <InvoiceForm
        mode="create"
        onSubmit={async (data) => {
          await createMutation.mutateAsync(data);
        }}
      />
    </div>
  );
}
