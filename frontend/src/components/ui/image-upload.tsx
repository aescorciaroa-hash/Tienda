// Subida de imágenes
import * as React from "react"
import { ImagePlus, RefreshCw, Trash2 } from "lucide-react"

import { cn } from "@/lib/utils"
import { prepararImagen, TIPOS_IMAGEN } from "@/lib/imagen"
import { Button } from "./button"

/** Zona para subir una imagen: arrastrar y soltar o clic, con vista previa, Cambiar y Quitar. */
export function ImageUpload({
  value,
  onChange,
  titulo = "Sube una imagen",
  max = 320,
  transparente = true,
  className,
}: {
  value: string
  onChange: (v: string) => void
  titulo?: string
  max?: number
  transparente?: boolean
  className?: string
}) {
  const input = React.useRef<HTMLInputElement>(null)
  const [arrastrando, setArrastrando] = React.useState(false)
  const [error, setError] = React.useState("")
  const [cargando, setCargando] = React.useState(false)

  const procesar = async (archivo?: File) => {
    if (!archivo) return
    setError("")
    setCargando(true)
    try {
      onChange(await prepararImagen(archivo, { max, transparente }))
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo cargar la imagen")
    } finally {
      setCargando(false)
    }
  }

  const soltar = {
    onDragOver: (e: React.DragEvent) => { e.preventDefault(); setArrastrando(true) },
    onDragLeave: () => setArrastrando(false),
    onDrop: (e: React.DragEvent) => { e.preventDefault(); setArrastrando(false); procesar(e.dataTransfer.files?.[0]) },
  }

  return (
    <div className={className}>
      <input
        ref={input} type="file" accept={TIPOS_IMAGEN.join(",")} className="hidden"
        onChange={(e) => { procesar(e.target.files?.[0]); e.target.value = "" }}
      />
      {value ? (
        <div {...soltar} className={cn("flex items-center gap-4 rounded-2xl border bg-muted/40 p-3 transition-colors", arrastrando ? "border-primary bg-primary/5" : "border-border")}>
          <div className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-border bg-[conic-gradient(#f1f4f9_25%,white_0_50%,#f1f4f9_0_75%,white_0)] bg-[length:12px_12px] p-1.5">
            <img src={value} alt="" className="max-h-full max-w-full rounded-md object-contain" />
          </div>
          <div className="flex min-w-0 flex-1 flex-col gap-2 sm:flex-row">
            <Button type="button" variant="outline" className="h-10" onClick={() => input.current?.click()} disabled={cargando}>
              <RefreshCw /> {cargando ? "Procesando…" : "Cambiar"}
            </Button>
            <Button type="button" variant="ghost" className="h-10 text-destructive hover:bg-destructive/10 hover:text-destructive" onClick={() => onChange("")}>
              <Trash2 /> Quitar
            </Button>
          </div>
        </div>
      ) : (
        <button
          type="button"
          onClick={() => input.current?.click()}
          {...soltar}
          className={cn(
            "flex w-full items-center gap-4 rounded-2xl border-2 border-dashed px-4 py-4 text-left transition-colors",
            arrastrando ? "border-primary bg-primary/5" : "border-border hover:border-primary/50 hover:bg-muted/40"
          )}
        >
          <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><ImagePlus className="size-5" /></span>
          <span className="min-w-0">
            <span className="block text-sm font-bold">{cargando ? "Procesando…" : titulo}</span>
            <span className="block text-xs text-muted-foreground">Arrastra la imagen aquí o haz clic para buscarla</span>
          </span>
        </button>
      )}
      {error && <p className="mt-2 text-sm font-medium text-destructive">{error}</p>}
    </div>
  )
}
