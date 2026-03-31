import { auth } from "@code-fast-example/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

import NewInvoiceContent from "./new-invoice-content";

export default async function NewInvoicePage() {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/login");
  }

  return <NewInvoiceContent />;
}
