"use client";

import { Button } from "@code-fast-example/ui/components/button";
import { Input } from "@code-fast-example/ui/components/input";
import { Label } from "@code-fast-example/ui/components/label";
import { Separator } from "@code-fast-example/ui/components/separator";
import { Textarea } from "@code-fast-example/ui/components/textarea";
import { useForm } from "@tanstack/react-form";
import { Trash2Icon } from "lucide-react";
import z from "zod";

const lineItemSchema = z.object({
  description: z.string().min(1, "Description is required"),
  quantity: z.string().min(1, "Required"),
  unitPrice: z.string().min(1, "Required"),
  subtotal: z.string(),
  sortOrder: z.number(),
});

const invoiceFormSchema = z.object({
  clientName: z.string().min(1, "Client name is required"),
  clientEmail: z.string().email("Invalid email").optional().or(z.literal("")),
  clientAddress: z.string().optional(),
  invoiceDate: z.string().min(1, "Invoice date is required"),
  dueDate: z.string().min(1, "Due date is required"),
  discountPercent: z.string(),
  taxPercent: z.string(),
  notes: z.string().optional(),
  items: z.array(lineItemSchema).min(1, "At least one item is required"),
});

function formatDate(date: Date): string {
  return date.toISOString().split("T")[0];
}

function calcLineSubtotal(qty: string, price: string): string {
  const q = Number.parseFloat(qty) || 0;
  const p = Number.parseFloat(price) || 0;
  return (q * p).toFixed(2);
}

