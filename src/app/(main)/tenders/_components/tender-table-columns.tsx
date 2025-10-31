import { ColumnDef } from "@tanstack/react-table";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { MoreHorizontal } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { TENDER_STATE_COLORS, TENDER_STATE_LABELS } from "@/lib/utils/tenders";
import type { TenderEstado } from "@/types/database";

export type TenderTableRow = {
  id: string;
  titulo: string;
  institucion_nombre: string;
  institucion_rnc?: string | null;
  num_proceso: string;
  estado: TenderEstado;
  monto_total: number;
  fecha_cierre: string;
  item_count: number;
  created_at: string;
};

type Actions = {
  onView: (id: string) => void;
  onEdit: (id: string) => void;
  onDelete: (id: string) => void;
  onDuplicate: (id: string) => void;
};

function formatCurrency(value: number) {
  const formatter = new Intl.NumberFormat("es-DO", {
    style: "currency",
    currency: "DOP",
    maximumFractionDigits: 2,
  });

  return formatter.format(Number.isFinite(value) ? value : 0);
}

function formatDate(value: string) {
  if (!value) {
    return "-";
  }

  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    return value;
  }

  return format(parsed, "dd MMM yyyy", { locale: es });
}

export function getTenderColumns(actions: Actions): ColumnDef<TenderTableRow>[] {
  return [
    {
      accessorKey: "titulo",
      header: "Título",
      cell: ({ row }) => (
        <div className="flex flex-col">
          <span className="text-foreground font-medium">{row.original.titulo}</span>
          <span className="text-muted-foreground text-xs">{row.original.num_proceso}</span>
        </div>
      ),
    },
    {
      accessorKey: "institucion",
      header: "Institución",
      cell: ({ row }) => (
        <div className="max-w-[220px] text-sm">
          <div className="truncate font-medium">{row.original.institucion_nombre}</div>
          {row.original.institucion_rnc && (
            <div className="text-muted-foreground text-xs">RNC: {row.original.institucion_rnc}</div>
          )}
        </div>
      ),
    },
    {
      accessorKey: "estado",
      header: "Estado",
      cell: ({ row }) => {
        const estado = row.original.estado;
        const label = TENDER_STATE_LABELS[estado] ?? estado;
        const badgeClass = TENDER_STATE_COLORS[estado] ?? "bg-muted text-muted-foreground";
        return <Badge className={badgeClass}>{label}</Badge>;
      },
    },
    {
      accessorKey: "fecha_cierre",
      header: "Fecha cierre",
      cell: ({ row }) => <span className="text-sm">{formatDate(row.original.fecha_cierre)}</span>,
    },
    {
      accessorKey: "monto_total",
      header: "Monto",
      cell: ({ row }) => <span className="text-sm font-medium">{formatCurrency(row.original.monto_total)}</span>,
    },
    {
      accessorKey: "item_count",
      header: "Ítems",
      cell: ({ row }) => <span className="text-sm">{row.original.item_count}</span>,
    },
    {
      id: "actions",
      header: "",
      enableSorting: false,
      cell: ({ row }) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" className="h-8 w-8">
              <MoreHorizontal className="h-4 w-4" />
              <span className="sr-only">Abrir menú</span>
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onClick={() => actions.onView(row.original.id)}>Ver detalle</DropdownMenuItem>
            <DropdownMenuItem onClick={() => actions.onEdit(row.original.id)}>Editar</DropdownMenuItem>
            <DropdownMenuItem onClick={() => actions.onDuplicate(row.original.id)}>Duplicar</DropdownMenuItem>
            <DropdownMenuItem
              className="text-destructive focus:text-destructive"
              onClick={() => actions.onDelete(row.original.id)}
            >
              Eliminar
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ];
}
