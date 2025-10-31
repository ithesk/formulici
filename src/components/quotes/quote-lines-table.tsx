"use client";

import { useState, useCallback, useMemo, useEffect } from "react";
import { useFieldArray, useFormContext, Controller } from "react-hook-form";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Autocomplete, TextField } from "@mui/material";
import { Trash2, Plus, Copy } from "lucide-react";
import { CreateProductDialog } from "./create-product-dialog";
import { calculateLineTotal, formatCurrency } from "@/lib/utils/calculations";
import type { QuoteFormData, Product } from "@/lib/validations/quote";
import { toast } from "sonner";
import { debounce } from "@/lib/utils";

interface ProductOption extends Product {
  isCreateNew?: boolean;
}

export function QuoteLinesTable() {
  const { control, watch, setValue, formState: { errors } } = useFormContext<QuoteFormData>();
  const { fields, append, remove } = useFieldArray({
    control,
    name: "lines",
  });

  const [productSearches, setProductSearches] = useState<Record<number, string>>({});
  const [productOptions, setProductOptions] = useState<Record<number, ProductOption[]>>({});
  const [loadingProducts, setLoadingProducts] = useState<Record<number, boolean>>({});
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [activeLineIndex, setActiveLineIndex] = useState<number | null>(null);

  const lines = watch("lines");

  // Debounced product search
  const searchProducts = useCallback(
    debounce(async (searchTerm: string, lineIndex: number) => {
      if (!searchTerm || searchTerm.length < 2) {
        setProductOptions((prev) => ({ ...prev, [lineIndex]: [] }));
        return;
      }

      setLoadingProducts((prev) => ({ ...prev, [lineIndex]: true }));

      try {
        const response = await fetch(`/api/products?search=${encodeURIComponent(searchTerm)}&limit=10&activo=true`);

        if (!response.ok) {
          throw new Error("Error al buscar productos");
        }

        const result = await response.json();
        const products: ProductOption[] = result.data.map((p: any) => ({
          id: p.id,
          name: p.nombre,
          description: p.descripcion,
          basePrice: parseFloat(p.precio_base),
          taxRate: parseFloat(p.impuesto_por_defecto),
          unit: p.unidad,
        }));

        // Add "Create new" option
        const optionsWithCreate: ProductOption[] = [
          ...products,
          {
            id: "create-new",
            name: `+ Crear nuevo producto "${searchTerm}"`,
            description: "",
            basePrice: 0,
            taxRate: 18,
            isCreateNew: true,
          },
        ];

        setProductOptions((prev) => ({ ...prev, [lineIndex]: optionsWithCreate }));
      } catch (error) {
        console.error("Error searching products:", error);
        toast.error("Error al buscar productos");
        setProductOptions((prev) => ({ ...prev, [lineIndex]: [] }));
      } finally {
        setLoadingProducts((prev) => ({ ...prev, [lineIndex]: false }));
      }
    }, 300),
    []
  );

  const handleProductSearch = (lineIndex: number, value: string) => {
    setProductSearches((prev) => ({ ...prev, [lineIndex]: value }));
    searchProducts(value, lineIndex);
  };

  const handleProductSelect = (lineIndex: number, product: ProductOption | null) => {
    if (!product) return;

    if (product.isCreateNew) {
      setActiveLineIndex(lineIndex);
      setCreateDialogOpen(true);
      return;
    }

    setValue(`lines.${lineIndex}.productId`, product.id);
    setValue(`lines.${lineIndex}.productName`, product.name);
    setValue(`lines.${lineIndex}.description`, product.description || "");
    setValue(`lines.${lineIndex}.unitPrice`, product.basePrice);
    setValue(`lines.${lineIndex}.taxRate`, product.taxRate);
    setValue(`lines.${lineIndex}.unit`, product.unit);

    // Set default quantity if not set
    if (!lines[lineIndex]?.quantity) {
      setValue(`lines.${lineIndex}.quantity`, 1);
    }
  };

  const handleProductCreated = (product: Product) => {
    if (activeLineIndex !== null) {
      handleProductSelect(activeLineIndex, product);
    }
  };

  const handleAddLine = () => {
    append({
      productId: "",
      productName: "",
      description: "",
      quantity: 1,
      unitPrice: 0,
      discount: 0,
      taxRate: 18,
      unit: "UND",
    });
  };

  const handleDuplicateLine = (index: number) => {
    const line = lines[index];
    append({ ...line });
    toast.success("Línea duplicada");
  };

  const handleRemoveLine = (index: number) => {
    if (fields.length === 1) {
      toast.error("Debe mantener al menos una línea");
      return;
    }
    remove(index);
    toast.success("Línea eliminada");
  };

  const getLineTotal = (lineIndex: number) => {
    const line = lines[lineIndex];
    if (!line) return 0;

    return calculateLineTotal({
      quantity: line.quantity || 0,
      unitPrice: line.unitPrice || 0,
      discount: line.discount || 0,
      taxRate: line.taxRate || 18,
    });
  };

  return (
    <>
      <div className="rounded-xl border bg-white shadow-sm">
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead className="w-[35%]">Producto</TableHead>
                <TableHead className="w-[12%]">Cantidad</TableHead>
                <TableHead className="w-[15%]">Precio Unit.</TableHead>
                <TableHead className="w-[12%]">Desc. (%)</TableHead>
                <TableHead className="w-[15%]">Total</TableHead>
                <TableHead className="w-[11%] text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {fields.map((field, index) => (
                <TableRow key={field.id}>
                  <TableCell>
                    <Controller
                      name={`lines.${index}.productId`}
                      control={control}
                      render={({ field: { value } }) => (
                        <Autocomplete
                          options={productOptions[index] || []}
                          getOptionLabel={(option) =>
                            typeof option === "string" ? option : option.name
                          }
                          loading={loadingProducts[index]}
                          onInputChange={(_, newValue) => handleProductSearch(index, newValue)}
                          onChange={(_, newValue) => handleProductSelect(index, newValue)}
                          value={
                            value
                              ? (productOptions[index] || []).find((p) => p.id === value) ||
                                null
                              : null
                          }
                          renderInput={(params) => (
                            <TextField
                              {...params}
                              placeholder="Buscar producto..."
                              error={!!errors.lines?.[index]?.productId}
                              helperText={errors.lines?.[index]?.productId?.message}
                              size="small"
                            />
                          )}
                          renderOption={(props, option) => (
                            <li {...props}>
                              <div className="flex flex-col">
                                <span
                                  className={
                                    option.isCreateNew
                                      ? "font-medium text-blue-600"
                                      : "font-medium"
                                  }
                                >
                                  {option.name}
                                </span>
                                {option.description && !option.isCreateNew && (
                                  <span className="text-xs text-gray-500">
                                    {option.description}
                                  </span>
                                )}
                              </div>
                            </li>
                          )}
                          noOptionsText="No se encontraron productos"
                          loadingText="Buscando..."
                        />
                      )}
                    />
                  </TableCell>

                  <TableCell>
                    <Controller
                      name={`lines.${index}.quantity`}
                      control={control}
                      render={({ field }) => (
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          className={errors.lines?.[index]?.quantity ? "border-red-500" : ""}
                        />
                      )}
                    />
                  </TableCell>

                  <TableCell>
                    <Controller
                      name={`lines.${index}.unitPrice`}
                      control={control}
                      render={({ field }) => (
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          className={errors.lines?.[index]?.unitPrice ? "border-red-500" : ""}
                        />
                      )}
                    />
                  </TableCell>

                  <TableCell>
                    <Controller
                      name={`lines.${index}.discount`}
                      control={control}
                      render={({ field }) => (
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          max="100"
                          {...field}
                          onChange={(e) => field.onChange(parseFloat(e.target.value) || 0)}
                          className={errors.lines?.[index]?.discount ? "border-red-500" : ""}
                        />
                      )}
                    />
                  </TableCell>

                  <TableCell>
                    <span className="font-semibold text-gray-900">
                      {formatCurrency(getLineTotal(index))}
                    </span>
                  </TableCell>

                  <TableCell className="text-right">
                    <div className="flex items-center justify-end gap-1">
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDuplicateLine(index)}
                        title="Duplicar línea"
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        onClick={() => handleRemoveLine(index)}
                        title="Eliminar línea"
                        className="text-red-600 hover:bg-red-50 hover:text-red-700"
                      >
                        <Trash2 className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>

        <div className="border-t bg-gray-50 p-4">
          <Button
            type="button"
            variant="outline"
            onClick={handleAddLine}
            className="w-full border-dashed"
          >
            <Plus className="mr-2 h-4 w-4" />
            Añadir Producto
          </Button>
        </div>

        {errors.lines && typeof errors.lines.message === "string" && (
          <div className="border-t bg-red-50 p-3">
            <p className="text-sm text-red-600">{errors.lines.message}</p>
          </div>
        )}
      </div>

      <CreateProductDialog
        open={createDialogOpen}
        onOpenChange={setCreateDialogOpen}
        onProductCreated={handleProductCreated}
      />
    </>
  );
}
