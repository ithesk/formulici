"use client";

import { useMemo } from "react";

import { calculateQuoteTotals, formatCurrency } from "@/lib/utils/calculations";
import type { TenderItemInput } from "@/lib/validations/tender";

interface TotalsBoxProps {
  items: TenderItemInput[];
  currency?: string;
}

export function TotalsBox({ items, currency = "DOP" }: TotalsBoxProps) {
  // Create a dependency key based on item values to ensure proper recalculation
  const itemsKey = JSON.stringify(
    items.map((item) => ({
      cantidad: item.cantidad || 0,
      precio_unitario: item.precio_unitario || 0,
      impuestos: item.impuestos || 18,
    })),
  );

  const totals = useMemo(() => {
    return calculateQuoteTotals(
      items.map((item) => ({
        quantity: item.cantidad || 0,
        unitPrice: item.precio_unitario || 0,
        discount: 0, // Tenders don't use discount
        taxRate: item.impuestos || 18,
      })),
    );
  }, [itemsKey, items.length]);

  return (
    <div className="rounded-xl border bg-white p-6 shadow-sm">
      <h3 className="mb-4 text-lg font-semibold text-gray-900">Totales</h3>

      <div className="space-y-3">
        <div className="flex items-center justify-between border-b pb-2">
          <span className="text-sm text-gray-600">Subtotal</span>
          <span className="font-medium text-gray-900">{formatCurrency(totals.subtotal, currency)}</span>
        </div>

        <div className="flex items-center justify-between border-b pb-2">
          <span className="text-sm text-gray-600">ITBIS (18%)</span>
          <span className="font-medium text-gray-900">{formatCurrency(totals.totalTax, currency)}</span>
        </div>

        <div className="flex items-center justify-between border-t pt-3">
          <span className="text-lg font-semibold text-gray-900">Total</span>
          <span className="text-2xl font-bold text-blue-600">{formatCurrency(totals.total, currency)}</span>
        </div>
      </div>

      {items.length === 0 && (
        <div className="mt-4 rounded-lg bg-gray-50 p-4 text-center">
          <p className="text-sm text-gray-500">Agregue ítems para ver los totales</p>
        </div>
      )}
    </div>
  );
}
