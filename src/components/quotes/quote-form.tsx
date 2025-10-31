"use client";

import { useState } from "react";
import { useForm, FormProvider } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { QuoteLinesTable } from "./quote-lines-table";
import { TotalsBox } from "./totals-box";
import { quoteFormSchema, type QuoteFormData } from "@/lib/validations/quote";
import { toast } from "sonner";
import { FileText, Save, Send } from "lucide-react";

export function QuoteForm() {
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);

  const methods = useForm<QuoteFormData>({
    resolver: zodResolver(quoteFormSchema),
    defaultValues: {
      clientId: "",
      clientName: "",
      date: new Date(),
      currency: "DOP",
      tenderId: "",
      tenderName: "",
      notes: "",
      lines: [
        {
          productId: "",
          productName: "",
          description: "",
          quantity: 1,
          unitPrice: 0,
          discount: 0,
          taxRate: 18,
          unit: "UND",
        },
      ],
    },
  });

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = methods;

  const lines = watch("lines");

  const onSubmit = async (data: QuoteFormData) => {
    setIsSaving(true);

    try {
      const response = await fetch("/api/quotes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Error al guardar cotización");
      }

      const result = await response.json();
      toast.success("Cotización guardada exitosamente");

      // Redirect to quotes list or quote detail
      router.push("/quotes");
    } catch (error) {
      console.error("Error saving quote:", error);
      toast.error(error instanceof Error ? error.message : "Error al guardar cotización");
    } finally {
      setIsSaving(false);
    }
  };

  const handleGeneratePDF = () => {
    toast.info("Función de generación de PDF próximamente disponible");
  };

  const handleSend = () => {
    toast.info("Función de envío próximamente disponible");
  };

  return (
    <FormProvider {...methods}>
      <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
        {/* Header Section */}
        <Card>
          <CardHeader>
            <CardTitle>Información General</CardTitle>
            <CardDescription>Complete los detalles de la cotización</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="clientName">
                  Cliente <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="clientName"
                  {...register("clientName")}
                  placeholder="Nombre del cliente"
                  className={errors.clientName ? "border-red-500" : ""}
                />
                {errors.clientName && (
                  <p className="text-sm text-red-500">{errors.clientName.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="date">
                  Fecha <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="date"
                  type="date"
                  {...register("date", {
                    setValueAs: (value) => (value ? new Date(value) : new Date()),
                  })}
                  defaultValue={new Date().toISOString().split("T")[0]}
                  className={errors.date ? "border-red-500" : ""}
                />
                {errors.date && <p className="text-sm text-red-500">{errors.date.message}</p>}
              </div>

              <div className="space-y-2">
                <Label htmlFor="currency">Moneda</Label>
                <Input id="currency" {...register("currency")} placeholder="DOP" />
              </div>

              <div className="space-y-2">
                <Label htmlFor="tenderName">Licitación (Opcional)</Label>
                <Input
                  id="tenderName"
                  {...register("tenderName")}
                  placeholder="Nombre de la licitación"
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label htmlFor="notes">Notas</Label>
              <Textarea
                id="notes"
                {...register("notes")}
                placeholder="Notas adicionales (opcional)"
                rows={3}
              />
            </div>
          </CardContent>
        </Card>

        {/* Quote Lines Section */}
        <Card>
          <CardHeader>
            <CardTitle>Productos y Servicios</CardTitle>
            <CardDescription>
              Agregue los productos y servicios a cotizar. Puede buscar productos existentes o crear nuevos
              directamente desde la tabla.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <QuoteLinesTable />
          </CardContent>
        </Card>

        {/* Totals and Actions */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="lg:col-span-2">
            <Card>
              <CardHeader>
                <CardTitle>Acciones</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3">
                <Button
                  type="submit"
                  className="w-full bg-blue-600 hover:bg-blue-700"
                  disabled={isSaving}
                >
                  <Save className="mr-2 h-4 w-4" />
                  {isSaving ? "Guardando..." : "Guardar Borrador"}
                </Button>

                <div className="grid grid-cols-2 gap-3">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleGeneratePDF}
                    disabled={isSaving}
                  >
                    <FileText className="mr-2 h-4 w-4" />
                    Generar PDF
                  </Button>

                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleSend}
                    disabled={isSaving}
                  >
                    <Send className="mr-2 h-4 w-4" />
                    Enviar
                  </Button>
                </div>

                <p className="text-sm text-gray-500">
                  Los botones de "Generar PDF" y "Enviar" estarán disponibles próximamente.
                </p>
              </CardContent>
            </Card>
          </div>

          <div>
            <TotalsBox lines={lines} currency="DOP" />
          </div>
        </div>
      </form>
    </FormProvider>
  );
}
