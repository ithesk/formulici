"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { useRouter } from "next/navigation";

import { toast } from "sonner";

import { DataTable } from "@/components/data-table/data-table";
import { DataTablePagination } from "@/components/data-table/data-table-pagination";
import { DataTableViewOptions } from "@/components/data-table/data-table-view-options";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Skeleton } from "@/components/ui/skeleton";
import { useDataTableInstance } from "@/hooks/use-data-table-instance";
import { TENDER_STATE_LABELS, TENDER_STATES, TENDER_STATE_COLORS } from "@/lib/utils/tenders";

import { getTenderColumns, type TenderTableRow } from "./tender-table-columns";

type TenderListShellProps = {
  orgId: string;
  companyName: string;
};

type Filters = {
  status: string;
  search: string;
  institution: string;
  fechaDesde: string;
  fechaHasta: string;
  montoMin: string;
  montoMax: string;
};

const DEFAULT_FILTERS: Filters = {
  status: "all",
  search: "",
  institution: "",
  fechaDesde: "",
  fechaHasta: "",
  montoMin: "",
  montoMax: "",
};

function formatNumber(value: number) {
  return new Intl.NumberFormat("es-DO", { maximumFractionDigits: 2 }).format(value);
}

export function TenderListShell({ orgId, companyName }: TenderListShellProps) {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [tenders, setTenders] = useState<TenderTableRow[]>([]);
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);

  const loadTenders = useCallback(async () => {
    setIsLoading(true);
    try {
      const response = await fetch(`/api/tenders?limit=200`, { cache: "no-store" });
      if (!response.ok) {
        throw new Error("No se pudieron cargar las licitaciones.");
      }

      const payload = await response.json();
      const rows = Array.isArray(payload.data) ? payload.data : [];

      const mapped: TenderTableRow[] = rows.map((row: Record<string, any>) => {
        const tenderItems = Array.isArray(row.tender_items) ? row.tender_items : [];
        const itemCount =
          tenderItems.length > 0 && typeof tenderItems[0]?.count === "number"
            ? tenderItems[0].count
            : Number(row.item_count ?? 0);

        const monto = Number.parseFloat(row.monto_total ?? row.monto ?? "0");
        const institution = (row.org_institutions ?? null) as Record<string, any> | null;

        return {
          id: row.id as string,
          titulo: row.titulo as string,
          institucion_nombre: (institution?.nombre as string | undefined) ?? "Sin institución",
          institucion_rnc: (institution?.rnc as string | undefined) ?? null,
          num_proceso: row.num_proceso as string,
          estado: row.estado as TenderTableRow["estado"],
          monto_total: Number.isFinite(monto) ? monto : 0,
          fecha_cierre: (row.fecha_cierre as string) ?? "",
          item_count: Number.isFinite(itemCount) ? Number(itemCount) : 0,
          created_at: (row.created_at as string) ?? "",
        };
      });

      setTenders(mapped);
    } catch (error) {
      console.error("[TenderListShell] Error loading tenders:", error);
      toast.error("No pudimos cargar tus licitaciones", {
        description: "Recarga la página o intenta nuevamente más tarde.",
      });
    } finally {
      setIsLoading(false);
      setIsRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadTenders();
  }, [loadTenders]);

  const filteredTenders = useMemo(() => {
    return tenders.filter((tender) => {
      if (filters.status !== "all" && tender.estado !== filters.status) {
        return false;
      }

      if (filters.search) {
        const haystack = `${tender.titulo} ${tender.institucion_nombre} ${tender.num_proceso}`.toLowerCase();
        if (!haystack.includes(filters.search.toLowerCase())) {
          return false;
        }
      }

      if (filters.institution) {
        if (!tender.institucion_nombre.toLowerCase().includes(filters.institution.toLowerCase())) {
          return false;
        }
      }

      if (filters.fechaDesde) {
        const from = new Date(filters.fechaDesde);
        const tenderDate = new Date(tender.fecha_cierre);
        if (Number.isFinite(from.getTime()) && tenderDate < from) {
          return false;
        }
      }

      if (filters.fechaHasta) {
        const to = new Date(filters.fechaHasta);
        const tenderDate = new Date(tender.fecha_cierre);
        if (Number.isFinite(to.getTime()) && tenderDate > to) {
          return false;
        }
      }

      if (filters.montoMin) {
        const min = Number.parseFloat(filters.montoMin);
        if (Number.isFinite(min) && tender.monto_total < min) {
          return false;
        }
      }

      if (filters.montoMax) {
        const max = Number.parseFloat(filters.montoMax);
        if (Number.isFinite(max) && tender.monto_total > max) {
          return false;
        }
      }

      return true;
    });
  }, [tenders, filters]);

  const resumen = useMemo(() => {
    const totalesPorEstado = TENDER_STATES.reduce<Record<string, number>>((acc, estado) => {
      acc[estado] = filteredTenders.filter((tender) => tender.estado === estado).length;
      return acc;
    }, {});

    const totalMonto = filteredTenders.reduce((acc, tender) => acc + tender.monto_total, 0);

    return {
      total: filteredTenders.length,
      monto: totalMonto,
      porEstado: totalesPorEstado,
    };
  }, [filteredTenders]);

  const handleDelete = useCallback(
    async (tenderId: string) => {
      const confirmed = window.confirm("¿Seguro que deseas eliminar esta licitación?");
      if (!confirmed) {
        return;
      }

      try {
        const response = await fetch(`/api/tenders/${tenderId}`, {
          method: "DELETE",
        });

        if (!response.ok) {
          const payload = await response.json().catch(() => ({}));
          throw new Error(payload.error ?? "No se pudo eliminar la licitación.");
        }

        toast.success("Licitación eliminada correctamente.");
        setIsRefreshing(true);
        await loadTenders();
      } catch (error) {
        console.error("[TenderListShell] Error deleting tender:", error);
        toast.error("No se pudo eliminar la licitación", {
          description: error instanceof Error ? error.message : "Intenta nuevamente.",
        });
      }
    },
    [loadTenders],
  );

  const handleDuplicate = useCallback(
    async (tenderId: string) => {
      const nuevoNum = window.prompt("Introduce el número del nuevo proceso duplicado");
      if (!nuevoNum) {
        return;
      }

      const nuevoTitulo = window.prompt("Título para la nueva licitación (opcional)");

      try {
        const response = await fetch(`/api/tenders/${tenderId}/duplicate`, {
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

        toast.success("Licitación duplicada correctamente.");
        setIsRefreshing(true);
        await loadTenders();
      } catch (error) {
        console.error("[TenderListShell] Error duplicating tender:", error);
        toast.error("No se pudo duplicar la licitación", {
          description: error instanceof Error ? error.message : "Intenta nuevamente.",
        });
      }
    },
    [loadTenders],
  );

  const handleRefresh = useCallback(async () => {
    setIsRefreshing(true);
    await loadTenders();
  }, [loadTenders]);

  const columns = useMemo(
    () =>
      getTenderColumns({
        onView: (id) => router.push(`/tenders/${id}`),
        onEdit: (id) => router.push(`/tenders/${id}/edit`),
        onDelete: handleDelete,
        onDuplicate: handleDuplicate,
      }),
    [router, handleDelete, handleDuplicate],
  );

  const table = useDataTableInstance({
    data: filteredTenders,
    columns,
    getRowId: (row) => row.id,
    defaultPageSize: 10,
  });

  return (
    <div className="space-y-6" data-org-id={orgId}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-foreground text-2xl font-semibold">Licitaciones</h1>
          <p className="text-muted-foreground text-sm">
            {companyName ? `Empresa: ${companyName}` : "Gestiona tus procesos de licitación"}
          </p>
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={handleRefresh} disabled={isRefreshing}>
            {isRefreshing ? "Actualizando..." : "Actualizar"}
          </Button>
          <Button onClick={() => router.push("/tenders/create")}>+ Nueva licitación</Button>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-base font-medium">Resumen</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-4">
          <div>
            <p className="text-muted-foreground text-xs uppercase">Total licitaciones</p>
            <p className="text-xl font-semibold">{resumen.total}</p>
          </div>
          <div>
            <p className="text-muted-foreground text-xs uppercase">Monto acumulado</p>
            <p className="text-xl font-semibold">{formatNumber(resumen.monto)}</p>
          </div>
          <div className="flex flex-wrap gap-2 md:col-span-2">
            {TENDER_STATES.map((estado) => (
              <Badge key={estado} className={TENDER_STATE_COLORS[estado]}>
                {TENDER_STATE_LABELS[estado]}: {resumen.porEstado[estado] ?? 0}
              </Badge>
            ))}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="text-base font-medium">Filtros</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
          <div className="space-y-1.5">
            <Label htmlFor="search">Buscar</Label>
            <Input
              id="search"
              placeholder="Título, institución o proceso"
              value={filters.search}
              onChange={(event) => setFilters((prev) => ({ ...prev, search: event.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label>Estado</Label>
            <Select
              value={filters.status}
              onValueChange={(value) => setFilters((prev) => ({ ...prev, status: value }))}
            >
              <SelectTrigger>
                <SelectValue placeholder="Todos" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Todos</SelectItem>
                {TENDER_STATES.map((estado) => (
                  <SelectItem key={estado} value={estado}>
                    {TENDER_STATE_LABELS[estado]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="institution">Institución</Label>
            <Input
              id="institution"
              placeholder="Filtrar por institución"
              value={filters.institution}
              onChange={(event) => setFilters((prev) => ({ ...prev, institution: event.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="fecha-desde">Fecha límite desde</Label>
            <Input
              id="fecha-desde"
              type="date"
              value={filters.fechaDesde}
              onChange={(event) => setFilters((prev) => ({ ...prev, fechaDesde: event.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="fecha-hasta">Fecha límite hasta</Label>
            <Input
              id="fecha-hasta"
              type="date"
              value={filters.fechaHasta}
              onChange={(event) => setFilters((prev) => ({ ...prev, fechaHasta: event.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="monto-min">Monto mínimo</Label>
            <Input
              id="monto-min"
              type="number"
              min="0"
              value={filters.montoMin}
              onChange={(event) => setFilters((prev) => ({ ...prev, montoMin: event.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="monto-max">Monto máximo</Label>
            <Input
              id="monto-max"
              type="number"
              min="0"
              value={filters.montoMax}
              onChange={(event) => setFilters((prev) => ({ ...prev, montoMax: event.target.value }))}
            />
          </div>
          <div className="space-y-1.5">
            <Label className="opacity-0">Acciones</Label>
            <Button variant="outline" onClick={() => setFilters(DEFAULT_FILTERS)}>
              Limpiar filtros
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-col gap-2 md:flex-row md:items-center md:justify-between">
          <CardTitle className="text-base font-medium">
            {isLoading ? "Cargando licitaciones..." : `${filteredTenders.length} resultados`}
          </CardTitle>
          <div className="flex items-center gap-2">
            <DataTableViewOptions table={table} />
          </div>
        </CardHeader>
        <CardContent className="p-0">
          {isLoading ? (
            <div className="space-y-2 p-6">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : (
            <div className="overflow-hidden">
              <DataTable table={table} columns={columns} />
              <div className="border-t px-4 py-2">
                <DataTablePagination table={table} />
              </div>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
