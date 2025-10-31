"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import { GridRenderEditCellParams, useGridApiContext } from "@mui/x-data-grid";
import { Autocomplete, TextField, CircularProgress, Box, Typography } from "@mui/material";
import { Plus } from "lucide-react";
import type { Product } from "@/types/database";
import { ProductCreateModal } from "./product-create-modal";

interface ProductAutocompleteOption {
  id: string;
  label: string;
  product: Product | null;
  isCreateNew?: boolean;
}

interface ProductAutocompleteCellProps extends GridRenderEditCellParams {
  orgId: string;
}

export function ProductAutocompleteCell(props: ProductAutocompleteCellProps) {
  const { id, field, value, orgId } = props;
  const apiRef = useGridApiContext();
  const [open, setOpen] = useState(false);
  const [options, setOptions] = useState<ProductAutocompleteOption[]>([]);
  const [loading, setLoading] = useState(false);
  const [inputValue, setInputValue] = useState("");
  const [showCreateModal, setShowCreateModal] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  // Buscar productos
  const searchProducts = useCallback(
    async (searchTerm: string) => {
      if (!orgId) return;

      setLoading(true);
      try {
        const params = new URLSearchParams({
          search: searchTerm,
          limit: "20",
          activo: "true",
        });

        const response = await fetch(`/api/products?${params}`);
        if (!response.ok) {
          throw new Error("Error al buscar productos");
        }

        const result = await response.json();
        const products: Product[] = result.data || [];

        const productOptions: ProductAutocompleteOption[] = products.map((product) => ({
          id: product.id,
          label: product.nombre,
          product,
        }));

        // Agregar opción "Crear nuevo"
        productOptions.push({
          id: "create-new",
          label: `Crear nuevo producto "${searchTerm}"`,
          product: null,
          isCreateNew: true,
        });

        setOptions(productOptions);
      } catch (error) {
        console.error("[ProductAutocompleteCell] Error searching products:", error);
        setOptions([]);
      } finally {
        setLoading(false);
      }
    },
    [orgId]
  );

  // Buscar al escribir
  useEffect(() => {
    if (!open) return;

    const delayDebounce = setTimeout(() => {
      searchProducts(inputValue);
    }, 300);

    return () => clearTimeout(delayDebounce);
  }, [inputValue, open, searchProducts]);

  // Focus al montar
  useEffect(() => {
    if (inputRef.current) {
      inputRef.current.focus();
    }
  }, []);

  const handleChange = async (
    event: React.SyntheticEvent,
    newValue: ProductAutocompleteOption | null
  ) => {
    console.log("[ProductAutocompleteCell] handleChange called", { newValue, id, field });

    if (!newValue) return;

    if (newValue.isCreateNew) {
      console.log("[ProductAutocompleteCell] Opening create modal");
      setShowCreateModal(true);
      return;
    }

    if (newValue.product) {
      const product = newValue.product;
      console.log("[ProductAutocompleteCell] Product selected:", product);

      try {
        // Actualizar múltiples campos en la fila usando await para asegurar que se aplican
        await apiRef.current.setEditCellValue({
          id,
          field: "descripcion",
          value: product.nombre,
        });

        console.log("[ProductAutocompleteCell] Updated descripcion");

        await apiRef.current.setEditCellValue({
          id,
          field: "codigo_unspsc",
          value: product.codigo_unspsc || "",
        });

        console.log("[ProductAutocompleteCell] Updated codigo_unspsc");

        await apiRef.current.setEditCellValue({
          id,
          field: "unidad",
          value: product.unidad,
        });

        console.log("[ProductAutocompleteCell] Updated unidad");

        await apiRef.current.setEditCellValue({
          id,
          field: "precio_unitario",
          value: Number(product.precio_base),
        });

        console.log("[ProductAutocompleteCell] Updated precio_unitario");

        await apiRef.current.setEditCellValue({
          id,
          field: "impuestos",
          value: Number(product.impuesto_por_defecto || 0),
        });

        console.log("[ProductAutocompleteCell] Updated impuestos");

        // Salir del modo de edición después de actualizar todos los campos
        apiRef.current.stopRowEditMode({ id, ignoreModifications: false });
        console.log("[ProductAutocompleteCell] Stopped row edit mode");
      } catch (error) {
        console.error("[ProductAutocompleteCell] Error updating cell values:", error);
      }
    }
  };

  const handleProductCreated = async (newProduct: Product) => {
    console.log("[ProductAutocompleteCell] handleProductCreated called", newProduct);

    try {
      // Auto-llenar con el producto creado
      await apiRef.current.setEditCellValue({
        id,
        field: "descripcion",
        value: newProduct.nombre,
      });

      await apiRef.current.setEditCellValue({
        id,
        field: "codigo_unspsc",
        value: newProduct.codigo_unspsc || "",
      });

      await apiRef.current.setEditCellValue({
        id,
        field: "unidad",
        value: newProduct.unidad,
      });

      await apiRef.current.setEditCellValue({
        id,
        field: "precio_unitario",
        value: Number(newProduct.precio_base),
      });

      await apiRef.current.setEditCellValue({
        id,
        field: "impuestos",
        value: Number(newProduct.impuesto_por_defecto || 0),
      });

      apiRef.current.stopRowEditMode({ id, ignoreModifications: false });
      console.log("[ProductAutocompleteCell] Product created and row updated");
    } catch (error) {
      console.error("[ProductAutocompleteCell] Error updating row with created product:", error);
    }
  };

  return (
    <>
      <Autocomplete
        open={open}
        onOpen={() => setOpen(true)}
        onClose={() => setOpen(false)}
        value={null}
        onChange={handleChange}
        inputValue={inputValue}
        onInputChange={(event, newInputValue) => {
          setInputValue(newInputValue);
        }}
        options={options}
        getOptionLabel={(option) => option.label}
        loading={loading}
        fullWidth
        autoHighlight
        filterOptions={(x) => x}
        renderInput={(params) => (
          <TextField
            {...params}
            inputRef={inputRef}
            placeholder="Buscar producto..."
            variant="standard"
            InputProps={{
              ...params.InputProps,
              endAdornment: (
                <>
                  {loading ? <CircularProgress color="inherit" size={20} /> : null}
                  {params.InputProps.endAdornment}
                </>
              ),
            }}
          />
        )}
        renderOption={(props, option) => (
          <Box component="li" {...props} key={option.id}>
            {option.isCreateNew ? (
              <Box sx={{ display: "flex", alignItems: "center", gap: 1, color: "primary.main" }}>
                <Plus size={16} />
                <Typography variant="body2" fontWeight="medium">
                  {option.label}
                </Typography>
              </Box>
            ) : (
              <Box>
                <Typography variant="body2" fontWeight="medium">
                  {option.label}
                </Typography>
                {option.product && (
                  <Typography variant="caption" color="text.secondary">
                    {option.product.codigo_unspsc && `UNSPSC: ${option.product.codigo_unspsc}`}
                    {option.product.categoria && ` • ${option.product.categoria}`}
                    {option.product.precio_base &&
                      Number(option.product.precio_base) > 0 &&
                      ` • ${Number(option.product.precio_base).toLocaleString("es-DO", {
                        style: "currency",
                        currency: "DOP",
                      })}`}
                  </Typography>
                )}
              </Box>
            )}
          </Box>
        )}
      />

      <ProductCreateModal
        open={showCreateModal}
        onOpenChange={setShowCreateModal}
        onProductCreated={handleProductCreated}
        orgId={orgId}
        defaultValues={{ nombre: inputValue }}
      />
    </>
  );
}
