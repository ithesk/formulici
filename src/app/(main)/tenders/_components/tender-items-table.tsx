"use client";

import { useState, useMemo, useCallback } from "react";
import { UseFormReturn } from "react-hook-form";
import {
  DataGrid,
  GridColDef,
  GridRowsProp,
  GridRowModel,
  GridRowId,
  GridActionsCellItem,
  GridRowModes,
  GridRowModesModel,
  GridEventListener,
  GridRowEditStopReasons,
} from "@mui/x-data-grid";
import { Box, Button, Typography, Paper, Stack } from "@mui/material";
import { Copy, Trash2, Plus } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import type { CreateTenderInput, TenderItemInput } from "@/lib/validations/tender";
import { ProductAutocompleteCell } from "./product-autocomplete-cell";

interface TenderItemsTableProps {
  form: UseFormReturn<CreateTenderInput>;
  editable: boolean;
  orgId: string;
}

interface GridTenderItem extends TenderItemInput {
  gridId: string;
  total: number;
  subtotal: number;
  taxAmount: number;
  _tempId?: string; // ID temporal para items nuevos
}

// Funciones de cálculo
function calculateItemSubtotal(item: Partial<GridTenderItem>): number {
  const cantidad = Number(item.cantidad ?? 0);
  const precio = Number(item.precio_unitario ?? 0);
  const subtotal = cantidad * precio;
  return Number.isFinite(subtotal) ? subtotal : 0;
}

function calculateItemTax(item: Partial<GridTenderItem>): number {
  const subtotal = calculateItemSubtotal(item);
  const impuestos = Number(item.impuestos ?? 0);
  const tax = subtotal * (impuestos / 100);
  return Number.isFinite(tax) ? tax : 0;
}

function calculateItemTotal(item: Partial<GridTenderItem>): number {
  const subtotal = calculateItemSubtotal(item);
  const tax = calculateItemTax(item);
  return subtotal + tax;
}

