"use client";

import { useEffect, useState, useCallback } from "react";
import { Check, ChevronsUpDown, Plus, Search } from "lucide-react";

import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import type { Product } from "@/types/database";
import { ProductCreateModal } from "./product-create-modal";

interface ProductAutocompleteProps {
  value?: string;
  onSelect: (product: Product | null) => void;
  onCreateNew?: () => void;
  orgId: string;
  disabled?: boolean;
  placeholder?: string;
}

export function ProductAutocomplete({
  value,
  onSelect,
  orgId,
  disabled = false,
  placeholder = "Buscar producto o servicio...",
}: ProductAutocompleteProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [products, setProducts] = useState<Product[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState<Product | null>(null);
  const [showCreateModal, setShowCreateModal] = useState(false);

  // Buscar productos
  const searchProducts = useCallback(
    async (searchTerm: string) => {
      if (!orgId) return;

      setIsLoading(true);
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
        setProducts(result.data || []);
      } catch (error) {
        console.error("[ProductAutocomplete] Error searching products:", error);
        setProducts([]);
      } finally {
        setIsLoading(false);
      }
    },
    [orgId]
  );

  // Efecto para buscar al escribir
  useEffect(() => {
    const delayDebounce = setTimeout(() => {
      if (open) {
        searchProducts(search);
      }
    }, 300);

    return () => clearTimeout(delayDebounce);
  }, [search, open, searchProducts]);

  // Cargar productos inicialmente
  useEffect(() => {
    if (open && products.length === 0) {
      searchProducts("");
    }
  }, [open, products.length, searchProducts]);

  const handleSelect = (product: Product) => {
    setSelectedProduct(product);
    onSelect(product);
    setOpen(false);
  };

  const handleCreateNew = () => {
    setShowCreateModal(true);
    setOpen(false);
  };

  const handleProductCreated = (newProduct: Product) => {
    setProducts((prev) => [newProduct, ...prev]);
    setSelectedProduct(newProduct);
    onSelect(newProduct);
  };

  return (
    <>
      <Popover open={open} onOpenChange={setOpen}>
        <PopoverTrigger asChild>
          <Button
            variant="outline"
            role="combobox"
            aria-expanded={open}
            className="w-full justify-between"
            disabled={disabled}
          >
            <span className="truncate">
              {selectedProduct?.nombre || placeholder}
            </span>
            <ChevronsUpDown className="ml-2 h-4 w-4 shrink-0 opacity-50" />
          </Button>
        </PopoverTrigger>
        <PopoverContent className="w-[400px] p-0" align="start">
          <Command shouldFilter={false}>
            <CommandInput
              placeholder="Buscar por nombre, código..."
              value={search}
              onValueChange={setSearch}
            />
            <CommandList>
              {isLoading ? (
                <div className="py-6 text-center text-sm">
                  <Search className="mx-auto h-6 w-6 animate-pulse text-muted-foreground" />
                  <p className="text-muted-foreground mt-2">Buscando productos...</p>
                </div>
              ) : products.length === 0 ? (
                <CommandEmpty>
                  <div className="py-4 text-center">
                    <p className="text-muted-foreground text-sm">No se encontraron productos</p>
                    {search && (
                      <p className="text-muted-foreground mt-1 text-xs">
                        para &quot;{search}&quot;
                      </p>
                    )}
                  </div>
                </CommandEmpty>
              ) : (
                <CommandGroup>
                  {products.map((product) => (
                    <CommandItem
                      key={product.id}
                      value={product.id}
                      onSelect={() => handleSelect(product)}
                      className="cursor-pointer"
                    >
                      <Check
                        className={cn(
                          "mr-2 h-4 w-4",
                          selectedProduct?.id === product.id ? "opacity-100" : "opacity-0"
                        )}
                      />
                      <div className="flex flex-col">
                        <span className="font-medium">{product.nombre}</span>
                        <div className="text-muted-foreground flex items-center gap-2 text-xs">
                          {product.codigo_unspsc && (
                            <span>UNSPSC: {product.codigo_unspsc}</span>
                          )}
                          {product.categoria && <span>• {product.categoria}</span>}
                          {product.precio_base && Number(product.precio_base) > 0 && (
                            <span>
                              • {Number(product.precio_base).toLocaleString("es-DO", {
                                style: "currency",
                                currency: "DOP",
                              })}
                            </span>
                          )}
                        </div>
                      </div>
                    </CommandItem>
                  ))}
                </CommandGroup>
              )}

              <CommandSeparator />
              <CommandGroup>
                <CommandItem
                  onSelect={handleCreateNew}
                  className="cursor-pointer"
                >
                  <Plus className="mr-2 h-4 w-4" />
                  <span className="font-medium">Crear nuevo producto</span>
                </CommandItem>
              </CommandGroup>
            </CommandList>
          </Command>
        </PopoverContent>
      </Popover>

      <ProductCreateModal
        open={showCreateModal}
        onOpenChange={setShowCreateModal}
        onProductCreated={handleProductCreated}
        orgId={orgId}
        defaultValues={{ nombre: search }}
      />
    </>
  );
}
