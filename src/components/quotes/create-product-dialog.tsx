"use client";

import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { createProductSchema, type CreateProductInput, type Product } from "@/lib/validations/quote";
import { toast } from "sonner";

interface CreateProductDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onProductCreated: (product: Product) => void;
}

export function CreateProductDialog({
  open,
  onOpenChange,
  onProductCreated,
}: CreateProductDialogProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm<CreateProductInput>({
    resolver: zodResolver(createProductSchema),
    defaultValues: {
      name: "",
      description: "",
      basePrice: 0,
      taxRate: 18,
      unit: "UND",
    },
  });

  const onSubmit = async (data: CreateProductInput) => {
    setIsSubmitting(true);

    try {
      const response = await fetch("/api/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nombre: data.name,
          descripcion: data.description,
          precio_base: data.basePrice,
          impuesto_por_defecto: data.taxRate,
          unidad: data.unit,
          activo: true,
        }),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Error al crear producto");
      }

      const result = await response.json();
      const createdProduct: Product = {
        id: result.data.id,
        name: result.data.nombre,
        description: result.data.descripcion,
        basePrice: parseFloat(result.data.precio_base),
        taxRate: parseFloat(result.data.impuesto_por_defecto),
        unit: result.data.unidad,
      };

      toast.success("Producto creado exitosamente");
      onProductCreated(createdProduct);
      reset();
      onOpenChange(false);
    } catch (error) {
      console.error("Error creating product:", error);
      toast.error(error instanceof Error ? error.message : "Error al crear producto");
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle>Crear Nuevo Producto</DialogTitle>
          <DialogDescription>
            Ingrese los detalles del nuevo producto. El producto será creado y agregado automáticamente a la línea
            actual.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="name">
              Nombre <span className="text-red-500">*</span>
            </Label>
            <Input
              id="name"
              {...register("name")}
              placeholder="Nombre del producto"
              className={errors.name ? "border-red-500" : ""}
            />
            {errors.name && <p className="text-sm text-red-500">{errors.name.message}</p>}
          </div>

          <div className="space-y-2">
            <Label htmlFor="description">Descripción</Label>
            <Textarea
              id="description"
              {...register("description")}
              placeholder="Descripción del producto (opcional)"
              rows={3}
            />
            {errors.description && <p className="text-sm text-red-500">{errors.description.message}</p>}
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <Label htmlFor="basePrice">
                Precio Base <span className="text-red-500">*</span>
              </Label>
              <Input
                id="basePrice"
                type="number"
                step="0.01"
                {...register("basePrice", { valueAsNumber: true })}
                placeholder="0.00"
                className={errors.basePrice ? "border-red-500" : ""}
              />
              {errors.basePrice && <p className="text-sm text-red-500">{errors.basePrice.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="taxRate">
                ITBIS (%) <span className="text-red-500">*</span>
              </Label>
              <Input
                id="taxRate"
                type="number"
                step="0.01"
                {...register("taxRate", { valueAsNumber: true })}
                placeholder="18"
                className={errors.taxRate ? "border-red-500" : ""}
              />
              {errors.taxRate && <p className="text-sm text-red-500">{errors.taxRate.message}</p>}
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor="unit">Unidad</Label>
            <Input id="unit" {...register("unit")} placeholder="UND" />
            {errors.unit && <p className="text-sm text-red-500">{errors.unit.message}</p>}
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)} disabled={isSubmitting}>
              Cancelar
            </Button>
            <Button type="submit" disabled={isSubmitting}>
              {isSubmitting ? "Creando..." : "Crear Producto"}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