export function TenderItemsTable({ form, editable, orgId }: TenderItemsTableProps) {
  const [rowModesModel, setRowModesModel] = useState<GridRowModesModel>({});

  // Obtener items del formulario
  const formItems = form.watch("items") || [];

  // Convertir items a formato de grid
  const rows: GridRowsProp<GridTenderItem> = useMemo(() => {
    console.log("[TenderItemsTable] Recalculating rows from formItems:", formItems);

    return formItems.map((item, index) => {
      const subtotal = calculateItemSubtotal(item);
      const taxAmount = calculateItemTax(item);
      const total = calculateItemTotal(item);

      // Prioridad para gridId:
      // 1. ID del item (si existe en BD)
      // 2. _tempId (si fue recién creado)
      // 3. Generar basado en índice (fallback)
      const gridId = item.id ||
                     (item as any)._tempId ||
                     `temp-${index}-${Date.now()}`;

      console.log(`[TenderItemsTable] Row ${index} generated with gridId:`, gridId);

      return {
        ...item,
        gridId,
        _tempId: (item as any)._tempId,
        descripcion: item.descripcion || "",
        codigo_unspsc: item.codigo_unspsc || "",
        unidad: item.unidad || "Unidad",
        cantidad: item.cantidad ?? 1,
        precio_unitario: item.precio_unitario ?? 0,
        impuestos: item.impuestos ?? 0,
        notas: item.notas || "",
        subtotal,
        taxAmount,
        total,
      };
    });
  }, [formItems]);

  // Cálculos totales
  const totales = useMemo(() => {
    const subtotal = rows.reduce((acc, row) => acc + row.subtotal, 0);
    const impuestos = rows.reduce((acc, row) => acc + row.taxAmount, 0);
    const total = subtotal + impuestos;

    return { subtotal, impuestos, total };
  }, [rows]);

  // Agregar nueva fila
  const handleAddRow = useCallback(() => {
    const currentItems = form.getValues("items") || [];

    // Usar timestamp + random para garantizar unicidad
    const timestamp = Date.now();
    const random = Math.random().toString(36).substring(2, 9);
    const newRowId = `temp-${timestamp}-${random}`;

    console.log("[TenderItemsTable] Adding new row with gridId:", newRowId);

    const newItem: any = {
      descripcion: "",
      codigo_unspsc: "",
      unidad: "Unidad",
      cantidad: 1,
      precio_unitario: 0,
      impuestos: 0,
      notas: "",
      _tempId: newRowId, // Agregar ID temporal (campo extra no en schema)
    };

    // Agregar el item al formulario
    form.setValue("items", [...currentItems, newItem], {
      shouldValidate: false,
      shouldDirty: true,
    });

    console.log("[TenderItemsTable] Items after add:", form.getValues("items"));

    // Esperar un tick para que React actualice
    setTimeout(() => {
      console.log("[TenderItemsTable] Setting row to edit mode:", newRowId);
      setRowModesModel((oldModel) => ({
        ...oldModel,
        [newRowId]: { mode: GridRowModes.Edit, fieldToFocus: "descripcion" },
      }));
    }, 0);
  }, [form]);

  // Duplicar fila
  const handleDuplicateRow = useCallback(
    (id: GridRowId) => {
      const currentItems = form.getValues("items") || [];
      const rowIndex = rows.findIndex((row) => row.gridId === id);

      if (rowIndex >= 0) {
        const itemToDuplicate = currentItems[rowIndex];

        // Generar nuevo ID temporal
        const timestamp = Date.now();
        const random = Math.random().toString(36).substring(2, 9);
        const newRowId = `temp-${timestamp}-${random}`;

        const newItem = {
          ...itemToDuplicate,
          _tempId: newRowId,
        };
        delete newItem.id; // Remove ID so it's created as new

        console.log("[TenderItemsTable] Duplicating row with new gridId:", newRowId);

        // Agregar el item duplicado al formulario
        form.setValue("items", [...currentItems, newItem], {
          shouldValidate: false,
          shouldDirty: true,
        });

        setTimeout(() => {
          setRowModesModel((oldModel) => ({
            ...oldModel,
            [newRowId]: { mode: GridRowModes.Edit, fieldToFocus: "descripcion" },
          }));
        }, 0);
      }
    },
    [form, rows]
  );

  // Eliminar fila
  const handleDeleteRow = useCallback(
    (id: GridRowId) => {
      const currentItems = form.getValues("items") || [];
      if (currentItems.length <= 1) return; // No permitir eliminar si solo hay 1

      const rowIndex = rows.findIndex((row) => row.gridId === id);
      if (rowIndex >= 0) {
        form.setValue(
          "items",
          currentItems.filter((_, i) => i !== rowIndex),
          { shouldValidate: true, shouldDirty: true }
        );
      }
    },
    [form, rows]
  );

  // Procesar actualización de fila
  const processRowUpdate = useCallback(
    (newRow: GridRowModel<GridTenderItem>): GridRowModel<GridTenderItem> => {
      console.log("[TenderItemsTable] processRowUpdate called", { newRow });

      // Calcular totales automáticamente
      const subtotal = calculateItemSubtotal(newRow);
      const taxAmount = calculateItemTax(newRow);
      const total = calculateItemTotal(newRow);

      const updatedRow = {
        ...newRow,
        subtotal,
        taxAmount,
        total,
      };

      // Actualizar en el formulario
      const currentItems = form.getValues("items") || [];
      const rowIndex = rows.findIndex((row) => row.gridId === newRow.gridId);

      console.log("[TenderItemsTable] Finding row index:", { gridId: newRow.gridId, rowIndex });

      if (rowIndex === -1) {
        console.error("[TenderItemsTable] Row not found in items", newRow.gridId);
        // No detener el proceso, solo logear el error
        return updatedRow;
      }

      if (rowIndex >= 0) {
        // Remover campos temporales antes de guardar
        const { gridId, subtotal: sub, total: tot, taxAmount: tax, _tempId, ...itemData } = updatedRow;

        const updatedItems = [...currentItems];
        updatedItems[rowIndex] = {
          ...updatedItems[rowIndex],
          ...itemData,
        };

        console.log("[TenderItemsTable] Updating items in form:", updatedItems);

        form.setValue("items", updatedItems, { shouldValidate: true, shouldDirty: true });
      }

      const rowId = (newRow.gridId as GridRowId) ?? (newRow.id as GridRowId);
      if (rowId) {
        setRowModesModel((prev) => {
          const newModel: GridRowModesModel = { ...prev };
          newModel[rowId] = { mode: GridRowModes.View };
          return newModel;
        });
      }

      return updatedRow;
    },
    [form, rows]
  );

  const handleRowEditStop: GridEventListener<"rowEditStop"> = (params, event) => {
    if (params.reason === GridRowEditStopReasons.rowFocusOut) {
      event.defaultMuiPrevented = true;
    }
  };

  const handleProcessRowUpdateError = useCallback((error: Error) => {
    console.error("[TenderItemsTable] Error updating row:", error);
  }, []);
  const handleRowModesModelChange = useCallback((newModel: GridRowModesModel) => {
    setRowModesModel(newModel);
  }, []);

  // Definición de columnas

  const columns: GridColDef<GridTenderItem>[] = useMemo(
    () => [
      {
        field: "descripcion",
        headerName: "Producto / Servicio",
        width: 300,
        editable: editable,
        renderEditCell: (params) => (
          <ProductAutocompleteCell {...params} orgId={orgId} />
        ),
      },
      {
        field: "codigo_unspsc",
        headerName: "Código UNSPSC",
        width: 140,
        editable: editable,
      },
      {
        field: "unidad",
        headerName: "Unidad",
        width: 100,
        editable: editable,
      },
      {
        field: "cantidad",
        headerName: "Cantidad",
        width: 120,
        type: "number",
        editable: editable,
        valueParser: (value) => {
          const parsed = Number(value);
          return Number.isNaN(parsed) || parsed < 0 ? 0 : parsed;
        },
      },
      {
        field: "precio_unitario",
        headerName: "Precio Unitario",
        width: 150,
        type: "number",
        editable: editable,
        valueParser: (value) => {
          const parsed = Number(value);
          return Number.isNaN(parsed) || parsed < 0 ? 0 : parsed;
        },
        valueFormatter: (value) => {
          return value != null
            ? Number(value).toLocaleString("es-DO", {
                style: "currency",
                currency: "DOP",
              })
            : "";
        },
      },
      {
        field: "impuestos",
        headerName: "ITBIS (%)",
        width: 120,
        type: "number",
        editable: editable,
        valueParser: (value) => {
          const parsed = Number(value);
          if (Number.isNaN(parsed)) return 0;
          if (parsed < 0) return 0;
          if (parsed > 100) return 100;
          return parsed;
        },
      },
      {
        field: "subtotal",
        headerName: "Subtotal",
        width: 150,
        type: "number",
        editable: false,
        valueGetter: (value, row) => calculateItemSubtotal(row),
        valueFormatter: (value) => {
          return value != null
            ? Number(value).toLocaleString("es-DO", {
                style: "currency",
                currency: "DOP",
              })
            : "";
        },
      },
      {
        field: "taxAmount",
        headerName: "Impuestos",
        width: 130,
        type: "number",
        editable: false,
        valueGetter: (value, row) => calculateItemTax(row),
        valueFormatter: (value) => {
          return value != null
            ? Number(value).toLocaleString("es-DO", {
                style: "currency",
                currency: "DOP",
              })
            : "";
        },
      },
      {
        field: "total",
        headerName: "Total",
        width: 150,
        type: "number",
        editable: false,
        valueGetter: (value, row) => calculateItemTotal(row),
        valueFormatter: (value) => {
          return value != null
            ? Number(value).toLocaleString("es-DO", {
                style: "currency",
                currency: "DOP",
              })
            : "";
        },
      },
      {
        field: "actions",
        type: "actions",
        headerName: "Acciones",
        width: 100,
        getActions: ({ id }) => {
          if (!editable) return [];

          return [
            <GridActionsCellItem
              key="duplicate"
              icon={<Copy className="h-4 w-4" />}
              label="Duplicar"
              onClick={() => handleDuplicateRow(id)}
              color="inherit"
            />,
            <GridActionsCellItem
              key="delete"
              icon={<Trash2 className="h-4 w-4" />}
              label="Eliminar"
              onClick={() => handleDeleteRow(id)}
              color="inherit"
              disabled={rows.length <= 1}
            />,
          ];
        },
      },
    ],
    [editable, orgId, handleDuplicateRow, handleDeleteRow, rows.length]
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-base font-semibold">Propuesta Económica</CardTitle>
        <CardDescription>
          Detalla cada partida ofertada. Haz clic en las celdas para editar. Los totales se
          calculan automáticamente.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* DataGrid */}
        <Box sx={{ height: 500, width: "100%" }}>
          <DataGrid
            rows={rows}
            columns={columns}
            getRowId={(row) => row.gridId}
            editMode="row"
            rowModesModel={rowModesModel}
            onRowModesModelChange={handleRowModesModelChange}
            onRowEditStop={handleRowEditStop}
            processRowUpdate={processRowUpdate}
            onProcessRowUpdateError={handleProcessRowUpdateError}
            disableRowSelectionOnClick
            disableColumnMenu
            isCellEditable={(params) => editable}
            onRowEditStart={(params) => {
              console.log("[TenderItemsTable] Row edit start:", params.id);
            }}
            sx={{
              "& .MuiDataGrid-cell:focus": {
                outline: "none",
              },
              "& .MuiDataGrid-cell:focus-within": {
                outline: "2px solid #3b82f6",
                outlineOffset: "-1px",
              },
            }}
          />
        </Box>

        {editable && (
          <div className="flex justify-start gap-2 pt-2">
            <Button
              onClick={handleAddRow}
              startIcon={<Plus className="h-4 w-4" />}
              variant="outlined"
              size="medium"
            >
              Añadir ítem
            </Button>
          </div>
        )}

        {/* Resumen de totales */}
        <Paper elevation={0} sx={{ bgcolor: "grey.50", p: 2 }}>
          <Stack spacing={1.5}>
            <Box display="flex" justifyContent="space-between" alignItems="center">
              <Typography variant="body2" color="text.secondary">
                Subtotal
              </Typography>
              <Typography variant="body1" fontWeight="medium">
                {totales.subtotal.toLocaleString("es-DO", {
                  style: "currency",
                  currency: "DOP",
                })}
              </Typography>
            </Box>
            <Box display="flex" justifyContent="space-between" alignItems="center">
              <Typography variant="body2" color="text.secondary">
                ITBIS e Impuestos
              </Typography>
              <Typography variant="body1" fontWeight="medium">
                {totales.impuestos.toLocaleString("es-DO", {
                  style: "currency",
                  currency: "DOP",
                })}
              </Typography>
            </Box>
            <Box
              sx={{ borderTop: 1, borderColor: "divider", pt: 1.5 }}
              display="flex"
              justifyContent="space-between"
              alignItems="center"
            >
              <Typography variant="h6" fontWeight="semibold">
                Total General
              </Typography>
              <Typography variant="h5" fontWeight="bold" color="primary">
                {totales.total.toLocaleString("es-DO", {
                  style: "currency",
                  currency: "DOP",
                })}
              </Typography>
            </Box>
          </Stack>
        </Paper>

        {/* Notas de ayuda */}
        {editable && (
          <Box sx={{ bgcolor: "info.50", p: 2, borderRadius: 1 }}>
            <Typography variant="caption" color="text.secondary">
              <strong>Tip:</strong> Haz doble clic en una celda para editarla. Presiona Enter para
              guardar los cambios o Escape para cancelar. La columna &quot;Producto/Servicio&quot;
              permite buscar y auto-llenar los datos desde tu catálogo.
            </Typography>
          </Box>
        )}
      </CardContent>
    </Card>
  );
}
