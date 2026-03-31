export type InvoiceStatus = "draft" | "sent" | "paid";

export function statusVariant(status: InvoiceStatus) {
  switch (status) {
    case "paid":
      return "default" as const;
    case "sent":
      return "secondary" as const;
    case "draft":
      return "outline" as const;
  }
}
