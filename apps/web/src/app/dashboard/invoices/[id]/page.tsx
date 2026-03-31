import { auth } from "@code-fast-example/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import InvoiceDetail from "./invoice-detail";

export default async function InvoiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/login");
  }

  const { id } = await params;

  return <InvoiceDetail id={id} />;
}
