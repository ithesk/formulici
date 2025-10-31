"use client";

import { useMemo } from "react";

import { calculateQuoteTotals, formatCurrency } from "@/lib/utils/calculations";
import type { QuoteLine } from "@/lib/validations/quote";

interface TotalsBoxProps {
  lines: QuoteLine[];
  currency?: string;
}

export function TotalsBox({ lines, currency = "DOP" }: TotalsBoxProps) {
  const totals = useMemo(() => {
    return calculateQuoteTotals(
      lines.map((line) => ({
        quantity: line.quantity || 0,
        unitPrice: line.unitPrice || 0,
        discount: line.discount || 0,
        taxRate: line.taxRate || 18,
      })),
    );
  }, [lines]);

  return (
    <div className="rounded-xl border bg-white p-6 shadow-sm">
      <h3 className="mb-4 text-lg font-semibold text-gray-900">Totales</h3>

      <div className="space-y-3">
        <div className="flex items-center justify-between border-b pb-2">
          <span className="text-sm text-gray-600">Subtotal</span>
          <span className="font-medium text-gray-900">{formatCurrency(totals.subtotal, currency)}</span>
        </div>

        {totals.totalDiscount > 0 && (
          <div className="flex items-center justify-between border-b pb-2">
            <span className="text-sm text-gray-600">Descuento</span>
            <span className="font-medium text-red-600">-{formatCurrency(totals.totalDiscount, currency)}</span>
          </div>
        )}

        <div className="flex items-center justify-between border-b pb-2">
          <span className="text-sm text-gray-600">ITBIS (18%)</span>
          <span className="font-medium text-gray-900">{formatCurrency(totals.totalTax, currency)}</span>
        </div>

        <div className="flex items-center justify-between border-t pt-3">
          <span className="text-lg font-semibold text-gray-900">Total</span>
          <span className="text-2xl font-bold text-blue-600">{formatCurrency(totals.total, currency)}</span>
        </div>
      </div>

      {lines.length === 0 && (
        <div className="mt-4 rounded-lg bg-gray-50 p-4 text-center">
          <p className="text-sm text-gray-500">Agregue productos para ver los totales</p>
        </div>
      )}
    </div>
  );
}
