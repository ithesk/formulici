"use client";

import { useEffect, useState } from "react";

import { useRouter } from "next/navigation";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { FormProvider } from "react-hook-form";
import { toast } from "sonner";

import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Form, FormControl, FormDescription, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { isEditableState, TENDER_STATE_LABELS } from "@/lib/utils/tenders";
import { createTenderSchema, type CreateTenderInput, type TenderItemInput } from "@/lib/validations/tender";
import type { OrgInstitution, TenderDetail, TenderEstado } from "@/types/database";

import { InstitutionPicker } from "./institution-picker";
import { TenderItemsTable } from "./tender-items-table";
import { TenderProposalSection } from "./tender-proposal-section";

type Responsable = {
  id: string;
  nombre: string;
};

type TenderFormProps = {
  mode: "create" | "edit";
  orgId: string;
  responsables: Responsable[];
  initialTender?: TenderDetail | null;
  showProcessFields?: boolean;
  defaultResponsableId?: string;
};

const DEFAULT_ITEM: TenderItemInput = {
  descripcion: "",
  unidad: "Unidad",
  cantidad: 1,
  precio_unitario: 0,
  impuestos: 0,
  notas: "",
};

const MODALIDAD_OPCIONES = [
  "Compras menores",
  "Licitación pública",
  "Comparación de precios",
  "Urgencia",
  "Subasta inversa",
];

function calculateItemTotal(item: TenderItemInput) {
  const cantidad = Number(item.cantidad ?? 0);
  const precio = Number(item.precio_unitario ?? 0);
  const impuestos = Number(item.impuestos ?? 0);
  const subtotal = cantidad * precio;
  const total = subtotal * (1 + impuestos / 100);
  return Number.isFinite(total) ? total : 0;
}

