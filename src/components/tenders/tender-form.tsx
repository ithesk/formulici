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
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ProductServiceTable } from "@/components/shared/product-service-table";
import { TotalsBox } from "./totals-box";
import { createTenderSchema, type CreateTenderInput } from "@/lib/validations/tender";
import { toast } from "sonner";
import { FileText, Save, Send } from "lucide-react";

interface TenderFormProps {
  orgId: string;
  institutions?: Array<{ id: string; nombre: string }>;
  responsables?: Array<{ id: string; nombre: string }>;
  defaultResponsableId?: string;
}

const MODALIDAD_OPCIONES = [
  "Compras menores",
  "Licitación pública",
  "Comparación de precios",
  "Urgencia",
  "Subasta inversa",
];

export function TenderForm({ orgId, institutions = [], responsables = [], defaultResponsableId }: TenderFormProps) {
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);

  const methods = useForm<CreateTenderInput>({
    resolver: zodResolver(createTenderSchema),
    defaultValues: {
      org_id: orgId,
      titulo: "",
      institucion_id: undefined,
      num_proceso: "",
      modalidad: "",
      fecha_publicacion: "",
      fecha_cierre: "",
      observaciones: "",
      responsable_id: defaultResponsableId,
      estado: "borrador",
      items: [
        {
          descripcion: "",
          codigo_unspsc: "",
          unidad: "UND",
          cantidad: 1,
          precio_unitario: 0,
          impuestos: 18,
          notas: "",
        },
      ],
    },
  });

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors },
  } = methods;

  const items = watch("items");

  const onSubmit = async (data: CreateTenderInput) => {
    setIsSaving(true);

    try {
      const response = await fetch("/api/tenders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || "Error al guardar licitación");
      }

      const result = await response.json();
      toast.success("Licitación guardada exitosamente");

      // Redirect to tenders list or tender detail
      const tenderId = result?.data?.id ?? result?.data?.tender?.id;
      router.push(tenderId ? `/tenders/${tenderId}` : "/tenders");
      router.refresh();
    } catch (error) {
      console.error("Error saving tender:", error);
      toast.error(error instanceof Error ? error.message : "Error al guardar licitación");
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
            <CardTitle>Información del Proceso</CardTitle>
            <CardDescription>Complete los detalles del proceso de licitación</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="titulo">
                  Título del Proceso <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="titulo"
                  {...register("titulo")}
                  placeholder="Adquisición de equipos informáticos"
                  className={errors.titulo ? "border-red-500" : ""}
                />
                {errors.titulo && (
                  <p className="text-sm text-red-500">{errors.titulo.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="institucion_id">
                  Institución Convocante <span className="text-red-500">*</span>
                </Label>
                <Select
                  value={watch("institucion_id")}
                  onValueChange={(value) => setValue("institucion_id", value)}
                >
                  <SelectTrigger className={errors.institucion_id ? "border-red-500" : ""}>
                    <SelectValue placeholder="Seleccione una institución" />
                  </SelectTrigger>
                  <SelectContent>
                    {institutions.map((inst) => (
                      <SelectItem key={inst.id} value={inst.id}>
                        {inst.nombre}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {errors.institucion_id && (
                  <p className="text-sm text-red-500">{errors.institucion_id.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="num_proceso">
                  Número de Proceso <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="num_proceso"
                  {...register("num_proceso")}
                  placeholder="SNS-DAF-CM-2025-0090"
                  className={errors.num_proceso ? "border-red-500" : ""}
                />
                {errors.num_proceso && (
                  <p className="text-sm text-red-500">{errors.num_proceso.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="modalidad">Modalidad</Label>
                <Input
                  id="modalidad"
                  {...register("modalidad")}
                  list="modalidad-options"
                  placeholder="Tipo de proceso (ej. Compras menores)"
                />
                <datalist id="modalidad-options">
                  {MODALIDAD_OPCIONES.map((option) => (
                    <option key={option} value={option} />
                  ))}
                </datalist>
              </div>

              <div className="space-y-2">
                <Label htmlFor="fecha_publicacion">Fecha de Publicación</Label>
                <Input
                  id="fecha_publicacion"
                  type="date"
                  {...register("fecha_publicacion")}
                  className={errors.fecha_publicacion ? "border-red-500" : ""}
                />
                {errors.fecha_publicacion && (
                  <p className="text-sm text-red-500">{errors.fecha_publicacion.message}</p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="fecha_cierre">
                  Fecha Límite de Presentación <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="fecha_cierre"
                  type="date"
                  {...register("fecha_cierre")}
                  className={errors.fecha_cierre ? "border-red-500" : ""}
                />
                {errors.fecha_cierre && (
                  <p className="text-sm text-red-500">{errors.fecha_cierre.message}</p>
                )}
              </div>

              {responsables.length > 0 && (
                <div className="space-y-2">
                  <Label htmlFor="responsable_id">Responsable Interno</Label>
                  <Select
                    value={watch("responsable_id")}
                    onValueChange={(value) => setValue("responsable_id", value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Seleccione un responsable" />
                    </SelectTrigger>
                    <SelectContent>
                      {responsables.map((resp) => (
                        <SelectItem key={resp.id} value={resp.id}>
                          {resp.nombre}
                        </SelectItem>
                      ))}
                      <SelectItem value="__none__">Sin responsable asignado</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="observaciones">Observaciones y Notas Internas</Label>
              <Textarea
                id="observaciones"
                {...register("observaciones")}
                placeholder="Notas relevantes, documentos pendientes, observaciones internas..."
                rows={3}
              />
            </div>
          </CardContent>
        </Card>

        {/* Items Section (Economic Proposal) */}
        <Card>
          <CardHeader>
            <CardTitle>Propuesta Económica</CardTitle>
            <CardDescription>
              Agregue los ítems de la propuesta económica. Puede buscar productos existentes o crear nuevos
              directamente desde la tabla.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ProductServiceTable
              fieldName="items"
              showUnspscCode={true}
              minLines={1}
            />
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
                  {isSaving ? "Guardando..." : "Guardar Licitación"}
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
            <TotalsBox items={items} currency="DOP" />
          </div>
        </div>
      </form>
    </FormProvider>
  );
}