function formatCurrency(value: number): string {
  return new Intl.NumberFormat("id-ID", {
    style: "currency",
    currency: "IDR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(value);
}

interface LineItem {
  description: string;
  quantity: string;
  unitPrice: string;
  subtotal: string;
  sortOrder: number;
}

interface InvoiceFormData {
  clientName: string;
  clientEmail?: string | null;
  clientAddress?: string | null;
  invoiceDate: string;
  dueDate: string;
  discountPercent: string;
  taxPercent: string;
  notes?: string | null;
  items: LineItem[];
}

interface InvoiceFormProps {
  mode: "create" | "edit";
  initialData?: InvoiceFormData;
  onSubmit: (data: InvoiceFormData) => Promise<void>;
}

const emptyItem: LineItem = {
  description: "",
  quantity: "1",
  unitPrice: "0",
  subtotal: "0.00",
  sortOrder: 0,
};

export default function InvoiceForm({ mode, initialData, onSubmit }: InvoiceFormProps) {
  const today = formatDate(new Date());
  const defaultDueDate = formatDate(new Date(Date.now() + 14 * 24 * 60 * 60 * 1000));

  const form = useForm({
    defaultValues: {
      clientName: initialData?.clientName ?? "",
      clientEmail: initialData?.clientEmail ?? "",
      clientAddress: initialData?.clientAddress ?? "",
      invoiceDate: initialData?.invoiceDate ?? today,
      dueDate: initialData?.dueDate ?? defaultDueDate,
      discountPercent: initialData?.discountPercent ?? "0",
      taxPercent: initialData?.taxPercent ?? "0",
      notes: initialData?.notes ?? "",
      items: initialData?.items?.length
        ? initialData.items.map((item, i) => ({
            description: item.description,
            quantity: item.quantity,
            unitPrice: item.unitPrice,
            subtotal: item.subtotal,
            sortOrder: item.sortOrder ?? i,
          }))
        : [{ ...emptyItem }],
    },
    onSubmit: async ({ value }) => {
      const items = value.items.map((item, i) => ({
        ...item,
        subtotal: calcLineSubtotal(item.quantity, item.unitPrice),
        sortOrder: i,
      }));
      await onSubmit({
        clientName: value.clientName,
        clientEmail: value.clientEmail || undefined,
        clientAddress: value.clientAddress || undefined,
        invoiceDate: value.invoiceDate,
        dueDate: value.dueDate,
        discountPercent: value.discountPercent,
        taxPercent: value.taxPercent,
        notes: value.notes || undefined,
        items,
      });
    },
    validators: {
      onSubmit: invoiceFormSchema,
    },
  });

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        e.stopPropagation();
        form.handleSubmit();
      }}
      className="space-y-6"
    >
      {/* Client Info */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Client Information</h2>
        <form.Field name="clientName">
          {(field) => (
            <div className="space-y-2">
              <Label htmlFor={field.name}>Client Name *</Label>
              <Input
                id={field.name}
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
              />
              {field.state.meta.errors.map((error) => (
                <p key={error?.message} className="text-xs text-red-500">
                  {error?.message}
                </p>
              ))}
            </div>
          )}
        </form.Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <form.Field name="clientEmail">
            {(field) => (
              <div className="space-y-2">
                <Label htmlFor={field.name}>Client Email</Label>
                <Input
                  id={field.name}
                  type="email"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                />
              </div>
            )}
          </form.Field>
          <form.Field name="clientAddress">
            {(field) => (
              <div className="space-y-2">
                <Label htmlFor={field.name}>Client Address</Label>
                <Textarea
                  id={field.name}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                />
              </div>
            )}
          </form.Field>
        </div>
      </div>

      <Separator />

      {/* Dates */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Dates</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <form.Field name="invoiceDate">
            {(field) => (
              <div className="space-y-2">
                <Label htmlFor={field.name}>Invoice Date *</Label>
                <Input
                  id={field.name}
                  type="date"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                />
              </div>
            )}
          </form.Field>
          <form.Field name="dueDate">
            {(field) => (
              <div className="space-y-2">
                <Label htmlFor={field.name}>Due Date *</Label>
                <Input
                  id={field.name}
                  type="date"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                />
              </div>
            )}
          </form.Field>
        </div>
      </div>

      <Separator />

      {/* Line Items */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Line Items</h2>
        <form.Field name="items" mode="array">
          {(itemsField) => (
            <div className="space-y-3">
              {itemsField.state.value.map((_, index) => (
                <LineItemRow
                  key={`item-${index}`}
                  form={form}
                  index={index}
                  canRemove={itemsField.state.value.length > 1}
                  onRemove={() => itemsField.removeValue(index)}
                />
              ))}
              <Button
                type="button"
                variant="outline"
                onClick={() =>
                  itemsField.pushValue({
                    ...emptyItem,
                    sortOrder: itemsField.state.value.length,
                  })
                }
              >
                + Add Item
              </Button>
            </div>
          )}
        </form.Field>
      </div>

      <Separator />

      {/* Totals */}
      <div className="space-y-4">
        <h2 className="text-lg font-semibold">Totals</h2>
        <div className="grid gap-4 sm:grid-cols-2">
          <form.Field name="discountPercent">
            {(field) => (
              <div className="space-y-2">
                <Label htmlFor={field.name}>Discount (%)</Label>
                <Input
                  id={field.name}
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                />
              </div>
            )}
          </form.Field>
          <form.Field name="taxPercent">
            {(field) => (
              <div className="space-y-2">
                <Label htmlFor={field.name}>Tax (%)</Label>
                <Input
                  id={field.name}
                  type="number"
                  min="0"
                  max="100"
                  step="0.01"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                />
              </div>
            )}
          </form.Field>
        </div>

        <form.Subscribe
          selector={(state) => ({
            items: state.values.items,
            discountPercent: state.values.discountPercent,
            taxPercent: state.values.taxPercent,
          })}
        >
          {({ items, discountPercent, taxPercent }) => {
            const subtotal = items.reduce(
              (sum, item) =>
                sum +
                (Number.parseFloat(item.quantity) || 0) * (Number.parseFloat(item.unitPrice) || 0),
              0,
            );
            const discountAmount = subtotal * ((Number.parseFloat(discountPercent) || 0) / 100);
            const taxAmount =
              (subtotal - discountAmount) * ((Number.parseFloat(taxPercent) || 0) / 100);
            const total = subtotal - discountAmount + taxAmount;

            return (
              <div className="rounded-md border p-4 space-y-2 text-sm">
                <div className="flex justify-between">
                  <span>Subtotal</span>
                  <span>{formatCurrency(subtotal)}</span>
                </div>
                {discountAmount > 0 && (
                  <div className="flex justify-between text-muted-foreground">
                    <span>Discount ({discountPercent}%)</span>
                    <span>-{formatCurrency(discountAmount)}</span>
                  </div>
                )}
                {taxAmount > 0 && (
                  <div className="flex justify-between text-muted-foreground">
                    <span>Tax ({taxPercent}%)</span>
                    <span>+{formatCurrency(taxAmount)}</span>
                  </div>
                )}
                <Separator />
                <div className="flex justify-between font-bold text-base">
                  <span>Total</span>
                  <span>{formatCurrency(total)}</span>
                </div>
              </div>
            );
          }}
        </form.Subscribe>
      </div>

      <Separator />

      {/* Notes */}
      <div className="space-y-4">
        <form.Field name="notes">
          {(field) => (
            <div className="space-y-2">
              <Label htmlFor={field.name}>Notes</Label>
              <Textarea
                id={field.name}
                placeholder="Optional notes for the client..."
                value={field.state.value}
                onBlur={field.handleBlur}
                onChange={(e) => field.handleChange(e.target.value)}
              />
            </div>
          )}
        </form.Field>
      </div>

      {/* Submit */}
      <form.Subscribe
        selector={(state) => ({
          canSubmit: state.canSubmit,
          isSubmitting: state.isSubmitting,
        })}
      >
        {({ canSubmit, isSubmitting }) => (
          <Button type="submit" disabled={!canSubmit || isSubmitting}>
            {isSubmitting ? "Saving..." : mode === "create" ? "Create Invoice" : "Update Invoice"}
          </Button>
        )}
      </form.Subscribe>
    </form>
  );
}

function LineItemRow({
  form,
  index,
  canRemove,
  onRemove,
}: {
  form: ReturnType<typeof useForm>;
  index: number;
  canRemove: boolean;
  onRemove: () => void;
}) {
  return (
    <div className="grid grid-cols-[1fr_80px_100px_100px_auto] items-end gap-2">
      <form.Field name={`items[${index}].description`}>
        {(field) => (
          <div className="space-y-1">
            {index === 0 && <Label className="text-xs">Description</Label>}
            <Input
              placeholder="Item description"
              value={field.state.value as string}
              onBlur={field.handleBlur}
              onChange={(e) => field.handleChange(e.target.value)}
            />
          </div>
        )}
      </form.Field>
      <form.Field name={`items[${index}].quantity`}>
        {(field) => (
          <div className="space-y-1">
            {index === 0 && <Label className="text-xs">Qty</Label>}
            <Input
              type="number"
              min="0"
              step="0.01"
              value={field.state.value as string}
              onBlur={field.handleBlur}
              onChange={(e) => field.handleChange(e.target.value)}
            />
          </div>
        )}
      </form.Field>
      <form.Field name={`items[${index}].unitPrice`}>
        {(field) => (
          <div className="space-y-1">
            {index === 0 && <Label className="text-xs">Unit Price</Label>}
            <Input
              type="number"
              min="0"
              step="0.01"
              value={field.state.value as string}
              onBlur={field.handleBlur}
              onChange={(e) => field.handleChange(e.target.value)}
            />
          </div>
        )}
      </form.Field>
      <form.Subscribe
        selector={(state) => {
          const item = state.values.items[index];
          if (!item) return "0.00";
          return calcLineSubtotal(item.quantity, item.unitPrice);
        }}
      >
        {(subtotal) => (
          <div className="space-y-1">
            {index === 0 && <Label className="text-xs">Subtotal</Label>}
            <div className="flex h-8 items-center px-2 text-sm text-muted-foreground">
              {formatCurrency(Number.parseFloat(subtotal))}
            </div>
          </div>
        )}
      </form.Subscribe>
      <div className={index === 0 ? "mt-5" : ""}>
        <Button
          type="button"
          variant="ghost"
          size="icon-sm"
          disabled={!canRemove}
          onClick={onRemove}
        >
          <Trash2Icon className="size-4" />
        </Button>
      </div>
    </div>
  );
}
