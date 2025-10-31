"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { cn } from "@/lib/utils";

type AssetKind = "logo" | "firma" | "sello";

export type SignAsset = {
  id: string;
  org_id: string;
  tipo: AssetKind;
  storage_path: string;
  archivo_url: string;
  ancho_mm: number | null;
  alto_mm: number | null;
  opacidad: number | null;
  posicion_por_plantilla: unknown;
};

type AssetState = {
  record?: SignAsset;
  file: File | null;
  previewUrl: string | null;
  ancho_mm: number;
  alto_mm: number;
  opacidad: number;
  metadataDirty: boolean;
};

const DEFAULT_WIDTH = 45;
const DEFAULT_HEIGHT = 20;

const assetConfig: Record<
  AssetKind,
  {
    title: string;
    description: string;
    helper: string;
    accept: string;
    recommended: string;
  }
> = {
  logo: {
    title: "Logo de la empresa",
    description:
      "Este logo se mostrará en el dashboard y encabezados de documentos.",
    helper: "Formatos permitidos: PNG, JPG o SVG. Máximo 1MB.",
    accept: "image/png,image/jpeg,image/svg+xml",
    recommended: "Resolución sugerida: 800×400 px, fondo transparente.",
  },
  firma: {
    title: "Firma del representante",
    description:
      "Firma digital aplicable en contratos y formularios oficiales.",
    helper: "Formatos permitidos: PNG o SVG. Máximo 1MB.",
    accept: "image/png,image/svg+xml",
    recommended: "Resolución sugerida: 800×400 px, fondo transparente.",
  },
  sello: {
    title: "Sello de la empresa",
    description:
      "Sello corporativo para certificar documentos emitidos por Formulici.",
    helper: "Formatos permitidos: PNG o SVG. Máximo 1MB.",
    accept: "image/png,image/svg+xml",
    recommended: "Resolución sugerida: 800×400 px, fondo transparente.",
  },
};

const MAX_FILE_SIZE = 1 * 1024 * 1024; // 1MB

function createInitialAssetState(existing?: SignAsset | undefined): AssetState {
  return {
    record: existing,
    file: null,
    previewUrl: existing?.archivo_url ?? null,
    ancho_mm: existing?.ancho_mm ?? DEFAULT_WIDTH,
    alto_mm: existing?.alto_mm ?? DEFAULT_HEIGHT,
    opacidad: existing?.opacidad ?? 1,
    metadataDirty: false,
  };
}

type BrandingFormProps = {
  orgId: string;
  companyName: string;
  existingAssets: SignAsset[];
  brandingCompleted: boolean;
};

