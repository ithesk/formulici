"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { Loader2 } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Form,
  FormControl,
  FormDescription,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { createProductSchema, type CreateProductInput } from "@/lib/validations/product";
import type { Product } from "@/types/database";

interface ProductCreateModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onProductCreated: (product: Product) => void;
  orgId: string;
  defaultValues?: {
    nombre?: string;
    codigo_unspsc?: string;
  };
}

const UNIDADES_COMUNES = [
  "Unidad",
  "Pieza",
  "Caja",
  "Paquete",
  "Metro",
  "Metro cuadrado",
  "Metro cúbico",
  "Kilogramo",
  "Litro",
  "Galón",
  "Servicio",
  "Hora",
  "Día",
  "Mes",
  "Año",
];

export function ProductCreateModal({
  open,
  onOpenChange,
  onProductCreated,
  orgId,
  defaultValues,
}: ProductCreateModalProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const form = useForm<CreateProductInput>({
    resolver: zodResolver(createProductSchema),
    defaultValues: {
      org_id: orgId,
      nombre: defaultValues?.nombre || "",
      descripcion: "",
      codigo_unspsc: defaultValues?.codigo_unspsc || "",
      categoria: "",
      unidad: "Unidad",
      precio_base: 0,
      impuesto_por_defecto: 18, // ITBIS por defecto en República Dominicana
      activo: true,
    },
  });

  const onSubmit = async (data: CreateProductInput) => {
    setIsSubmitting(true);
    try {
      const response = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "No se pudo crear el producto");
      }

      const result = await response.json();
      toast.success("Producto creado exitosamente");
      onProductCreated(result.data);
      onOpenChange(false);
      form.reset();
    } catch (error) {
      console.error("[ProductCreateModal] Error:", error);
      toast.error(
        error instanceof Error ? error.message : "Error al crear el producto"
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-[600px]">
        <DialogHeader>
          <DialogTitle>Crear nuevo producto</DialogTitle>
          <DialogDescription>
            Agrega un nuevo producto o servicio a tu catálogo. Este se guardará para futuras
            licitaciones.
          </DialogDescription>
        </DialogHeader>

        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
            <FormField
              control={form.control}
              name="nombre"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Nombre del producto *</FormLabel>
                  <FormControl>
                    <Input
                      placeholder="Laptop HP ProBook 450 G10"
                      {...field}
                      disabled={isSubmitting}
                    />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="descripcion"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>Descripción</FormLabel>
                  <FormControl>
                    <Textarea
                      placeholder="Especificaciones técnicas, características principales..."
                      rows={3}
                      {...field}
                      disabled={isSubmitting}
                    />
                  </FormControl>
                  <FormDescription>
                    Descripción detallada del producto o servicio
                  </FormDescription>
                  <FormMessage />
                </FormItem>
              )}
            />

            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="codigo_unspsc"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Código UNSPSC</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="43211503"
                        {...field}
                        disabled={isSubmitting}
                      />
                    </FormControl>
                    <FormDescription>Código de clasificación estándar</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="categoria"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Categoría</FormLabel>
                    <FormControl>
                      <Input
                        placeholder="Equipos informáticos"
                        {...field}
                        disabled={isSubmitting}
                      />
                    </FormControl>
                    <FormDescription>Grupo o categoría del producto</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="unidad"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Unidad de medida *</FormLabel>
                    <FormControl>
                      <Input
                        list="unidades-comunes"
                        placeholder="Unidad"
                        {...field}
                        disabled={isSubmitting}
                      />
                    </FormControl>
                    <datalist id="unidades-comunes">
                      {UNIDADES_COMUNES.map((unidad) => (
                        <option key={unidad} value={unidad} />
                      ))}
                    </datalist>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="precio_base"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Precio base</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="0.00"
                        {...field}
                        value={field.value ?? 0}
                        onChange={(e) => {
                          const value = e.target.valueAsNumber;
                          field.onChange(Number.isNaN(value) ? 0 : value);
                        }}
                        disabled={isSubmitting}
                      />
                    </FormControl>
                    <FormDescription>Precio unitario de referencia</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />

              <FormField
                control={form.control}
                name="impuesto_por_defecto"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Impuesto por defecto (%)</FormLabel>
                    <FormControl>
                      <Input
                        type="number"
                        min="0"
                        max="100"
                        step="0.01"
                        placeholder="18"
                        {...field}
                        value={field.value ?? 0}
                        onChange={(e) => {
                          const value = e.target.valueAsNumber;
                          field.onChange(Number.isNaN(value) ? 0 : value);
                        }}
                        disabled={isSubmitting}
                      />
                    </FormControl>
                    <FormDescription>ITBIS u otro impuesto aplicable</FormDescription>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => onOpenChange(false)}
                disabled={isSubmitting}
              >
                Cancelar
              </Button>
              <Button type="submit" disabled={isSubmitting}>
                {isSubmitting && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                Crear producto
              </Button>
            </DialogFooter>
          </form>
        </Form>
      </DialogContent>
    </Dialog>
  );
}
