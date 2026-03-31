"use client";

import { Badge } from "@code-fast-example/ui/components/badge";
import { Button } from "@code-fast-example/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@code-fast-example/ui/components/card";
import { useSuspenseQuery } from "@tanstack/react-query";
import Link from "next/link";

import { trpc } from "@/utils/trpc";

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

export default function DashboardContent() {
  const { data: stats } = useSuspenseQuery(trpc.invoice.dashboardStats.queryOptions());
  const { data: invoices } = useSuspenseQuery(trpc.invoice.list.queryOptions({}));

  const recentInvoices = invoices.slice(0, 5);

  return (
    <div className="container mx-auto max-w-5xl px-4 py-8">
      <div className="mb-8 flex items-center justify-between">
        <h1 className="text-2xl font-bold">Dashboard</h1>
        <Link href="/dashboard/invoices/new">
          <Button>Buat Invoice Baru</Button>
        </Link>
      </div>

      <div className="mb-8 grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle>Total Invoices</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{stats?.totalInvoices ?? 0}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Total Paid</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{formatCurrency(stats?.totalPaid ?? "0")}</p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Total Outstanding</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-2xl font-bold">{formatCurrency(stats?.totalOutstanding ?? "0")}</p>
          </CardContent>
        </Card>
      </div>

      <div>
        <h2 className="mb-4 text-lg font-semibold">Recent Invoices</h2>
        {recentInvoices.length === 0 ? (
          <p className="text-muted-foreground">No invoices yet. Create your first invoice!</p>
        ) : (
          <div className="space-y-2">
            {recentInvoices.map((invoice) => (
              <Link
                key={invoice.id}
                href={`/dashboard/invoices/${invoice.id}` as "/dashboard/invoices/[id]"}
                className="flex items-center justify-between rounded-md border p-3 transition-colors hover:bg-muted/50"
              >
                <div className="flex items-center gap-4">
                  <span className="font-medium">{invoice.invoiceNumber}</span>
                  <span className="text-muted-foreground">{invoice.clientName}</span>
                </div>
                <div className="flex items-center gap-4">
                  <span className="text-sm">{formatCurrency(invoice.total)}</span>
                  <Badge variant={statusVariant(invoice.status)}>{invoice.status}</Badge>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
