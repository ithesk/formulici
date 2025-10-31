import type { TenderEstado } from "@/types/database";

export function toNullableString(value: string | null | undefined): string | null {
  if (value === null || value === undefined) {
    return null;
  }

  const trimmed = value.trim();
  return trimmed.length === 0 ? null : trimmed;
}

const STATUS_FLOW: Record<TenderEstado, TenderEstado[]> = {
  borrador: ["en_preparacion", "presentada", "cancelada"],
  en_preparacion: ["presentada", "cancelada"],
  presentada: ["subsanacion", "adjudicada", "perdida", "cancelada"],
  subsanacion: ["presentada", "adjudicada", "perdida", "cancelada"],
  adjudicada: [],
  perdida: [],
  cancelada: [],
};

export function isValidStatusTransition(from: TenderEstado, to: TenderEstado): boolean {
  if (from === to) {
    return true;
  }

  const allowed = STATUS_FLOW[from] ?? [];
  return allowed.includes(to);
}

export function isEditableState(estado: TenderEstado): boolean {
  return estado === "borrador" || estado === "en_preparacion";
}

export const TENDER_STATES: TenderEstado[] = [
  "borrador",
  "en_preparacion",
  "presentada",
  "subsanacion",
  "adjudicada",
  "perdida",
  "cancelada",
];

export const TENDER_STATE_LABELS: Record<TenderEstado, string> = {
  borrador: "Borrador",
  en_preparacion: "En preparación",
  presentada: "Presentada",
  subsanacion: "Subsanación",
  adjudicada: "Adjudicada",
  perdida: "Perdida",
  cancelada: "Cancelada",
};

export const TENDER_STATE_COLORS: Record<TenderEstado, string> = {
  borrador: "bg-slate-100 text-slate-700",
  en_preparacion: "bg-blue-100 text-blue-700",
  presentada: "bg-indigo-100 text-indigo-700",
  subsanacion: "bg-amber-100 text-amber-700",
  adjudicada: "bg-emerald-100 text-emerald-700",
  perdida: "bg-rose-100 text-rose-700",
  cancelada: "bg-gray-200 text-gray-600",
};
