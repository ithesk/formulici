/**
 * Calculation utilities for quotations and invoices
 */

export interface LineItemCalculation {
  quantity: number;
  unitPrice: number;
  discount?: number;
  taxRate?: number;
}

export interface LineTotals {
  baseAmount: number;
  discountAmount: number;
  taxableAmount: number;
  taxAmount: number;
  total: number;
}

export interface QuoteTotals {
  subtotal: number;
  totalDiscount: number;
  totalTax: number;
  total: number;
}

/**
 * Calculate totals for a single line item
 */
export const calculateLineTotal = (line: LineItemCalculation): number => {
  const base = (line.quantity || 0) * (line.unitPrice || 0);
  const discount = ((line.discount ?? 0) / 100) * base;
  const taxable = base - discount;
  const tax = ((line.taxRate ?? 18) / 100) * taxable;
  return taxable + tax;
};

/**
 * Calculate detailed breakdown for a single line item
 */
export const calculateLineDetails = (line: LineItemCalculation): LineTotals => {
  const baseAmount = (line.quantity || 0) * (line.unitPrice || 0);
  const discountAmount = ((line.discount ?? 0) / 100) * baseAmount;
  const taxableAmount = baseAmount - discountAmount;
  const taxAmount = ((line.taxRate ?? 18) / 100) * taxableAmount;
  const total = taxableAmount + taxAmount;

  return {
    baseAmount,
    discountAmount,
    taxableAmount,
    taxAmount,
    total,
  };
};

/**
 * Calculate totals for entire quote
 */
export const calculateQuoteTotals = (lines: LineItemCalculation[]): QuoteTotals => {
  let subtotal = 0;
  let totalDiscount = 0;
  let totalTax = 0;

  lines.forEach((line) => {
    const details = calculateLineDetails(line);
    subtotal += details.baseAmount;
    totalDiscount += details.discountAmount;
    totalTax += details.taxAmount;
  });

  const total = subtotal - totalDiscount + totalTax;

  return {
    subtotal,
    totalDiscount,
    totalTax,
    total,
  };
};

/**
 * Format currency in DOP
 */
export const formatCurrency = (amount: number, currency: string = "DOP"): string => {
  return new Intl.NumberFormat("es-DO", {
    style: "currency",
    currency: currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount);
};

/**
 * Format percentage
 */
export const formatPercentage = (value: number): string => {
  return `${value.toFixed(2)}%`;
};