export function BrandingForm({
  orgId,
  companyName,
  existingAssets,
  brandingCompleted,
}: BrandingFormProps) {
  const router = useRouter();
  const [isSaving, setIsSaving] = useState(false);

  const mappedExisting = useMemo(() => {
    return existingAssets.reduce<Record<AssetKind, SignAsset | undefined>>(
      (acc, asset) => {
        acc[asset.tipo] = asset;
        return acc;
      },
      {
        logo: undefined,
        firma: undefined,
        sello: undefined,
      }
    );
  }, [existingAssets]);

  const [assets, setAssets] = useState<Record<AssetKind, AssetState>>({
    logo: createInitialAssetState(mappedExisting.logo),
    firma: createInitialAssetState(mappedExisting.firma),
    sello: createInitialAssetState(mappedExisting.sello),
  });

  useEffect(() => {
    setAssets({
      logo: createInitialAssetState(mappedExisting.logo),
      firma: createInitialAssetState(mappedExisting.firma),
      sello: createInitialAssetState(mappedExisting.sello),
    });
  }, [mappedExisting]);

  const revokeObjectUrl = useCallback((url: string | null) => {
    if (url?.startsWith("blob:")) {
      URL.revokeObjectURL(url);
    }
  }, []);

  const handleFileChange = useCallback(
    (tipo: AssetKind, file: File | null) => {
      setAssets((prev) => {
        const next = { ...prev };
        const previousPreview = next[tipo]?.previewUrl ?? null;
        if (file) {
          if (file.size > MAX_FILE_SIZE) {
            toast.error("El archivo supera el máximo permitido (1MB).");
            return prev;
          }

          const accept = assetConfig[tipo].accept.split(",");
          if (!accept.includes(file.type)) {
            toast.error("Formato de archivo no permitido para este campo.");
            return prev;
          }

          const previewUrl = URL.createObjectURL(file);
          revokeObjectUrl(previousPreview);
          next[tipo] = {
            ...next[tipo],
            file,
            previewUrl,
            metadataDirty: true,
          };
        } else {
          revokeObjectUrl(previousPreview);
          next[tipo] = {
            ...next[tipo],
            file: null,
            previewUrl: next[tipo].record?.archivo_url ?? null,
          };
        }
        return next;
      });
    },
    [revokeObjectUrl]
  );

  const handleNumberChange = useCallback(
    (tipo: AssetKind, field: "ancho_mm" | "alto_mm", value: number) => {
      setAssets((prev) => ({
        ...prev,
        [tipo]: {
          ...prev[tipo],
          [field]: Number.isNaN(value) ? prev[tipo][field] : value,
          metadataDirty: true,
        },
      }));
    },
    []
  );

  const handleOpacityChange = useCallback((tipo: AssetKind, value: number) => {
    setAssets((prev) => ({
      ...prev,
      [tipo]: {
        ...prev[tipo],
        opacidad: value,
        metadataDirty: true,
      },
    }));
  }, []);

  const assetEntries = useMemo(() => Object.entries(assets) as [AssetKind, AssetState][], [assets]);

  const hasLocalChanges = assetEntries.some(
    ([, state]) => state.file || state.metadataDirty
  );

  const allAssetsConfigured = assetEntries.every(([, state]) => !!state.record);

  const handleSave = useCallback(async () => {
    setIsSaving(true);
    try {
      const updatedRecords: Partial<Record<AssetKind, SignAsset | undefined>> =
        {};

      for (const [tipo, state] of assetEntries) {
        if (state.file) {
          const formData = new FormData();
          formData.append("tipo", tipo);
          formData.append("orgId", orgId);
          formData.append("file", state.file);
          formData.append("ancho_mm", String(state.ancho_mm));
          formData.append("alto_mm", String(state.alto_mm));
          formData.append("opacidad", String(state.opacidad));

          const response = await fetch("/api/sign-assets/upload", {
            method: "POST",
            body: formData,
          });

          if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.error ?? "No se pudo subir el archivo.");
          }

          const { data } = await response.json();
          updatedRecords[tipo] = data;
        } else if (state.record && state.metadataDirty) {
          const response = await fetch(`/api/sign-assets/${state.record.id}`, {
            method: "PUT",
            headers: {
              "Content-Type": "application/json",
            },
            body: JSON.stringify({
              ancho_mm: state.ancho_mm,
              alto_mm: state.alto_mm,
              opacidad: state.opacidad,
            }),
          });

          if (!response.ok) {
            const error = await response.json().catch(() => ({}));
            throw new Error(error.error ?? "No se pudo actualizar el asset.");
          }

          const { data } = await response.json();
          updatedRecords[tipo] = data;
        } else {
          updatedRecords[tipo] = state.record;
        }
      }

      setAssets((prev) => {
        const next = { ...prev };
        (Object.keys(updatedRecords) as AssetKind[]).forEach((tipo) => {
          const record = updatedRecords[tipo];
          const previousPreview = next[tipo].previewUrl;
          const shouldResetPreview =
            next[tipo].file && record?.archivo_url !== previousPreview;

          if (shouldResetPreview) {
            revokeObjectUrl(previousPreview);
          }

          next[tipo] = {
            ...next[tipo],
            record: record ?? next[tipo].record,
            file: null,
            previewUrl: record?.archivo_url ?? next[tipo].previewUrl,
            metadataDirty: false,
          };
        });
        return next;
      });

      const completed = (["logo", "firma", "sello"] as AssetKind[]).every(
        (tipo) => updatedRecords[tipo]
      );

      if (completed) {
        const response = await fetch("/api/setup/branding/complete", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            orgId,
          }),
        });

        if (!response.ok) {
          const error = await response.json().catch(() => ({}));
          throw new Error(
            error.error ?? "No se pudo marcar la empresa como configurada."
          );
        }

        toast.success("¡Identidad visual guardada!");
        router.push("/dashboard");
      } else {
        toast.success(
          "Cambios guardados. Completa los tres elementos para finalizar."
        );
      }
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Ocurrió un error inesperado.";
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  }, [assetEntries, orgId, revokeObjectUrl, router]);

  const handleSkip = useCallback(() => {
    router.push("/dashboard");
  }, [router]);

  return (
    <div className="bg-background min-h-screen py-12">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8 px-4 md:px-8">
        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <h1 className="text-3xl font-bold tracking-tight">
              Identidad visual de {companyName}
            </h1>
            <p className="text-muted-foreground">
              Carga el logo, la firma del representante y el sello de tu empresa
              para que Formulici los aplique automáticamente en los documentos
              y formularios.
            </p>
            {brandingCompleted ? (
              <p className="text-sm text-primary">
                Ya tienes una identidad visual configurada. Puedes reemplazar los
                archivos en cualquier momento.
              </p>
            ) : null}
          </div>
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(320px,360px)]">
          <div className="space-y-6">
            {assetEntries.map(([tipo, state]) => {
              const config = assetConfig[tipo];

              return (
                <Card key={tipo}>
                  <CardHeader>
                    <CardTitle>{config.title}</CardTitle>
                    <CardDescription>{config.description}</CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-6">
                    <div
                      className={cn(
                        "border-dashed flex flex-col items-center justify-center rounded-lg border bg-muted/30 p-6 text-center transition-colors",
                        state.previewUrl
                          ? "border-muted"
                          : "border-muted-foreground/40 hover:border-primary"
                      )}
                    >
                      {state.previewUrl ? (
                        <div className="flex w-full flex-col items-center gap-4">
                          <div className="relative w-full max-w-sm overflow-hidden rounded-md border bg-background">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={state.previewUrl}
                              alt={`Vista previa ${tipo}`}
                              className="h-48 w-full object-contain bg-white"
                            />
                          </div>
                          <div className="flex flex-wrap items-center gap-3">
                            <label className="cursor-pointer">
                              <Input
                                type="file"
                                accept={config.accept}
                                className="hidden"
                                onChange={(event) =>
                                  handleFileChange(
                                    tipo,
                                    event.target.files?.[0] ?? null
                                  )
                                }
                              />
                              <span className="text-sm font-medium text-primary">
                                Reemplazar archivo
                              </span>
                            </label>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => handleFileChange(tipo, null)}
                            >
                              Quitar
                            </Button>
                          </div>
                        </div>
                      ) : (
                        <label className="flex w-full cursor-pointer flex-col items-center gap-2 py-10">
                          <Input
                            type="file"
                            accept={config.accept}
                            className="hidden"
                            onChange={(event) =>
                              handleFileChange(
                                tipo,
                                event.target.files?.[0] ?? null
                              )
                            }
                          />
                          <span className="text-base font-medium">
                            Arrastra tu archivo o haz clic para subir
                          </span>
                          <span className="text-sm text-muted-foreground">
                            {config.helper}
                          </span>
                        </label>
                      )}
                    </div>

                    <div className="space-y-4 rounded-lg border bg-card p-4">
                      <p className="text-sm text-muted-foreground">
                        {config.recommended}
                      </p>
                      <div className="grid gap-4 md:grid-cols-2">
                        <div className="space-y-2">
                          <Label htmlFor={`${tipo}-width`}>Ancho (mm)</Label>
                          <Input
                            id={`${tipo}-width`}
                            type="number"
                            min={10}
                            max={200}
                            value={state.ancho_mm}
                            onChange={(event) =>
                              handleNumberChange(
                                tipo,
                                "ancho_mm",
                                Number(event.target.value)
                              )
                            }
                          />
                        </div>
                        <div className="space-y-2">
                          <Label htmlFor={`${tipo}-height`}>Alto (mm)</Label>
                          <Input
                            id={`${tipo}-height`}
                            type="number"
                            min={10}
                            max={200}
                            value={state.alto_mm}
                            onChange={(event) =>
                              handleNumberChange(
                                tipo,
                                "alto_mm",
                                Number(event.target.value)
                              )
                            }
                          />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <Label>Opacidad</Label>
                        <div className="flex items-center gap-3">
                          <Slider
                            value={[state.opacidad]}
                            min={0}
                            max={1}
                            step={0.05}
                            onValueChange={(value) =>
                              handleOpacityChange(tipo, value[0] ?? 1)
                            }
                          />
                          <span className="w-12 text-sm font-medium tabular-nums">
                            {state.opacidad.toFixed(2)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          <Card className="h-fit">
            <CardHeader>
              <CardTitle>Vista previa rápida</CardTitle>
              <CardDescription>
                Visualiza cómo se combinan el logo, la firma y el sello en un
                documento de ejemplo.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="rounded-lg border bg-muted/30 p-4">
                  <div className="flex flex-col gap-4 rounded-md bg-background p-4 shadow-sm">
                    <div className="flex items-center justify-between border-b pb-3">
                      <div className="flex items-center gap-3">
                        {assets.logo.previewUrl ? (
                          <div className="relative h-12 w-36">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={assets.logo.previewUrl}
                              alt="Logo preview"
                              className="h-full w-full object-contain"
                            />
                          </div>
                        ) : (
                          <div className="text-muted-foreground text-sm">
                            Logo pendiente
                          </div>
                        )}
                      </div>
                      <span className="text-sm font-semibold">
                        Formulici • Plantilla PDF
                      </span>
                    </div>
                    <div className="space-y-3 text-sm text-muted-foreground">
                      <p>
                        Lorem ipsum dolor sit amet, consectetur adipiscing elit.
                        Phasellus ut aliquam lorem. Donec fringilla ex sed risus
                        interdum, sed fermentum nisl hendrerit.
                      </p>
                      <p>
                        Integer non libero eu lectus dignissim tristique. Mauris
                        laoreet quam id neque pellentesque, quis aliquam orci
                        lacinia.
                      </p>
                    </div>
                    <div className="flex flex-col gap-3 border-t pt-4 md:flex-row md:items-center md:justify-between">
                      <div className="flex flex-col">
                        <span className="text-sm font-semibold">
                          {companyName}
                        </span>
                        <span className="text-xs text-muted-foreground">
                          Representante autorizado
                        </span>
                      </div>
                      <div className="flex items-center gap-6">
                        {assets.firma.previewUrl ? (
                          <div className="relative h-12 w-32">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={assets.firma.previewUrl}
                              alt="Firma preview"
                              className="h-full w-full object-contain"
                            />
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            Firma pendiente
                          </span>
                        )}
                        {assets.sello.previewUrl ? (
                          <div className="relative h-12 w-12">
                            {/* eslint-disable-next-line @next/next/no-img-element */}
                            <img
                              src={assets.sello.previewUrl}
                              alt="Sello preview"
                              className="h-full w-full object-contain"
                            />
                          </div>
                        ) : (
                          <span className="text-xs text-muted-foreground">
                            Sello pendiente
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
                <p className="text-xs text-muted-foreground">
                  Esta vista previa es ilustrativa. Las posiciones finales
                  dependerán de la plantilla seleccionada y podrán ajustarse en
                  futuras configuraciones.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>

        <div className="flex flex-col-reverse gap-3 border-t pt-6 md:flex-row md:items-center md:justify-end">
          <Button
            variant="ghost"
            onClick={handleSkip}
            disabled={isSaving}
            className="md:ml-auto"
          >
            Saltar este paso
          </Button>
          <Button
            onClick={handleSave}
            disabled={isSaving || (!hasLocalChanges && !allAssetsConfigured)}
          >
            {isSaving ? "Guardando..." : "Guardar y continuar"}
          </Button>
        </div>
      </div>
    </div>
  );
}
