import { auth } from "@code-fast-example/auth";
import { headers } from "next/headers";
import { redirect } from "next/navigation";

export default async function InvoiceDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session?.user) {
    redirect("/login");
  }

  const { id } = await params;

  return (
    <div className="container mx-auto max-w-3xl px-4 py-8">
      <h1 className="text-2xl font-bold mb-8">Invoice Detail</h1>
      <p className="text-muted-foreground">Invoice {id} detail coming soon.</p>
    </div>
  );
}
