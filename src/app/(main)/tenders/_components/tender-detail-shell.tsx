"use client";

import { useCallback, useMemo, useState } from "react";

import { useRouter } from "next/navigation";

import { format } from "date-fns";
import { es } from "date-fns/locale";
import { toast } from "sonner";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Separator } from "@/components/ui/separator";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import {
  TENDER_STATE_LABELS,
  TENDER_STATE_COLORS,
  TENDER_STATES,
  isEditableState,
  isValidStatusTransition,
} from "@/lib/utils/tenders";
import type { TenderDetail, TenderEstado } from "@/types/database";

type Responsable = {
  id: string;
  nombre: string;
};

type TenderDetailShellProps = {
  orgId: string;
  tender: TenderDetail;
  responsables: Responsable[];
};

function formatDate(value: string | null | undefined) {
  if (!value) {
    return "-";
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return format(parsed, "dd MMM yyyy", { locale: es });
}

function formatCurrency(value: number | string | null | undefined) {
  const amount = Number.parseFloat(String(value ?? "0"));
  const formatter = new Intl.NumberFormat("es-DO", {
    style: "currency",
    currency: "DOP",
    maximumFractionDigits: 2,
  });
  return formatter.format(Number.isFinite(amount) ? amount : 0);
}

const EVENT_LABELS: Record<string, string> = {
  created: "Creación",
  updated: "Actualización",
  state_changed: "Cambio de estado",
  item_added: "Ítems agregados",
  item_updated: "Ítems actualizados",
  item_removed: "Ítems eliminados",
  doc_generated: "Documento generado",
};

export function TenderDetailShell({ orgId, tender, responsables }: TenderDetailShellProps) {
  const router = useRouter();
  const [currentTender, setCurrentTender] = useState<TenderDetail>(tender);
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [isDuplicating, setIsDuplicating] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const totalGeneral = useMemo(
    () =>
      (currentTender.tender_items ?? []).reduce((acc, item) => {
        const total = Number.parseFloat(item.total ?? "0");
        return acc + (Number.isFinite(total) ? total : 0);
      }, 0),
    [currentTender.tender_items],
  );

  const statusOptions = useMemo(() => {
    return TENDER_STATES.map((estado) => ({
      value: estado,
      label: TENDER_STATE_LABELS[estado],
      disabled: !isValidStatusTransition(currentTender.estado, estado),
    }));
  }, [currentTender.estado]);

  const handleStatusChange = useCallback(
    async (nuevoEstado: TenderEstado) => {
      if (nuevoEstado === currentTender.estado) {
        return;
      }

      if (!isValidStatusTransition(currentTender.estado, nuevoEstado)) {
        toast.warning("Transición no permitida", {
          description: `No puedes cambiar de ${TENDER_STATE_LABELS[currentTender.estado]} a ${TENDER_STATE_LABELS[nuevoEstado]}`,
        });
        return;
      }

      const detalle = window.prompt("Detalle del cambio (opcional):") ?? undefined;

      try {
        setIsUpdatingStatus(true);
        const response = await fetch(`/api/tenders/${currentTender.id}/status`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: currentTender.id, estado: nuevoEstado, detalle }),
        });

        if (!response.ok) {
          const payload = await response.json().catch(() => ({}));
          throw new Error(payload.error ?? "No se pudo actualizar el estado.");
        }

        const payload = await response.json().catch(() => ({}));
        const updated = payload?.data ?? currentTender;
        setCurrentTender(updated);
        toast.success("Estado actualizado correctamente.");
      } catch (error) {
        console.error("[TenderDetailShell] Error updating status:", error);
        toast.error("No se pudo actualizar el estado", {
          description: error instanceof Error ? error.message : "Intenta nuevamente.",
        });
      } finally {
        setIsUpdatingStatus(false);
      }
    },
    [currentTender],
  );

  const handleDuplicate = useCallback(async () => {
    const nuevoNum = window.prompt("Número del nuevo proceso duplicado");
    if (!nuevoNum) {
      return;
    }

    const nuevoTitulo = window.prompt("Título para la nueva licitación (opcional)");

    try {
      setIsDuplicating(true);
      const response = await fetch(`/api/tenders/${currentTender.id}/duplicate`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          nuevo_num_proceso: nuevoNum,
          titulo: nuevoTitulo ?? undefined,
        }),
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.error ?? "No se pudo duplicar la licitación.");
      }

      const payload = await response.json().catch(() => ({}));
      const newTenderId = payload?.data?.id;

      toast.success("Licitación duplicada correctamente.");
      if (newTenderId) {
        router.push(`/tenders/${newTenderId}`);
      } else {
        router.refresh();
      }
    } catch (error) {
      console.error("[TenderDetailShell] Error duplicating tender:", error);
      toast.error("No se pudo duplicar la licitación", {
        description: error instanceof Error ? error.message : "Intenta nuevamente.",
      });
    } finally {
      setIsDuplicating(false);
    }
  }, [currentTender.id, router]);

  const handleDelete = useCallback(async () => {
    const confirmed = window.confirm("¿Seguro que deseas eliminar esta licitación?");
    if (!confirmed) {
      return;
    }

    try {
      setIsDeleting(true);
      const response = await fetch(`/api/tenders/${currentTender.id}`, {
        method: "DELETE",
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.error ?? "No se pudo eliminar la licitación.");
      }

      toast.success("Licitación eliminada correctamente.");
      router.push("/tenders");
      router.refresh();
    } catch (error) {
      console.error("[TenderDetailShell] Error deleting tender:", error);
      toast.error("No se pudo eliminar la licitación", {
        description: error instanceof Error ? error.message : "Intenta nuevamente.",
      });
    } finally {
      setIsDeleting(false);
    }
  }, [currentTender.id, router]);

  const handleRefresh = useCallback(async () => {
    try {
      const response = await fetch(`/api/tenders/${currentTender.id}`);
      if (!response.ok) {
        throw new Error("No se pudo actualizar la licitación.");
      }

      const payload = await response.json().catch(() => ({}));
      if (payload?.data) {
        setCurrentTender(payload.data);
      }
      toast.success("Licitación actualizada.");
    } catch (error) {
      console.error("[TenderDetailShell] Error refreshing tender:", error);
      toast.error("No se pudo refrescar la información");
    }
  }, [currentTender.id]);

  const timeline = useMemo(() => {
    const logs = Array.isArray(currentTender.timeline_log) ? currentTender.timeline_log : [];
    return [...logs].sort((a, b) => {
      const dateA = new Date(a.created_at).getTime();
      const dateB = new Date(b.created_at).getTime();
      return dateB - dateA;
    });
  }, [currentTender.timeline_log]);

  return (
    <div className="space-y-6" data-org-id={orgId}>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-foreground text-2xl font-semibold">{currentTender.titulo}</h1>
            <Badge className={TENDER_STATE_COLORS[currentTender.estado]}>
              {TENDER_STATE_LABELS[currentTender.estado]}
            </Badge>
          </div>
          <p className="text-muted-foreground text-sm">
            Proceso {currentTender.num_proceso} · {currentTender.org_institutions?.nombre ?? "Sin institución"}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" onClick={handleRefresh}>
            Actualizar
          </Button>
          <Button variant="outline" onClick={() => router.push(`/tenders/${currentTender.id}/items`)}>
            Gestionar ítems
          </Button>
          <Button variant="outline" onClick={() => router.push(`/tenders/${currentTender.id}/edit`)}>
            Editar datos
          </Button>
          <Button variant="outline" onClick={handleDuplicate} disabled={isDuplicating}>
            {isDuplicating ? "Duplicando..." : "Duplicar"}
          </Button>
          <Button variant="destructive" onClick={handleDelete} disabled={isDeleting}>
            {isDeleting ? "Eliminando..." : "Eliminar"}
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <CardTitle className="text-base font-semibold">Estado del proceso</CardTitle>
            <p className="text-muted-foreground text-sm">Cambia el estado a medida que avanza la licitación.</p>
          </div>
          <div className="flex items-center gap-2">
            <Select
              value={currentTender.estado}
              onValueChange={(value) => handleStatusChange(value as TenderEstado)}
              disabled={isUpdatingStatus}
            >
              <SelectTrigger className="w-[220px]">
                <SelectValue placeholder="Selecciona estado" />
              </SelectTrigger>
              <SelectContent>
                {statusOptions.map((option) => (
                  <SelectItem key={option.value} value={option.value} disabled={option.disabled}>
                    {option.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
      </Card>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-sm font-medium">Institución</CardTitle>
          </CardHeader>
          <CardContent className="text-foreground space-y-2 text-sm">
            <div className="text-lg font-semibold">
              {currentTender.org_institutions?.nombre ?? "Sin institución registrada"}
            </div>
            {currentTender.org_institutions?.rnc && (
              <div className="text-muted-foreground">RNC: {currentTender.org_institutions.rnc}</div>
            )}
            {currentTender.org_institutions?.direccion && (
              <div className="text-muted-foreground">{currentTender.org_institutions.direccion}</div>
            )}
            {(currentTender.org_institutions?.contacto_nombre ||
              currentTender.org_institutions?.contacto_telefono ||
              currentTender.org_institutions?.contacto_email) && (
              <div className="text-muted-foreground space-y-1">
                <div className="text-foreground font-medium">Contacto</div>
                {currentTender.org_institutions?.contacto_nombre && (
                  <div>{currentTender.org_institutions.contacto_nombre}</div>
                )}
                {currentTender.org_institutions?.contacto_telefono && (
                  <div>{currentTender.org_institutions.contacto_telefono}</div>
                )}
                {currentTender.org_institutions?.contacto_email && (
                  <div>{currentTender.org_institutions.contacto_email}</div>
                )}
              </div>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-sm font-medium">Modalidad</CardTitle>
          </CardHeader>
          <CardContent className="text-foreground text-lg font-semibold">
            {currentTender.modalidad ?? "Sin especificar"}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-sm font-medium">Responsable</CardTitle>
          </CardHeader>
          <CardContent className="text-foreground text-lg font-semibold">
            {(() => {
              const responsable = responsables.find((r) => r.id === currentTender.responsable_id);
              return responsable?.nombre ?? "No asignado";
            })()}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-sm font-medium">Fecha publicación</CardTitle>
          </CardHeader>
          <CardContent className="text-foreground text-lg font-semibold">
            {formatDate(currentTender.fecha_publicacion)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-sm font-medium">Fecha límite</CardTitle>
          </CardHeader>
          <CardContent className="text-foreground text-lg font-semibold">
            {formatDate(currentTender.fecha_cierre)}
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-muted-foreground text-sm font-medium">Monto total</CardTitle>
          </CardHeader>
          <CardContent className="text-foreground text-lg font-semibold">{formatCurrency(totalGeneral)}</CardContent>
        </Card>
      </div>

      {currentTender.observaciones && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base font-semibold">Observaciones</CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-foreground text-sm whitespace-pre-line">{currentTender.observaciones}</p>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <div>
            <CardTitle className="text-base font-semibold">Ítems registrados</CardTitle>
            <p className="text-muted-foreground text-sm">
              {currentTender.tender_items?.length ?? 0} ítems registrados.
            </p>
          </div>
          {isEditableState(currentTender.estado) && (
            <Button variant="outline" onClick={() => router.push(`/tenders/${currentTender.id}/items`)}>
              Gestionar ítems
            </Button>
          )}
        </CardHeader>
        <CardContent className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Descripción</TableHead>
                <TableHead>Unidad</TableHead>
                <TableHead className="text-right">Cantidad</TableHead>
                <TableHead className="text-right">Precio unitario</TableHead>
                <TableHead className="text-right">Impuestos</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(currentTender.tender_items ?? []).map((item) => (
                <TableRow key={item.id}>
                  <TableCell className="max-w-[320px] whitespace-pre-wrap">
                    <span className="block text-sm font-medium">{item.descripcion}</span>
                    {item.codigo_unspsc && (
                      <span className="text-muted-foreground text-xs">UNSPSC: {item.codigo_unspsc}</span>
                    )}
                    {item.notas && (
                      <span className="text-muted-foreground mt-1 block text-xs">Notas: {item.notas}</span>
                    )}
                  </TableCell>
                  <TableCell>{item.unidad}</TableCell>
                  <TableCell className="text-right">{Number(item.cantidad).toLocaleString("es-DO")}</TableCell>
                  <TableCell className="text-right">{formatCurrency(item.precio_unitario)}</TableCell>
                  <TableCell className="text-right">{Number(item.impuestos ?? 0).toLocaleString("es-DO")}%</TableCell>
                  <TableCell className="text-right">{formatCurrency(item.total)}</TableCell>
                </TableRow>
              ))}
              {(currentTender.tender_items ?? []).length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-muted-foreground text-center text-sm">
                    Esta licitación no tiene ítems registrados aún.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
          <Separator className="my-4" />
          <div className="flex items-center justify-end gap-2 text-sm">
            <span className="text-muted-foreground">Monto total:</span>
            <span className="text-lg font-semibold">{formatCurrency(totalGeneral)}</span>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base font-semibold">Bitácora de eventos</CardTitle>
        </CardHeader>
        <CardContent>
          <ScrollArea className="max-h-[320px]">
            <div className="space-y-4 pr-4">
              {timeline.map((log) => (
                <div key={log.id} className="rounded-lg border p-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Badge variant="outline">{EVENT_LABELS[log.tipo_evento] ?? log.tipo_evento}</Badge>
                      <span className="text-muted-foreground text-xs">{formatDate(log.created_at)}</span>
                    </div>
                  </div>
                  {log.detalle_json && (
                    <pre className="bg-muted text-muted-foreground mt-2 rounded-md px-3 py-2 text-xs whitespace-pre-wrap">
                      {JSON.stringify(log.detalle_json, null, 2)}
                    </pre>
                  )}
                </div>
              ))}
              {timeline.length === 0 && (
                <p className="text-muted-foreground text-sm">
                  Todavía no hay eventos registrados para esta licitación.
                </p>
              )}
            </div>
          </ScrollArea>
        </CardContent>
      </Card>
    </div>
  );
}
