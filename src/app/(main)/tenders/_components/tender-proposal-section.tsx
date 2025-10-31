"use client";

import { useMemo } from "react";
import { useFormContext } from "react-hook-form";
import { Box, Paper, Stack, Typography } from "@mui/material";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ProductServiceTable } from "@/components/shared/product-service-table";
import { calculateQuoteTotals, formatCurrency } from "@/lib/utils/calculations";
import type { CreateTenderInput } from "@/lib/validations/tender";

interface TenderProposalSectionProps {
  editable: boolean;
}

export function TenderProposalSection({ editable }: TenderProposalSectionProps) {
  const { watch } = useFormContext<CreateTenderInput>();
  const items = watch("items") || [];

  // Create a dependency key based on item values to ensure proper recalculation
  const itemsKey = JSON.stringify(
    items.map((item) => ({
      cantidad: item.cantidad || 0,
      precio_unitario: item.precio_unitario || 0,
      impuestos: item.impuestos || 0,
    }))
  );

  // Calcular totales
  const totales = useMemo(() => {
    const totals = calculateQuoteTotals(
      items.map((item) => ({
        quantity: item.cantidad || 0,
        unitPrice: item.precio_unitario || 0,
        discount: 0,
        taxRate: item.impuestos || 0,
      }))
    );
    return totals;
  }, [itemsKey, items.length]);

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-semibold">Propuesta Económica</CardTitle>
        <CardDescription>
          Detalla cada partida ofertada. Busca productos existentes o crea nuevos. Los totales se
          calculan automáticamente.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <ProductServiceTable
          fieldName="items"
          showUnspscCode={true}
          minLines={1}
        />

        {/* Resumen de totales */}
        <Paper elevation={0} sx={{ bgcolor: "grey.50", p: 2 }}>
          <Stack spacing={1.5}>
            <Box display="flex" justifyContent="space-between" alignItems="center">
              <Typography variant="body2" color="text.secondary">
                Subtotal
              </Typography>
              <Typography variant="body1" fontWeight="medium">
                {formatCurrency(totales.subtotal, "DOP")}
              </Typography>
            </Box>
            <Box display="flex" justifyContent="space-between" alignItems="center">
              <Typography variant="body2" color="text.secondary">
                ITBIS e Impuestos
              </Typography>
              <Typography variant="body1" fontWeight="medium">
                {formatCurrency(totales.totalTax, "DOP")}
              </Typography>
            </Box>
            <Box
              display="flex"
              justifyContent="space-between"
              alignItems="center"
              sx={{
                borderTop: 1,
                borderColor: "divider",
                pt: 1.5,
              }}
            >
              <Typography variant="h6" fontWeight="semibold">
                Total
              </Typography>
              <Typography variant="h6" fontWeight="bold" color="primary">
                {formatCurrency(totales.total, "DOP")}
              </Typography>
            </Box>
          </Stack>
        </Paper>
      </CardContent>
    </Card>
  );
}
