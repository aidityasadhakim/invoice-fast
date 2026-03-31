"use client";

import { Badge } from "@code-fast-example/ui/components/badge";
import { Button } from "@code-fast-example/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@code-fast-example/ui/components/dialog";
import { Separator } from "@code-fast-example/ui/components/separator";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@code-fast-example/ui/components/table";
import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import Link from "next/link";
import { notFound, useRouter } from "next/navigation";
import { useState } from "react";
import { toast } from "sonner";

import { queryClient, trpc } from "@/utils/trpc";

function formatCurrency(value: string) {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(Number.parseFloat(value));
}

function statusVariant(status: string) {
  switch (status) {
    case "paid":
      return "default" as const;
    case "sent":
      return "secondary" as const;
    default:
      return "outline" as const;
  }
}

export default function InvoiceDetail({ id }: { id: string }) {
  const router = useRouter();
  const [downloading, setDownloading] = useState(false);
  const { data: invoice } = useSuspenseQuery(trpc.invoice.getById.queryOptions({ id }));

  const updateStatusMutation = useMutation(
    trpc.invoice.updateStatus.mutationOptions({
      onSuccess: () => {
        toast.success("Status updated");
        queryClient.invalidateQueries(trpc.invoice.getById.queryFilter());
        queryClient.invalidateQueries(trpc.invoice.list.queryFilter());
        queryClient.invalidateQueries(trpc.invoice.dashboardStats.queryFilter());
      },
      onError: (error) => {
        toast.error(error.message);
      },
    }),
  );

  const deleteMutation = useMutation(
    trpc.invoice.delete.mutationOptions({
      onSuccess: () => {
        toast.success("Invoice deleted");
        queryClient.invalidateQueries(trpc.invoice.list.queryFilter());
        queryClient.invalidateQueries(trpc.invoice.dashboardStats.queryFilter());
        router.push("/dashboard/invoices");
      },
      onError: (error) => {
        toast.error(error.message);
      },
    }),
  );

  if (!invoice) {
    notFound();
  }

  async function handleDownloadPdf() {
    setDownloading(true);
    try {
      const response = await fetch(`/api/invoice/${id}/pdf`, {
        credentials: "include",
      });
      if (!response.ok) {
        throw new Error("Failed to generate PDF");
      }
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `${invoice.invoiceNumber}.pdf`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
    } catch {
      toast.error("Failed to download PDF");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="container mx-auto max-w-3xl px-4 py-8">
      {/* Header */}
      <div className="mb-8 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold">{invoice.invoiceNumber}</h1>
          <p className="text-muted-foreground">{invoice.clientName}</p>
        </div>
        <Badge variant={statusVariant(invoice.status)} className="w-fit">
          {invoice.status}
        </Badge>
      </div>

      {/* Action Buttons */}
      <div className="mb-8 flex flex-wrap gap-2">
        <Button variant="outline" disabled={downloading} onClick={handleDownloadPdf}>
          {downloading ? "Downloading..." : "Download PDF"}
        </Button>
        <Link href={`/dashboard/invoices/${id}/edit` as "/dashboard/invoices/[id]/edit"}>
          <Button variant="outline">Edit</Button>
        </Link>
        {invoice.status === "draft" && (
          <Button
            variant="secondary"
            disabled={updateStatusMutation.isPending}
            onClick={() => updateStatusMutation.mutate({ id, status: "sent" })}
          >
            Mark as Sent
          </Button>
        )}
        {invoice.status === "sent" && (
          <Button
            disabled={updateStatusMutation.isPending}
            onClick={() => updateStatusMutation.mutate({ id, status: "paid" })}
          >
            Mark as Paid
          </Button>
        )}
        <Dialog>
          <DialogTrigger render={<Button variant="destructive" />}>Delete</DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Delete Invoice</DialogTitle>
              <DialogDescription>
                Are you sure you want to delete {invoice.invoiceNumber}? This action cannot be
                undone.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter>
              <Button
                variant="destructive"
                disabled={deleteMutation.isPending}
                onClick={() => deleteMutation.mutate({ id })}
              >
                {deleteMutation.isPending ? "Deleting..." : "Delete"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      <Separator className="mb-8" />

      {/* Invoice Details */}
      <div className="mb-8 grid gap-6 sm:grid-cols-2">
        <div>
          <h3 className="mb-2 text-sm font-semibold text-muted-foreground">Invoice Details</h3>
          <div className="space-y-1 text-sm">
            <p>
              <span className="text-muted-foreground">Invoice Date:</span> {invoice.invoiceDate}
            </p>
            <p>
              <span className="text-muted-foreground">Due Date:</span> {invoice.dueDate}
            </p>
          </div>
        </div>
        <div>
          <h3 className="mb-2 text-sm font-semibold text-muted-foreground">Bill To</h3>
          <div className="space-y-1 text-sm">
            <p className="font-medium">{invoice.clientName}</p>
            {invoice.clientEmail && <p>{invoice.clientEmail}</p>}
            {invoice.clientAddress && (
              <p className="whitespace-pre-line">{invoice.clientAddress}</p>
            )}
          </div>
        </div>
      </div>

      {/* Line Items */}
      <div className="mb-8">
        <h3 className="mb-3 text-sm font-semibold text-muted-foreground">Line Items</h3>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-12">#</TableHead>
              <TableHead>Description</TableHead>
              <TableHead className="text-right">Qty</TableHead>
              <TableHead className="text-right">Unit Price</TableHead>
              <TableHead className="text-right">Subtotal</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {invoice.items.map((item, index) => (
              <TableRow key={item.id}>
                <TableCell>{index + 1}</TableCell>
                <TableCell>{item.description}</TableCell>
                <TableCell className="text-right">{item.quantity}</TableCell>
                <TableCell className="text-right">{formatCurrency(item.unitPrice)}</TableCell>
                <TableCell className="text-right">{formatCurrency(item.subtotal)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Totals */}
      <div className="mb-8 ml-auto max-w-xs rounded-md border p-4 space-y-2 text-sm">
        <div className="flex justify-between">
          <span>Subtotal</span>
          <span>{formatCurrency(invoice.subtotal)}</span>
        </div>
        {Number.parseFloat(invoice.discountAmount) > 0 && (
          <div className="flex justify-between text-muted-foreground">
            <span>Discount ({invoice.discountPercent}%)</span>
            <span>-{formatCurrency(invoice.discountAmount)}</span>
          </div>
        )}
        {Number.parseFloat(invoice.taxAmount) > 0 && (
          <div className="flex justify-between text-muted-foreground">
            <span>Tax ({invoice.taxPercent}%)</span>
            <span>+{formatCurrency(invoice.taxAmount)}</span>
          </div>
        )}
        <Separator />
        <div className="flex justify-between font-bold text-base">
          <span>Total</span>
          <span>{formatCurrency(invoice.total)}</span>
        </div>
      </div>

      {/* Notes */}
      {invoice.notes && (
        <div>
          <h3 className="mb-2 text-sm font-semibold text-muted-foreground">Notes</h3>
          <p className="whitespace-pre-line text-sm">{invoice.notes}</p>
        </div>
      )}
    </div>
  );
}
