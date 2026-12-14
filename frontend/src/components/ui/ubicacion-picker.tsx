// Selector de ubicación
import * as React from "react"
import { Crosshair, MapPin, Loader2, X } from "lucide-react"

import { cn } from "@/lib/utils"
import { Button } from "./button"
import { Input } from "./input"

export type Coordenadas = { lat: number; lng: number }

/** Mapa pequeño de OpenStreetMap con un marcador (sin llaves ni costos) */
export function MapaPunto({ punto, className, zoom = 0.004 }: { punto: Coordenadas; className?: string; zoom?: number }) {
  const { lat, lng } = punto
  const bbox = [lng - zoom * 1.6, lat - zoom, lng + zoom * 1.6, lat + zoom].join(",")
  return (
    <iframe
      title="Mapa"
      loading="lazy"
      className={cn("h-44 w-full rounded-2xl border border-border bg-muted dark:[filter:invert(0.9)_hue-rotate(180deg)]", className)}
      src={`https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lng}`}
    />
  )
}

/** "4.6097, -74.0817" -> { lat, lng } (acepta lo que se copia de Google Maps) */
export function leerCoordenadas(texto: string): Coordenadas | null {
  const m = texto.trim().match(/^\(?\s*(-?\d+(?:\.\d+)?)\s*[,;\s]\s*(-?\d+(?:\.\d+)?)\s*\)?$/)
  if (!m) return null
  const lat = Number(m[1])
  const lng = Number(m[2])
  if (Math.abs(lat) > 90 || Math.abs(lng) > 180) return null
  return { lat, lng }
}

/** Pide la ubicación del navegador */
export function pedirUbicacion(): Promise<Coordenadas> {
  return new Promise((resolve, reject) => {
    if (!navigator.geolocation) return reject(new Error("Tu navegador no permite obtener la ubicación"))
    navigator.geolocation.getCurrentPosition(
      (p) => resolve({ lat: Math.round(p.coords.latitude * 1e6) / 1e6, lng: Math.round(p.coords.longitude * 1e6) / 1e6 }),
      (e) => reject(new Error(e.code === 1 ? "No diste permiso para usar tu ubicación" : "No se pudo obtener la ubicación")),
      { enableHighAccuracy: true, timeout: 12000 }
    )
  })
}

/** Elegir la ubicación de una tienda: "Usar mi ubicación" o pegar coordenadas, con vista previa del mapa */
export function UbicacionPicker({ value, onChange }: { value: Coordenadas | null; onChange: (v: Coordenadas | null) => void }) {
  const [texto, setTexto] = React.useState(value ? `${value.lat}, ${value.lng}` : "")
  const [buscando, setBuscando] = React.useState(false)
  const [error, setError] = React.useState("")

  React.useEffect(() => {
    if (value) setTexto(`${value.lat}, ${value.lng}`)
  }, [value?.lat, value?.lng]) // eslint-disable-line react-hooks/exhaustive-deps

  const usarMiUbicacion = async () => {
    setError("")
    setBuscando(true)
    try {
      onChange(await pedirUbicacion())
    } catch (e) {
      setError(e instanceof Error ? e.message : "No se pudo obtener la ubicación")
    } finally {
      setBuscando(false)
    }
  }

  const escribir = (t: string) => {
    setTexto(t)
    setError("")
    if (!t.trim()) return onChange(null)
    const c = leerCoordenadas(t)
    if (c) onChange(c)
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-col gap-2 sm:flex-row">
        <Button type="button" variant="outline" className="h-11 shrink-0" onClick={usarMiUbicacion} disabled={buscando}>
          {buscando ? <Loader2 className="animate-spin" /> : <Crosshair />} Usar mi ubicación
        </Button>
        <div className="relative flex-1">
          <MapPin className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={texto}
            onChange={(e) => escribir(e.target.value)}
            placeholder="o pega coordenadas: 4.6097, -74.0817"
            className={cn("h-11 pr-10 pl-10 font-mono text-[13px]", texto && !leerCoordenadas(texto) && "border-destructive")}
          />
          {texto && (
            <button type="button" onClick={() => escribir("")} className="absolute top-1/2 right-3 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted" title="Quitar ubicación">
              <X className="size-3.5" />
            </button>
          )}
        </div>
      </div>
      {error && <p className="text-sm font-medium text-destructive">{error}</p>}
      {value ? (
        <MapaPunto punto={value} />
      ) : (
        <div className="flex h-28 items-center justify-center rounded-2xl border-2 border-dashed border-border text-center text-xs text-muted-foreground">
          Sin ubicación. En Google Maps, haz clic derecho sobre la tienda y copia las coordenadas.
        </div>
      )}
    </div>
  )
}