export function TenderForm({
  mode,
  orgId,
  responsables,
  initialTender,
  showProcessFields = true,
  defaultResponsableId,
}: TenderFormProps) {
  const router = useRouter();
  const NO_RESPONSABLE_VALUE = "__none__";
  const [selectedInstitution, setSelectedInstitution] = useState<OrgInstitution | null>(
    initialTender?.org_institutions ?? null,
  );

  const form = useForm<CreateTenderInput>({
    resolver: zodResolver(createTenderSchema),
    defaultValues: {
      org_id: orgId,
      titulo: initialTender?.titulo ?? "",
      institucion_id: initialTender?.institucion_id ?? initialTender?.org_institutions?.id ?? undefined,
      num_proceso: initialTender?.num_proceso ?? "",
      modalidad: initialTender?.modalidad ?? "",
      fecha_publicacion: initialTender?.fecha_publicacion ?? "",
      fecha_cierre: initialTender?.fecha_cierre ?? "",
      observaciones: initialTender?.observaciones ?? "",
      responsable_id: initialTender?.responsable_id ?? defaultResponsableId ?? undefined,
      estado: initialTender?.estado ?? "borrador",
      items: initialTender?.tender_items?.map((item) => ({
        id: item.id,
        descripcion: item.descripcion,
        unidad: item.unidad,
        cantidad: Number(item.cantidad ?? 1),
        precio_unitario: Number(item.precio_unitario ?? 0),
        impuestos: Number(item.impuestos ?? 0),
        notas: item.notas ?? "",
      })) ?? [DEFAULT_ITEM],
    },
  });

  useEffect(() => {
    if (initialTender && mode === "edit") {
      form.reset({
        org_id: orgId,
        titulo: initialTender.titulo ?? "",
        institucion_id: initialTender.institucion_id ?? initialTender.org_institutions?.id ?? undefined,
        num_proceso: initialTender.num_proceso ?? "",
        modalidad: initialTender.modalidad ?? "",
        fecha_publicacion: initialTender.fecha_publicacion ?? "",
        fecha_cierre: initialTender.fecha_cierre ?? "",
        observaciones: initialTender.observaciones ?? "",
        responsable_id: initialTender.responsable_id ?? undefined,
        estado: initialTender.estado ?? "borrador",
        items: initialTender.tender_items?.map((item) => ({
          id: item.id,
          descripcion: item.descripcion,
          unidad: item.unidad,
          cantidad: Number(item.cantidad ?? 1),
          precio_unitario: Number(item.precio_unitario ?? 0),
          impuestos: Number(item.impuestos ?? 0),
          notas: item.notas ?? "",
        })) ?? [DEFAULT_ITEM],
      });
      setSelectedInstitution(initialTender.org_institutions ?? null);
    }
  }, [form, initialTender, mode, orgId]);

  const estadoActual = form.watch("estado");
  const editable = mode === "create" ? true : isEditableState((estadoActual ?? "borrador") as TenderEstado);
  const isItemsOnly = !showProcessFields;

  const onSubmit = async (data: CreateTenderInput) => {
    try {
      if (!data.institucion_id) {
        toast.error("Selecciona la institución convocante para la licitación.");
        return;
      }

      if (mode === "create") {
        const response = await fetch("/api/tenders", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });

        if (!response.ok) {
          const payload = await response.json().catch(() => ({}));
          throw new Error(payload.error ?? "No se pudo crear la licitación.");
        }

        const payload = await response.json().catch(() => ({}));
        const tenderId = payload?.data?.id ?? payload?.data?.tender?.id;

        toast.success("Licitación creada correctamente.");
        router.push(tenderId ? `/tenders/${tenderId}` : "/tenders");
        router.refresh();
      } else if (initialTender) {
        const response = await fetch(`/api/tenders/${initialTender.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(data),
        });

        if (!response.ok) {
          const payload = await response.json().catch(() => ({}));
          throw new Error(payload.error ?? "No se pudo actualizar la licitación.");
        }

        toast.success("Licitación actualizada correctamente.");
        router.push(`/tenders/${initialTender.id}`);
        router.refresh();
      }
    } catch (error) {
      console.error("[TenderForm] Error submitting tender:", error);
      toast.error("Ocurrió un problema guardando la licitación", {
        description: error instanceof Error ? error.message : "Intenta nuevamente.",
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-foreground text-2xl font-semibold">
            {mode === "create"
              ? "Nueva licitación"
              : isItemsOnly
                ? "Gestionar ítems de la licitación"
                : "Editar licitación"}
          </h1>
          <p className="text-muted-foreground text-sm">
            {isItemsOnly
              ? "Añade, actualiza o elimina partidas asociadas a este proceso."
              : "Completa la información del proceso y registra los ítems ofertados."}
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Badge variant="outline">
            Estado actual: {TENDER_STATE_LABELS[(estadoActual ?? "borrador") as TenderEstado]}
          </Badge>
        </div>
      </div>

      {!editable && (
        <Card className="border-amber-200 bg-amber-50">
          <CardContent className="py-4 text-sm text-amber-800">
            Esta licitación ya fue presentada o cerrada. Solo puedes actualizar el estado desde la vista de detalle.
          </CardContent>
        </Card>
      )}

      <FormProvider {...form}>
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-8">
            <input type="hidden" value={orgId} />

            {showProcessFields && (
              <Card>
                <CardHeader className="space-y-1">
                  <CardTitle className="text-base font-semibold">Datos del proceso</CardTitle>
                  <CardDescription>
                    Centraliza la información clave que necesitarás para preparar la oferta.
                  </CardDescription>
                </CardHeader>
                <CardContent className="grid gap-5 xl:grid-cols-[minmax(0,7fr),minmax(0,5fr)]">
                  <div className="grid gap-4 lg:grid-cols-2">
                    <FormField
                      control={form.control}
                      name="titulo"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Título del proceso</FormLabel>
                          <FormControl>
                            <Input placeholder="Adquisición de equipos informáticos" {...field} disabled={!editable} />
                          </FormControl>
                          <FormDescription>Usa un nombre fácil de reconocer por todo el equipo.</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="institucion_id"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Institución convocante</FormLabel>
                          <FormControl>
                            <InstitutionPicker
                              value={field.value}
                              disabled={!editable}
                              initialInstitution={selectedInstitution}
                              onSelect={(institution) => {
                                field.onChange(institution?.id ?? undefined);
                                setSelectedInstitution(institution);
                              }}
                            />
                          </FormControl>
                          <FormDescription>
                            Busca por nombre, RNC o contacto para asegurar que coincida con el proceso.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="num_proceso"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Número de proceso</FormLabel>
                          <FormControl className="max-w-[260px]">
                            <Input
                              placeholder="SNS-DAF-CM-2025-0090"
                              {...field}
                              disabled={!editable}
                              className="w-full"
                            />
                          </FormControl>
                          <FormDescription>Identificador oficial publicado por la institución.</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="modalidad"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Modalidad</FormLabel>
                          <FormControl className="max-w-[260px]">
                            <Input
                              list="modalidad-options"
                              placeholder="Tipo de proceso (ej. Compras menores)"
                              {...field}
                              disabled={!editable}
                              className="w-full"
                            />
                          </FormControl>
                          <datalist id="modalidad-options">
                            {MODALIDAD_OPCIONES.map((option) => (
                              <option key={option} value={option} />
                            ))}
                          </datalist>
                          <FormDescription>Selecciona una modalidad sugerida o ingrésala manualmente.</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="responsable_id"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Responsable interno</FormLabel>
                          <Select
                            onValueChange={(value) =>
                              field.onChange(value === NO_RESPONSABLE_VALUE ? undefined : value)
                            }
                            value={field.value ?? NO_RESPONSABLE_VALUE}
                            disabled={!editable || responsables.length === 0}
                          >
                            <FormControl>
                              <SelectTrigger>
                                <SelectValue placeholder="Selecciona un responsable" />
                              </SelectTrigger>
                            </FormControl>
                            <SelectContent>
                              {responsables.map((responsable) => (
                                <SelectItem key={responsable.id} value={responsable.id}>
                                  {responsable.nombre}
                                </SelectItem>
                              ))}
                              <SelectItem value={NO_RESPONSABLE_VALUE}>Sin responsable asignado</SelectItem>
                            </SelectContent>
                          </Select>
                          <FormDescription>
                            Recibirá recordatorios y será el contacto interno del proceso.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="fecha_publicacion"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Fecha de publicación</FormLabel>
                          <FormControl className="max-w-[220px]">
                            <Input
                              type="date"
                              {...field}
                              value={field.value ?? ""}
                              disabled={!editable}
                              className="w-full"
                            />
                          </FormControl>
                          <FormDescription>Marca el inicio oficial del proceso.</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />

                    <FormField
                      control={form.control}
                      name="fecha_cierre"
                      render={({ field }) => (
                        <FormItem>
                          <FormLabel>Fecha límite presentación</FormLabel>
                          <FormControl className="max-w-[220px]">
                            <Input type="date" {...field} disabled={!editable} className="w-full" />
                          </FormControl>
                          <FormDescription>Usa esta fecha para coordinar entregables y documentación.</FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </div>

                  <div className="space-y-4">
                    {selectedInstitution ? (
                      <div className="bg-background rounded-lg border p-4 text-sm">
                        <p className="text-foreground font-medium">Detalles de la institución</p>
                        <dl className="mt-3 space-y-2">
                          {selectedInstitution.rnc && (
                            <div className="flex items-start justify-between gap-4">
                              <dt className="text-muted-foreground">RNC</dt>
                              <dd className="text-foreground text-right">{selectedInstitution.rnc}</dd>
                            </div>
                          )}
                          {selectedInstitution.direccion && (
                            <div className="flex items-start justify-between gap-4">
                              <dt className="text-muted-foreground">Dirección</dt>
                              <dd className="text-foreground text-right">{selectedInstitution.direccion}</dd>
                            </div>
                          )}
                          {(selectedInstitution.contacto_nombre ||
                            selectedInstitution.contacto_telefono ||
                            selectedInstitution.contacto_email) && (
                            <div className="space-y-1">
                              {selectedInstitution.contacto_nombre && (
                                <p className="text-foreground">Contacto: {selectedInstitution.contacto_nombre}</p>
                              )}
                              {selectedInstitution.contacto_telefono && (
                                <p className="text-muted-foreground text-xs">
                                  Teléfono: {selectedInstitution.contacto_telefono}
                                </p>
                              )}
                              {selectedInstitution.contacto_email && (
                                <p className="text-muted-foreground text-xs">
                                  Correo: {selectedInstitution.contacto_email}
                                </p>
                              )}
                            </div>
                          )}
                        </dl>
                      </div>
                    ) : (
                      <div className="text-muted-foreground rounded-lg border border-dashed p-4 text-sm">
                        Selecciona una institución para mostrar los datos relevantes y contactos a mano.
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}

            <TenderProposalSection editable={editable} />

            {editable && (
              <div className="flex justify-end gap-2">
                <Button type="button" variant="outline" onClick={() => router.push("/tenders")}>
                  Cancelar
                </Button>
                <Button type="submit" disabled={form.formState.isSubmitting}>
                  {form.formState.isSubmitting
                    ? "Guardando..."
                    : mode === "create"
                      ? "Guardar licitación"
                      : isItemsOnly
                        ? "Actualizar ítems"
                        : "Actualizar licitación"}
                </Button>
              </div>
            )}

            <div className="mt-6">
              <Accordion type="single" collapsible>
                <AccordionItem value="notes">
                  <AccordionTrigger>Notas internas y comentarios</AccordionTrigger>
                  <AccordionContent>
                    <FormField
                      control={form.control}
                      name="observaciones"
                      render={({ field }) => (
                        <FormItem>
                          <FormControl>
                            <Textarea
                              placeholder="Notas relevantes, documentos pendientes, observaciones internas..."
                              className="min-h-[120px]"
                              {...field}
                              disabled={!editable}
                            />
                          </FormControl>
                          <FormDescription>
                            Visibles solo para tu equipo. Usalas para registrar acuerdos, riesgos o recordatorios.
                          </FormDescription>
                          <FormMessage />
                        </FormItem>
                      )}
                    />
                  </AccordionContent>
                </AccordionItem>
              </Accordion>
            </div>
          </form>
        </Form>
      </FormProvider>
    </div>
  );
}
