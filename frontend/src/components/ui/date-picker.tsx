// Selector de fecha
/**
 * Selector de fecha propio (reemplaza el calendario nativo del navegador).
 * Valor en formato "AAAA-MM-DD" (igual que <input type="date">), o "" si está vacío.
 */
import * as React from "react"
import { Popover } from "@base-ui/react/popover"
import { CalendarDays, ChevronLeft, ChevronRight, X } from "lucide-react"

import { cn } from "@/lib/utils"

const MESES = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"]
const DIAS = ["Lu", "Ma", "Mi", "Ju", "Vi", "Sá", "Do"]

const aTexto = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`

function desdeTexto(v?: string) {
  if (!v) return null
  const [a, m, d] = v.split("-").map(Number)
  if (!a || !m || !d) return null
  return new Date(a, m - 1, d)
}

const mismaFecha = (a: Date | null, b: Date | null) =>
  !!a && !!b && a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate()

export function DatePicker({
  value,
  onChange,
  placeholder = "Seleccionar fecha",
  className,
  disabled,
}: {
  value: string
  onChange: (value: string) => void
  placeholder?: string
  className?: string
  disabled?: boolean
}) {
  const seleccion = desdeTexto(value)
  const hoy = new Date()
  const [abierto, setAbierto] = React.useState(false)
  const [vista, setVista] = React.useState<"dias" | "meses">("dias")
  const [mes, setMes] = React.useState(() => {
    const base = seleccion ?? hoy
    return new Date(base.getFullYear(), base.getMonth(), 1)
  })

  const abrir = (o: boolean) => {
    setAbierto(o)
    if (o) {
      const base = desdeTexto(value) ?? new Date()
      setMes(new Date(base.getFullYear(), base.getMonth(), 1))
      setVista("dias")
    }
  }

  const elegir = (d: Date) => {
    onChange(aTexto(d))
    setAbierto(false)
  }

  // 6 semanas, empezando en lunes
  const inicio = new Date(mes)
  inicio.setDate(1 - ((mes.getDay() + 6) % 7))
  const dias = Array.from({ length: 42 }, (_, i) => new Date(inicio.getFullYear(), inicio.getMonth(), inicio.getDate() + i))

  const mover = (n: number) =>
    setMes((m) => (vista === "dias" ? new Date(m.getFullYear(), m.getMonth() + n, 1) : new Date(m.getFullYear() + n, m.getMonth(), 1)))

  const etiqueta = seleccion
    ? seleccion.toLocaleDateString("es-CO", { day: "numeric", month: "short", year: "numeric" })
    : null

  return (
    <Popover.Root open={abierto} onOpenChange={abrir}>
      <div className={cn("relative", className)}>
        <Popover.Trigger
          disabled={disabled}
          className={cn(
            "flex h-12 w-full items-center gap-3 rounded-xl border border-input bg-card pr-10 pl-4 text-left text-sm transition-[border-color,box-shadow] outline-none hover:border-[color-mix(in_oklab,var(--input),var(--foreground)_12%)] focus-visible:border-primary focus-visible:ring-4 focus-visible:ring-primary/15 disabled:cursor-not-allowed disabled:opacity-50 data-popup-open:border-primary data-popup-open:ring-4 data-popup-open:ring-primary/15"
          )}
        >
          <CalendarDays className="size-4 shrink-0 text-muted-foreground" />
          <span className={cn("flex-1 truncate", !etiqueta && "text-muted-foreground/80")}>{etiqueta ?? placeholder}</span>
        </Popover.Trigger>
        {value && !disabled && (
          <button
            type="button"
            onClick={() => onChange("")}
            title="Quitar fecha"
            className="absolute top-1/2 right-3 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
          >
            <X className="size-3.5" />
          </button>
        )}
      </div>

      <Popover.Portal>
        <Popover.Positioner side="bottom" align="start" sideOffset={8} className="isolate z-50">
          <Popover.Popup className="w-[300px] origin-(--transform-origin) rounded-3xl border border-border bg-popover p-4 text-popover-foreground shadow-lift outline-none data-open:animate-in data-open:fade-in-0 data-open:zoom-in-95 data-closed:animate-out data-closed:fade-out-0 data-closed:zoom-out-95">
            {/* Encabezado */}
            <div className="mb-3 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setVista((v) => (v === "dias" ? "meses" : "dias"))}
                className="rounded-xl px-2.5 py-1.5 font-heading text-[15px] font-black tracking-tight transition-colors hover:bg-muted"
                title="Cambiar mes y año"
              >
                {vista === "dias" ? `${MESES[mes.getMonth()]} ${mes.getFullYear()}` : mes.getFullYear()}
              </button>
              <div className="flex gap-1">
                <button type="button" onClick={() => mover(-1)} className="flex size-8 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground" title="Anterior">
                  <ChevronLeft className="size-4" />
                </button>
                <button type="button" onClick={() => mover(1)} className="flex size-8 items-center justify-center rounded-xl text-muted-foreground transition-colors hover:bg-muted hover:text-foreground" title="Siguiente">
                  <ChevronRight className="size-4" />
                </button>
              </div>
            </div>

            {vista === "dias" ? (
              <>
                <div className="mb-1 grid grid-cols-7">
                  {DIAS.map((d) => (
                    <span key={d} className="py-1 text-center text-[11px] font-bold tracking-wide text-muted-foreground/70 uppercase">{d}</span>
                  ))}
                </div>
                <div className="grid grid-cols-7 gap-0.5">
                  {dias.map((d) => {
                    const fuera = d.getMonth() !== mes.getMonth()
                    const sel = mismaFecha(d, seleccion)
                    const esHoy = mismaFecha(d, hoy)
                    return (
                      <button
                        key={d.toISOString()}
                        type="button"
                        onClick={() => elegir(d)}
                        className={cn(
                          "relative flex aspect-square items-center justify-center rounded-xl text-[13px] font-semibold tabular-nums transition-all",
                          sel
                            ? "bg-primary text-white shadow-md shadow-primary/30"
                            : fuera
                              ? "text-muted-foreground/35 hover:bg-muted"
                              : "text-foreground/85 hover:bg-muted",
                          esHoy && !sel && "text-primary ring-1 ring-primary/40 ring-inset"
                        )}
                      >
                        {d.getDate()}
                      </button>
                    )
                  })}
                </div>
              </>
            ) : (
              <div className="grid grid-cols-3 gap-1.5">
                {MESES.map((m, i) => {
                  const activo = seleccion && seleccion.getFullYear() === mes.getFullYear() && seleccion.getMonth() === i
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => { setMes(new Date(mes.getFullYear(), i, 1)); setVista("dias") }}
                      className={cn(
                        "rounded-xl py-3 text-[13px] font-semibold transition-colors",
                        activo ? "bg-primary text-white" : "text-foreground/85 hover:bg-muted"
                      )}
                    >
                      {m.slice(0, 3)}
                    </button>
                  )
                })}
              </div>
            )}

            {/* Pie */}
            <div className="mt-3 flex items-center justify-between border-t border-border pt-3">
              <button
                type="button"
                onClick={() => { onChange(""); setAbierto(false) }}
                className="rounded-lg px-2.5 py-1.5 text-xs font-bold text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
              >
                Borrar
              </button>
              <button
                type="button"
                onClick={() => elegir(new Date())}
                className="rounded-lg bg-primary/10 px-3 py-1.5 text-xs font-bold text-primary transition-colors hover:bg-primary/15"
              >
                Hoy
              </button>
            </div>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  )
}
