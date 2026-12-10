"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { openCashSessionSchema, type OpenCashSessionValues } from "@/lib/validations/cash-session";
import { openCashSession } from "./actions";

export function OpenSessionForm({ locationId }: { locationId: string }) {
  const [submitting, setSubmitting] = useState(false);
  const router = useRouter();

  const form = useForm<OpenCashSessionValues>({
    resolver: zodResolver(openCashSessionSchema),
    defaultValues: { location_id: locationId, opening_balance: 0 },
  });

  async function onSubmit(values: OpenCashSessionValues) {
    setSubmitting(true);
    const result = await openCashSession(values);
    setSubmitting(false);

    if (!result.ok) {
      toast.error(result.error);
      return;
    }

    toast.success("Caja abierta.");
    router.refresh();
  }

  return (
    <Card className="max-w-sm">
      <CardHeader>
        <CardTitle>Abrir caja</CardTitle>
      </CardHeader>
      <CardContent>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="opening_balance"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Fondo inicial (€) *</FormLabel>
                  <FormControl>
                    <Input
                      type="number"
                      step="0.01"
                      min={0}
                      value={field.value}
                      onChange={(e) => field.onChange(e.target.value === "" ? 0 : Number(e.target.value))}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />
            <Button type="submit" disabled={submitting} className="w-full">
              {submitting ? "Abriendo…" : "Abrir caja"}
            </Button>
          </form>
        </Form>
      </CardContent>
    </Card>
  );
}
