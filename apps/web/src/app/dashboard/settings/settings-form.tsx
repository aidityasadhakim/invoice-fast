"use client";

import { Button } from "@code-fast-example/ui/components/button";
import { Input } from "@code-fast-example/ui/components/input";
import { Label } from "@code-fast-example/ui/components/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@code-fast-example/ui/components/select";
import { Separator } from "@code-fast-example/ui/components/separator";
import { Textarea } from "@code-fast-example/ui/components/textarea";
import { useForm } from "@tanstack/react-form";
import { useMutation, useSuspenseQuery } from "@tanstack/react-query";
import { toast } from "sonner";
import z from "zod";

import { queryClient, trpc } from "@/utils/trpc";

const CURRENCY_OPTIONS = [
  { value: "IDR", label: "IDR" },
  { value: "USD", label: "USD" },
  { value: "SGD", label: "SGD" },
  { value: "MYR", label: "MYR" },
];

const LOCALE_OPTIONS = [
  { value: "id-ID", label: "id-ID" },
  { value: "en-US", label: "en-US" },
];

const settingsSchema = z.object({
  businessName: z.string().min(1, "Business name is required"),
  address: z.string().optional(),
  email: z.string().email("Invalid email").optional().or(z.literal("")),
  phone: z.string().optional(),
  logoUrl: z.string().url("Invalid URL").optional().or(z.literal("")),
  currency: z.enum(["IDR", "USD", "SGD", "MYR"]),
  locale: z.enum(["id-ID", "en-US"]),
});

export default function SettingsForm() {
  const { data: profile } = useSuspenseQuery(trpc.businessProfile.get.queryOptions());

  const upsertMutation = useMutation(
    trpc.businessProfile.upsert.mutationOptions({
      onSuccess: () => {
        toast.success("Settings saved");
        queryClient.invalidateQueries(trpc.businessProfile.get.queryFilter());
      },
      onError: (error) => {
        toast.error(error.message);
      },
    }),
  );

  const form = useForm({
    defaultValues: {
      businessName: profile?.businessName ?? "",
      address: profile?.address ?? "",
      email: profile?.email ?? "",
      phone: profile?.phone ?? "",
      logoUrl: profile?.logoUrl ?? "",
      currency: (profile?.currency as "IDR" | "USD" | "SGD" | "MYR") ?? "IDR",
      locale: (profile?.locale as "id-ID" | "en-US") ?? "id-ID",
    },
    onSubmit: async ({ value }) => {
      const input: {
        businessName: string;
        address?: string;
        email?: string;
        phone?: string;
        logoUrl?: string;
        currency: "IDR" | "USD" | "SGD" | "MYR";
        locale: "id-ID" | "en-US";
      } = {
        businessName: value.businessName,
        currency: value.currency,
        locale: value.locale,
      };
      if (value.address) input.address = value.address;
      if (value.email) input.email = value.email;
      if (value.phone) input.phone = value.phone;
      if (value.logoUrl) input.logoUrl = value.logoUrl;
      await upsertMutation.mutateAsync(input);
    },
    validators: {
      onSubmit: settingsSchema,
    },
  });

  return (
    <div className="container mx-auto max-w-3xl px-4 py-8">
      <h1 className="mb-8 text-2xl font-bold">Business Profile Settings</h1>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          e.stopPropagation();
          form.handleSubmit();
        }}
        className="space-y-6"
      >
        <div className="space-y-4">
          <h2 className="text-lg font-semibold">Business Information</h2>

          <form.Field name="businessName">
            {(field) => (
              <div className="space-y-2">
                <Label htmlFor={field.name}>Business Name *</Label>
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

          <form.Field name="address">
            {(field) => (
              <div className="space-y-2">
                <Label htmlFor={field.name}>Address</Label>
                <Textarea
                  id={field.name}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                />
              </div>
            )}
          </form.Field>

          <div className="grid gap-4 sm:grid-cols-2">
            <form.Field name="email">
              {(field) => (
                <div className="space-y-2">
                  <Label htmlFor={field.name}>Email</Label>
                  <Input
                    id={field.name}
                    type="email"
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

            <form.Field name="phone">
              {(field) => (
                <div className="space-y-2">
                  <Label htmlFor={field.name}>Phone</Label>
                  <Input
                    id={field.name}
                    value={field.state.value}
                    onBlur={field.handleBlur}
                    onChange={(e) => field.handleChange(e.target.value)}
                  />
                </div>
              )}
            </form.Field>
          </div>

          <form.Field name="logoUrl">
            {(field) => (
              <div className="space-y-2">
                <Label htmlFor={field.name}>Logo URL</Label>
                <Input
                  id={field.name}
                  type="url"
                  placeholder="https://example.com/logo.png"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                />
                {field.state.value && (
                  <img
                    src={field.state.value}
                    alt="Logo preview"
                    className="mt-2 h-16 w-16 rounded-md border object-contain"
                    onError={(e) => {
                      (e.target as HTMLImageElement).style.display = "none";
                    }}
                    onLoad={(e) => {
                      (e.target as HTMLImageElement).style.display = "block";
                    }}
                  />
                )}
                {field.state.meta.errors.map((error) => (
                  <p key={error?.message} className="text-xs text-red-500">
                    {error?.message}
                  </p>
                ))}
              </div>
            )}
          </form.Field>
        </div>

        <Separator />

        <div className="space-y-4">
          <h2 className="text-lg font-semibold">Regional Settings</h2>

          <div className="grid gap-4 sm:grid-cols-2">
            <form.Field name="currency">
              {(field) => (
                <div className="space-y-2">
                  <Label>Currency</Label>
                  <Select
                    value={field.state.value}
                    onValueChange={(val) =>
                      field.handleChange(val as "IDR" | "USD" | "SGD" | "MYR")
                    }
                    items={CURRENCY_OPTIONS}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {CURRENCY_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </form.Field>

            <form.Field name="locale">
              {(field) => (
                <div className="space-y-2">
                  <Label>Locale</Label>
                  <Select
                    value={field.state.value}
                    onValueChange={(val) => field.handleChange(val as "id-ID" | "en-US")}
                    items={LOCALE_OPTIONS}
                  >
                    <SelectTrigger className="w-full">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {LOCALE_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              )}
            </form.Field>
          </div>
        </div>

        <form.Subscribe
          selector={(state) => ({ canSubmit: state.canSubmit, isSubmitting: state.isSubmitting })}
        >
          {({ canSubmit, isSubmitting }) => (
            <Button type="submit" disabled={!canSubmit || isSubmitting}>
              {isSubmitting ? "Saving..." : "Save Settings"}
            </Button>
          )}
        </form.Subscribe>
      </form>
    </div>
  );
}
