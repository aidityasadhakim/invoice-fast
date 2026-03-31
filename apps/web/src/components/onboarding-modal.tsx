"use client";

import { Button } from "@code-fast-example/ui/components/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@code-fast-example/ui/components/dialog";
import { Input } from "@code-fast-example/ui/components/input";
import { Label } from "@code-fast-example/ui/components/label";
import { useForm } from "@tanstack/react-form";
import { useMutation } from "@tanstack/react-query";
import { toast } from "sonner";
import z from "zod";

import { queryClient, trpc } from "@/utils/trpc";

export default function OnboardingModal({ open }: { open: boolean }) {
  const upsertMutation = useMutation(
    trpc.businessProfile.upsert.mutationOptions({
      onSuccess: () => {
        toast.success("Business profile created!");
        queryClient.invalidateQueries(trpc.businessProfile.get.queryFilter());
      },
      onError: (error) => {
        toast.error(error.message);
      },
    }),
  );

  const form = useForm({
    defaultValues: {
      businessName: "",
    },
    onSubmit: async ({ value }) => {
      await upsertMutation.mutateAsync({ businessName: value.businessName });
    },
    validators: {
      onSubmit: z.object({
        businessName: z.string().min(1, "Business name is required"),
      }),
    },
  });

  return (
    <Dialog
      open={open}
      onOpenChange={(_open, eventDetails) => {
        eventDetails.cancel();
      }}
    >
      <DialogContent showCloseButton={false}>
        <DialogHeader>
          <DialogTitle>Welcome to InvoiceFast</DialogTitle>
          <DialogDescription>
            Enter your business name to get started. You can update other details later in Settings.
          </DialogDescription>
        </DialogHeader>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            e.stopPropagation();
            form.handleSubmit();
          }}
          className="space-y-4"
        >
          <form.Field name="businessName">
            {(field) => (
              <div className="space-y-2">
                <Label htmlFor={field.name}>Business Name</Label>
                <Input
                  id={field.name}
                  name={field.name}
                  placeholder="e.g. Acme Corp"
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(e) => field.handleChange(e.target.value)}
                />
                {field.state.meta.errors.map((error) => (
                  <p key={error?.message} className="text-sm text-red-500">
                    {error?.message}
                  </p>
                ))}
              </div>
            )}
          </form.Field>
          <form.Subscribe
            selector={(state) => ({
              canSubmit: state.canSubmit,
              isSubmitting: state.isSubmitting,
            })}
          >
            {({ canSubmit, isSubmitting }) => (
              <Button type="submit" className="w-full" disabled={!canSubmit || isSubmitting}>
                {isSubmitting ? "Creating..." : "Get Started"}
              </Button>
            )}
          </form.Subscribe>
        </form>
      </DialogContent>
    </Dialog>
  );
}
