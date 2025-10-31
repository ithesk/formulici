"use client";

import { useCallback, useEffect, useMemo, useState } from "react";

import { Plus } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import { Command, CommandEmpty, CommandGroup, CommandInput, CommandItem, CommandList } from "@/components/ui/command";
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { ScrollArea } from "@/components/ui/scroll-area";
import { cn } from "@/lib/utils";
import type { OrgInstitution } from "@/types/database";

interface InstitutionPickerProps {
  value?: string | null;
  onSelect: (institution: OrgInstitution | null) => void;
  disabled?: boolean;
  initialInstitution?: OrgInstitution | null;
}

type InstitutionFormState = {
  nombre: string;
  rnc: string;
  direccion: string;
  contacto_nombre: string;
  contacto_telefono: string;
  contacto_email: string;
};

const INITIAL_FORM: InstitutionFormState = {
  nombre: "",
  rnc: "",
  direccion: "",
  contacto_nombre: "",
  contacto_telefono: "",
  contacto_email: "",
};

export function InstitutionPicker({ value, onSelect, disabled, initialInstitution }: InstitutionPickerProps) {
  const [open, setOpen] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [institutions, setInstitutions] = useState<OrgInstitution[]>(() =>
    initialInstitution ? [initialInstitution] : [],
  );
  const [formState, setFormState] = useState<InstitutionFormState>(INITIAL_FORM);
  const [isSaving, setIsSaving] = useState(false);

  const selected = useMemo(() => {
    return institutions.find((institution) => institution.id === value) ?? null;
  }, [institutions, value]);

  const loadInstitutions = useCallback(async (term?: string) => {
    try {
      setIsLoading(true);
      const params = new URLSearchParams();
      if (term) {
        params.set("search", term);
      }
      const response = await fetch(`/api/institutions?${params.toString()}`, { cache: "no-store" });

      if (!response.ok) {
        throw new Error("No se pudieron cargar las instituciones.");
      }

      const payload = await response.json();
      const items = Array.isArray(payload.data) ? (payload.data as OrgInstitution[]) : [];
      setInstitutions(items);
    } catch (error) {
      console.error("[InstitutionPicker] Error loading institutions:", error);
      toast.error("No se pudieron cargar las instituciones registradas.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadInstitutions();
  }, [loadInstitutions]);

  useEffect(() => {
    const handler = setTimeout(() => {
      void loadInstitutions(search);
    }, 300);

    return () => clearTimeout(handler);
  }, [search, loadInstitutions]);

  useEffect(() => {
    if (initialInstitution) {
      setInstitutions((prev) => {
        const exists = prev.some((item) => item.id === initialInstitution.id);
        return exists ? prev : [initialInstitution, ...prev];
      });
    }
  }, [initialInstitution]);

  const handleSelect = (institution: OrgInstitution | null) => {
    onSelect(institution);
    setOpen(false);
  };

  const handleCreateInstitution = async () => {
    if (disabled) {
      return;
    }

    const nombre = formState.nombre.trim();
    if (!nombre) {
      toast.error("Ingresa el nombre de la institución.");
      return;
    }

    try {
      setIsSaving(true);
      const response = await fetch("/api/institutions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formState),
      });

      if (!response.ok) {
        const payload = await response.json().catch(() => ({}));
        throw new Error(payload.error ?? "No se pudo crear la institución.");
      }

      const payload = await response.json();
      const newInstitution = payload.data as OrgInstitution;

      setInstitutions((prev) => [newInstitution, ...prev]);
      handleSelect(newInstitution);
      setFormState(INITIAL_FORM);
      setCreateOpen(false);
      toast.success("Institución registrada correctamente.");
    } catch (error) {
      console.error("[InstitutionPicker] Error creating institution:", error);
      toast.error("No se pudo crear la institución", {
        description: error instanceof Error ? error.message : "Intenta nuevamente.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  const selectedLabel = selected ? selected.nombre : "Selecciona una institución";

  return (
    <>
      <div className="space-y-2">
        <Popover open={open} onOpenChange={setOpen}>
          <PopoverTrigger asChild>
            <Button
              type="button"
              variant="outline"
              role="combobox"
              aria-expanded={open}
              className={cn("w-full justify-between", disabled && "cursor-not-allowed opacity-70")}
              disabled={disabled}
            >
              <span className="truncate">{selectedLabel}</span>
              <span className="text-muted-foreground ml-2 text-xs">Buscar</span>
            </Button>
          </PopoverTrigger>
          <PopoverContent className="w-[420px] p-0" align="start">
            <Command>
              <CommandInput placeholder="Buscar institución..." value={search} onValueChange={setSearch} />
              <CommandList>
                <CommandEmpty>{isLoading ? "Cargando..." : "Sin resultados. Crea una nueva institución."}</CommandEmpty>
                <CommandGroup>
                  <ScrollArea className="max-h-64 space-y-1">
                    {institutions.map((institution) => (
                      <CommandItem
                        key={institution.id}
                        value={institution.id}
                        onSelect={() => handleSelect(institution)}
                        className="flex flex-col items-start py-2"
                      >
                        <span className="font-medium">{institution.nombre}</span>
                        {institution.rnc && (
                          <span className="text-muted-foreground text-xs">RNC: {institution.rnc}</span>
                        )}
                        {institution.contacto_nombre && (
                          <span className="text-muted-foreground text-xs">Contacto: {institution.contacto_nombre}</span>
                        )}
                      </CommandItem>
                    ))}
                    {!disabled && (
                      <CommandItem
                        value="__create__"
                        onSelect={() => {
                          setOpen(false);
                          setCreateOpen(true);
                        }}
                        className="mt-2 flex items-center gap-2 border-t pt-2 font-medium"
                      >
                        <Plus className="h-4 w-4" />
                        Registrar nueva institución
                      </CommandItem>
                    )}
                  </ScrollArea>
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
        {!disabled && (
          <Button variant="link" type="button" className="px-0 text-sm" onClick={() => setCreateOpen(true)}>
            + Registrar nueva institución
          </Button>
        )}
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Registrar institución</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="institution-nombre">Nombre</Label>
              <Input
                id="institution-nombre"
                value={formState.nombre}
                onChange={(event) => setFormState((prev) => ({ ...prev, nombre: event.target.value }))}
                placeholder="Ministerio de Salud Pública"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="institution-rnc">RNC</Label>
              <Input
                id="institution-rnc"
                value={formState.rnc}
                onChange={(event) => setFormState((prev) => ({ ...prev, rnc: event.target.value }))}
                placeholder="###-#######-#"
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="institution-direccion">Dirección</Label>
              <Input
                id="institution-direccion"
                value={formState.direccion}
                onChange={(event) => setFormState((prev) => ({ ...prev, direccion: event.target.value }))}
                placeholder="Dirección completa"
              />
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="institution-contacto">Nombre de contacto</Label>
                <Input
                  id="institution-contacto"
                  value={formState.contacto_nombre}
                  onChange={(event) => setFormState((prev) => ({ ...prev, contacto_nombre: event.target.value }))}
                  placeholder="Nombre del contacto"
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="institution-telefono">Teléfono de contacto</Label>
                <Input
                  id="institution-telefono"
                  value={formState.contacto_telefono}
                  onChange={(event) => setFormState((prev) => ({ ...prev, contacto_telefono: event.target.value }))}
                  placeholder="+1 809 ..."
                />
              </div>
              <div className="space-y-2 md:col-span-2">
                <Label htmlFor="institution-email">Correo de contacto</Label>
                <Input
                  id="institution-email"
                  value={formState.contacto_email}
                  onChange={(event) => setFormState((prev) => ({ ...prev, contacto_email: event.target.value }))}
                  placeholder="contacto@institucion.gov.do"
                />
              </div>
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)} type="button">
              Cancelar
            </Button>
            <Button type="button" onClick={handleCreateInstitution} disabled={isSaving}>
              {isSaving ? "Guardando..." : "Guardar institución"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
