import { auth } from "@code-fast-example/auth";
import { db } from "@code-fast-example/db";
import { businessProfiles } from "@code-fast-example/db/schema/business-profile";
import { invoiceItems, invoices } from "@code-fast-example/db/schema/invoice";
import { renderToBuffer } from "@react-pdf/renderer";
import { and, eq, isNull } from "drizzle-orm";
import type { NextRequest } from "next/server";

import { InvoiceDocument, type InvoiceDocumentProps } from "@/lib/pdf/invoice-template";

export async function GET(request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const session = await auth.api.getSession({ headers: request.headers });
  if (!session?.user) {
    return new Response("Unauthorized", { status: 401 });
  }

  const { id } = await params;

  // Validate UUID format
  const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
  if (!uuidRegex.test(id)) {
    return new Response("Invalid invoice ID", { status: 400 });
  }

  const userId = session.user.id;

  // Fetch invoice scoped to user
  const [invoice] = await db
    .select()
    .from(invoices)
    .where(and(eq(invoices.id, id), eq(invoices.userId, userId), isNull(invoices.deletedAt)));

  if (!invoice) {
    return new Response("Invoice not found", { status: 404 });
  }

  // Fetch line items
  const items = await db
    .select()
    .from(invoiceItems)
    .where(eq(invoiceItems.invoiceId, invoice.id))
    .orderBy(invoiceItems.sortOrder);

  // Fetch business profile
  const [profile] = await db
    .select()
    .from(businessProfiles)
    .where(eq(businessProfiles.userId, userId));

  const currency = profile?.currency ?? "IDR";
  const locale = profile?.locale ?? "id-ID";

  const documentProps: InvoiceDocumentProps = {
    businessName: profile?.businessName ?? "My Business",
    businessAddress: profile?.address,
    businessEmail: profile?.email,
    businessPhone: profile?.phone,
    logoUrl: profile?.logoUrl,
    invoiceNumber: invoice.invoiceNumber,
    invoiceDate: invoice.invoiceDate,
    dueDate: invoice.dueDate,
    status: invoice.status,
    clientName: invoice.clientName,
    clientEmail: invoice.clientEmail,
    clientAddress: invoice.clientAddress,
    items: items.map((item) => ({
      description: item.description,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      subtotal: item.subtotal,
    })),
    subtotal: invoice.subtotal,
    discountPercent: invoice.discountPercent,
    discountAmount: invoice.discountAmount,
    taxPercent: invoice.taxPercent,
    taxAmount: invoice.taxAmount,
    total: invoice.total,
    notes: invoice.notes,
    currency,
    locale,
  };

  const buffer = await renderToBuffer(<InvoiceDocument {...documentProps} />);

  const safeFilename = invoice.invoiceNumber.replace(/[^a-zA-Z0-9._-]/g, "_");

  return new Response(buffer, {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${safeFilename}.pdf"`,
    },
  });
}
