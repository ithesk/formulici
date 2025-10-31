"use client";

import { useState, useCallback } from "react";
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
import { CreateProductDialog } from "@/components/quotes/create-product-dialog";
import { calculateLineTotal, formatCurrency } from "@/lib/utils/calculations";
import type { Product } from "@/lib/validations/quote";
import { toast } from "sonner";
import { debounce } from "@/lib/utils";

interface ProductOption extends Product {
  isCreateNew?: boolean;
}

interface LineItem {
  descripcion: string;
  codigo_unspsc?: string;
  unidad: string;
  cantidad: number;
  precio_unitario: number;
  impuestos: number;
  notas?: string;
}

interface ProductServiceTableProps {
  /**
   * Field name in the form (e.g., "items", "lines")
   */
  fieldName: string;
  /**
   * Whether to show the UNSPSC code column
   */
  showUnspscCode?: boolean;
  /**
   * Minimum number of lines required
   */
  minLines?: number;
  /**
   * Custom class name for the container
   */
  className?: string;
}

export function ProductServiceTable({
  fieldName = "items",
  showUnspscCode = true,
  minLines = 1,
  className = "",
}: ProductServiceTableProps) {
  const { control, watch, setValue, formState: { errors } } = useFormContext<any>();
  const { fields, append, remove } = useFieldArray({
    control,
    name: fieldName,
  });

  const [productSearches, setProductSearches] = useState<Record<number, string>>({});
  const [productOptions, setProductOptions] = useState<Record<number, ProductOption[]>>({});
  const [loadingProducts, setLoadingProducts] = useState<Record<number, boolean>>({});
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [activeLineIndex, setActiveLineIndex] = useState<number | null>(null);

  const items: LineItem[] = watch(fieldName);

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

    setValue(`${fieldName}.${lineIndex}.descripcion`, product.name);
    setValue(`${fieldName}.${lineIndex}.precio_unitario`, product.basePrice);
    setValue(`${fieldName}.${lineIndex}.impuestos`, product.taxRate);
    setValue(`${fieldName}.${lineIndex}.unidad`, product.unit || "UND");

    // Set default quantity if not set
    if (!items[lineIndex]?.cantidad) {
      setValue(`${fieldName}.${lineIndex}.cantidad`, 1);
    }

    // Trigger form re-render to update totals
    setValue(fieldName, [...items]);
  };

  const handleProductCreated = (product: Product) => {
    if (activeLineIndex !== null) {
      handleProductSelect(activeLineIndex, product);
    }
  };

  const handleAddLine = () => {
    append({
      descripcion: "",
      codigo_unspsc: "",
      unidad: "UND",
      cantidad: 1,
      precio_unitario: 0,
      impuestos: 18,
      notas: "",
    });
    // Force re-render to update totals
    setTimeout(() => {
      const currentItems = watch(fieldName);
      setValue(fieldName, [...currentItems], { shouldValidate: false });
    }, 0);
  };

  const handleDuplicateLine = (index: number) => {
    const item = items[index];
    append({ ...item, id: undefined });
    toast.success("Línea duplicada");
    // Force re-render to update totals
    setTimeout(() => {
      const currentItems = watch(fieldName);
      setValue(fieldName, [...currentItems], { shouldValidate: false });
    }, 0);
  };

  const handleRemoveLine = (index: number) => {
    if (fields.length <= minLines) {
      toast.error(`Debe mantener al menos ${minLines} línea${minLines > 1 ? 's' : ''}`);
      return;
    }
    remove(index);
    toast.success("Línea eliminada");
    // Force re-render to update totals
    setTimeout(() => {
      const currentItems = watch(fieldName);
      setValue(fieldName, [...currentItems], { shouldValidate: false });
    }, 0);
  };

  const getLineTotal = (lineIndex: number) => {
    const item = items[lineIndex];
    if (!item) return 0;

    return calculateLineTotal({
      quantity: item.cantidad || 0,
      unitPrice: item.precio_unitario || 0,
      discount: 0,
      taxRate: item.impuestos || 18,
    });
  };

  const getFieldError = (index: number, field: keyof LineItem) => {
    const fieldErrors = errors as any;
    return fieldErrors?.[fieldName]?.[index]?.[field];
  };

  return (
    <>
      <div className={`rounded-xl border bg-white shadow-sm ${className}`}>
        <div className="overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow className="bg-gray-50">
                <TableHead className={showUnspscCode ? "w-[30%]" : "w-[35%]"}>
                  Producto/Servicio
                </TableHead>
                {showUnspscCode && (
                  <TableHead className="w-[12%]">Código UNSPSC</TableHead>
                )}
                <TableHead className="w-[10%]">Unidad</TableHead>
                <TableHead className="w-[10%]">Cantidad</TableHead>
                <TableHead className="w-[12%]">Precio Unit.</TableHead>
                <TableHead className="w-[10%]">ITBIS (%)</TableHead>
                <TableHead className="w-[12%]">Total</TableHead>
                <TableHead className="w-[4%] text-right">Acciones</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {fields.map((field, index) => (
                <TableRow key={field.id}>
                  <TableCell>
                    <Controller
                      name={`${fieldName}.${index}.descripcion`}
                      control={control}
                      render={({ field: { value, onChange } }) => (
                        <Autocomplete
                          options={productOptions[index] || []}
                          getOptionLabel={(option) =>
                            typeof option === "string" ? option : option.name
                          }
                          loading={loadingProducts[index]}
                          onInputChange={(_, newValue) => {
                            onChange(newValue);
                            handleProductSearch(index, newValue);
                          }}
                          onChange={(_, newValue) => handleProductSelect(index, newValue)}
                          freeSolo
                          value={value || ""}
                          renderInput={(params) => (
                            <TextField
                              {...params}
                              placeholder="Buscar o escribir producto..."
                              error={!!getFieldError(index, "descripcion")}
                              helperText={getFieldError(index, "descripcion")?.message}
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

                  {showUnspscCode && (
                    <TableCell>
                      <Controller
                        name={`${fieldName}.${index}.codigo_unspsc`}
                        control={control}
                        render={({ field }) => (
                          <Input
                            type="text"
                            {...field}
                            value={field.value || ""}
                            placeholder="Código"
                            className={getFieldError(index, "codigo_unspsc") ? "border-red-500" : ""}
                          />
                        )}
                      />
                    </TableCell>
                  )}

                  <TableCell>
                    <Controller
                      name={`${fieldName}.${index}.unidad`}
                      control={control}
                      render={({ field }) => (
                        <Input
                          type="text"
                          {...field}
                          value={field.value || "UND"}
                          placeholder="UND"
                          className={getFieldError(index, "unidad") ? "border-red-500" : ""}
                        />
                      )}
                    />
                  </TableCell>

                  <TableCell>
                    <Controller
                      name={`${fieldName}.${index}.cantidad`}
                      control={control}
                      render={({ field }) => (
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          {...field}
                          onChange={(e) => {
                            const newValue = parseFloat(e.target.value) || 0;
                            field.onChange(newValue);
                            // Force update to trigger totals recalculation
                            setTimeout(() => setValue(fieldName, [...items]), 0);
                          }}
                          className={getFieldError(index, "cantidad") ? "border-red-500" : ""}
                        />
                      )}
                    />
                  </TableCell>

                  <TableCell>
                    <Controller
                      name={`${fieldName}.${index}.precio_unitario`}
                      control={control}
                      render={({ field }) => (
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          {...field}
                          onChange={(e) => {
                            const newValue = parseFloat(e.target.value) || 0;
                            field.onChange(newValue);
                            // Force update to trigger totals recalculation
                            setTimeout(() => setValue(fieldName, [...items]), 0);
                          }}
                          className={getFieldError(index, "precio_unitario") ? "border-red-500" : ""}
                        />
                      )}
                    />
                  </TableCell>

                  <TableCell>
                    <Controller
                      name={`${fieldName}.${index}.impuestos`}
                      control={control}
                      render={({ field }) => (
                        <Input
                          type="number"
                          step="0.01"
                          min="0"
                          max="100"
                          {...field}
                          onChange={(e) => {
                            const newValue = parseFloat(e.target.value) || 0;
                            field.onChange(newValue);
                            // Force update to trigger totals recalculation
                            setTimeout(() => setValue(fieldName, [...items]), 0);
                          }}
                          className={getFieldError(index, "impuestos") ? "border-red-500" : ""}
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
            Añadir Ítem
          </Button>
        </div>

        {errors[fieldName] && typeof (errors as any)[fieldName].message === "string" && (
          <div className="border-t bg-red-50 p-3">
            <p className="text-sm text-red-600">{(errors as any)[fieldName].message}</p>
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
