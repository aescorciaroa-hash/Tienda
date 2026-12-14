// Controles comunes de la tienda
/**
 * Kit visual "Jade & Lima".
 * Piezas reutilizables para que todas las pantallas se vean coherentes.
 */
import * as React from "react"
import { Search, Store } from "lucide-react"

import { cn } from "@/lib/utils"
import { Input } from "./input"
import { Label } from "./label"

export type Tone = "primary" | "lime" | "success" | "warning" | "danger" | "info" | "neutral" | "ink"

const toneSoft: Record<Tone, string> = {
  primary: "bg-primary/10 text-primary",
  lime: "bg-lime/35 text-lime-ink dark:bg-lime/15",
  success: "bg-success/10 text-success",
  warning: "bg-warning/10 text-warning",
  danger: "bg-destructive/10 text-destructive",
  info: "bg-info/10 text-info",
  neutral: "bg-muted text-muted-foreground",
  ink: "bg-ink text-lime",
}

const toneText: Record<Tone, string> = {
  primary: "text-primary",
  lime: "text-primary",
  success: "text-success",
  warning: "text-warning",
  danger: "text-destructive",
  info: "text-info",
  neutral: "text-muted-foreground",
  ink: "text-foreground",
}

/** Fecha corta para los encabezados: "lunes, 30 de noviembre" */
export function todayLabel() {
  return new Date().toLocaleDateString("es-CO", { weekday: "long", day: "numeric", month: "long" })
}

/* ---------- Marca ---------- */

export function BrandMark({
  className,
  inverted = false,
  hideText = false,
  subtitle,
}: {
  className?: string
  inverted?: boolean
  hideText?: boolean
  subtitle?: string
}) {
  return (
    <div className={cn("flex items-center gap-3", className)}>
      <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-white shadow-lg shadow-primary/25">
        <Store className="size-5" strokeWidth={2.2} />
      </div>
      {!hideText && (
        <div className="leading-none">
          <p className={cn("font-heading text-[22px] font-black tracking-tight", inverted ? "text-ink-foreground" : "text-foreground")}>
            MiTienda<span className="text-primary">PRO</span>
          </p>
          {subtitle && (
            <p className={cn("mt-1 text-xs font-medium", inverted ? "text-ink-foreground/60" : "text-muted-foreground")}>{subtitle}</p>
          )}
        </div>
      )}
    </div>
  )
}

/* ---------- Átomos ---------- */

export function IconTile({
  icon,
  tone = "primary",
  size = "md",
  className,
}: {
  icon: React.ReactNode
  tone?: Tone
  size?: "sm" | "md" | "lg"
  className?: string
}) {
  const sizes = {
    sm: "size-9 rounded-xl [&_svg]:size-[18px]",
    md: "size-10 rounded-xl [&_svg]:size-5",
    lg: "size-12 rounded-2xl [&_svg]:size-6",
  }
  return <div className={cn("flex shrink-0 items-center justify-center", sizes[size], toneSoft[tone], className)}>{icon}</div>
}

export function Pill({
  tone = "neutral",
  dot = false,
  className,
  children,
}: {
  tone?: Tone
  dot?: boolean
  className?: string
  children: React.ReactNode
}) {
  return (
    <span
      className={cn(
        "inline-flex h-6 items-center gap-1.5 rounded-full px-2.5 text-xs font-bold whitespace-nowrap [&_svg]:size-3",
        tone === "ink" ? "bg-ink text-ink-foreground" : toneSoft[tone],
        className
      )}
    >
      {dot && <span className="size-1.5 rounded-full bg-current" />}
      {children}
    </span>
  )
}

export function Eyebrow({ className, children }: { className?: string; children: React.ReactNode }) {
  return <p className={cn("text-[11px] font-bold tracking-[0.14em] text-muted-foreground/80 uppercase", className)}>{children}</p>
}

/** Encabezado numerado de secciones: ① DATOS DEL PRODUCTO */
export function StepLabel({ n, children, className }: { n: React.ReactNode; children: React.ReactNode; className?: string }) {
  return (
    <p className={cn("text-xs font-black tracking-wider text-primary uppercase", className)}>
      {n}. {children}
    </p>
  )
}

/* ---------- Bloques ---------- */

export function PageIntro({
  title,
  description,
  actions,
  className,
}: {
  title: React.ReactNode
  description?: React.ReactNode
  actions?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn("flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between", className)}>
      <div>
        <h2 className="font-heading text-[26px] leading-tight font-black tracking-tight sm:text-[32px]">{title}</h2>
        {description && <p className="mt-1.5 max-w-2xl text-[15px] text-muted-foreground">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2.5">{actions}</div>}
    </div>
  )
}

export function StatCard({
  label,
  value,
  icon,
  tone = "primary",
  hint,
  chip,
  chipTone,
  valueClassName,
  className,
  children,
}: {
  label: React.ReactNode
  value: React.ReactNode
  icon: React.ReactNode
  tone?: Tone
  hint?: React.ReactNode
  chip?: React.ReactNode
  chipTone?: Tone
  valueClassName?: string
  className?: string
  children?: React.ReactNode
}) {
  return (
    <div className={cn("relative flex min-w-0 flex-col overflow-hidden rounded-[24px] border border-border bg-card p-4 shadow-soft transition-shadow hover:shadow-md sm:p-7", className)}>
      <div className="mb-4 flex items-start justify-between gap-3">
        <div className={cn("flex size-10 shrink-0 items-center justify-center rounded-xl bg-muted [&_svg]:size-5", toneText[tone])}>{icon}</div>
        {chip && <Pill tone={chipTone ?? tone}>{chip}</Pill>}
      </div>
      <div>
        <p className="mb-1 text-sm font-bold text-muted-foreground">{label}</p>
        <p className={cn("font-heading text-[clamp(1.1rem,4.5vw,1.875rem)] leading-tight font-black tracking-tight tabular-nums sm:text-3xl break-all", valueClassName)}>
          {value}
        </p>
        {hint && <div className="mt-2.5 text-xs font-medium text-muted-foreground">{hint}</div>}
      </div>
      {children}
    </div>
  )
}

export function Panel({
  title,
  description,
  icon,
  iconTone = "primary",
  actions,
  children,
  className,
  headerClassName,
  bodyClassName,
  inlineActions = false,
}: {
  title?: React.ReactNode
  description?: React.ReactNode
  icon?: React.ReactNode
  iconTone?: Tone
  actions?: React.ReactNode
  children?: React.ReactNode
  className?: string
  headerClassName?: string
  bodyClassName?: string
  /** Mantiene las acciones a la derecha del título también en móvil (para acciones pequeñas) */
  inlineActions?: boolean
}) {
  return (
    <section className={cn("overflow-hidden rounded-[24px] border border-border bg-card text-card-foreground shadow-soft", className)}>
      {(title || actions) && (
        <header
          className={cn(
            "flex gap-4 px-5 pt-5 pb-5 sm:px-7 sm:pt-7",
            inlineActions ? "flex-row items-center justify-between" : "flex-col lg:flex-row lg:items-center lg:justify-between",
            headerClassName
          )}
        >
          <div className="flex min-w-0 items-center gap-3">
            {icon && <IconTile icon={icon} tone={iconTone} size="sm" />}
            <div className="min-w-0">
              <h3 className="font-heading text-lg leading-tight font-bold">{title}</h3>
              {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
            </div>
          </div>
          {actions && (
            <div className={cn("flex gap-2.5", inlineActions ? "shrink-0 items-center" : "w-full flex-col sm:flex-row sm:items-center lg:w-auto")}>
              {actions}
            </div>
          )}
        </header>
      )}
      <div className={cn("px-5 pb-5 sm:px-7 sm:pb-7", bodyClassName)}>{children}</div>
    </section>
  )
}

export function EmptyState({
  icon,
  title,
  children,
  className,
}: {
  icon?: React.ReactNode
  title?: React.ReactNode
  children?: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-3 px-6 py-10 text-center", className)}>
      {icon && <IconTile icon={icon} tone="neutral" size="lg" />}
      <div>
        {title && <p className="font-heading font-bold text-foreground">{title}</p>}
        {children && <p className="mx-auto mt-1 max-w-xs text-sm text-muted-foreground">{children}</p>}
      </div>
    </div>
  )
}

/* ---------- Formularios ---------- */

export function Field({
  label,
  htmlFor,
  hint,
  className,
  children,
}: {
  label: React.ReactNode
  htmlFor?: string
  hint?: React.ReactNode
  className?: string
  children: React.ReactNode
}) {
  return (
    <div className={cn("grid gap-2", className)}>
      <Label htmlFor={htmlFor} className="text-[13px] font-semibold text-foreground/85">
        {label}
      </Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}

/** Formato colombiano: 1234567.5 -> "1.234.567,5" */
export function formatoMiles(valor: string | number | undefined | null) {
  if (valor === undefined || valor === null || valor === "") return ""
  const [entero, decimal] = String(valor).split(".")
  const conPuntos = entero.replace(/\B(?=(\d{3})+(?!\d))/g, ".")
  return decimal !== undefined ? `${conPuntos},${decimal}` : conPuntos
}

/**
 * Campo de dinero: muestra los puntos de miles mientras se escribe (10.000)
 * pero entrega el número limpio ("10000") en onChange, igual que un input normal.
 * Acepta decimales con coma (1.500,50).
 */
export function MoneyInput({
  className,
  value,
  onChange,
  min,
  max,
  ...props
}: Omit<React.ComponentProps<"input">, "type">) {
  const ref = React.useRef<HTMLInputElement>(null)
  const cursor = React.useRef<number | null>(null)
  const texto = formatoMiles(value as string | number)

  // Mantiene el cursor en su sitio aunque se agreguen o quiten puntos
  React.useLayoutEffect(() => {
    const el = ref.current
    if (!el || cursor.current === null || document.activeElement !== el) return
    let pos = 0
    let digitos = 0
    while (pos < texto.length && digitos < cursor.current) {
      if (/[\d,]/.test(texto[pos])) digitos++
      pos++
    }
    el.setSelectionRange(pos, pos)
    cursor.current = null
  }, [texto])

  // Validación de mínimo/máximo (el campo es de texto, así que se hace a mano)
  React.useEffect(() => {
    const el = ref.current
    if (!el) return
    const vacio = value === "" || value === undefined || value === null
    const n = Number(value)
    let msg = ""
    if (!vacio && min !== undefined && n < Number(min)) msg = `El valor mínimo es $${formatoMiles(Number(min))}`
    else if (!vacio && max !== undefined && n > Number(max)) msg = `El valor máximo es $${formatoMiles(Number(max))}`
    el.setCustomValidity(msg)
  }, [value, min, max])

  const cambiar = (e: React.ChangeEvent<HTMLInputElement>) => {
    const escrito = e.target.value
    const antesDelCursor = escrito.slice(0, e.target.selectionStart ?? escrito.length)
    // Solo dígitos y una coma decimal (máx. 2 decimales)
    let limpio = escrito.replace(/[^\d,]/g, "")
    const coma = limpio.indexOf(",")
    if (coma !== -1) limpio = limpio.slice(0, coma + 1) + limpio.slice(coma + 1).replace(/,/g, "").slice(0, 2)
    limpio = limpio.replace(/^0+(?=\d)/, "")
    cursor.current = antesDelCursor.replace(/[^\d,]/g, "").length
    const numero = limpio.replace(",", ".")
    onChange?.({ ...e, target: { ...e.target, value: numero }, currentTarget: { ...e.currentTarget, value: numero } } as React.ChangeEvent<HTMLInputElement>)
  }

  return (
    <div className="relative">
      <span className="pointer-events-none absolute inset-y-0 left-4 flex items-center text-sm font-semibold text-muted-foreground">$</span>
      <Input
        ref={ref}
        type="text"
        inputMode="decimal"
        autoComplete="off"
        value={texto}
        onChange={cambiar}
        className={cn("pl-8 tabular-nums", className)}
        {...props}
      />
    </div>
  )
}

export function SearchInput({
  className,
  wrapperClassName,
  ...props
}: React.ComponentProps<"input"> & { wrapperClassName?: string }) {
  return (
    <div className={cn("relative", wrapperClassName)}>
      <Search className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-muted-foreground" />
      <Input className={cn("pl-10", className)} {...props} />
    </div>
  )
}

export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
}: {
  value: T
  onChange: (value: NoInfer<T>) => void
  options: { value: NoInfer<T>; label: React.ReactNode; activeClassName?: string }[]
  className?: string
}) {
  return (
    <div className={cn("inline-flex h-12 items-center gap-1 rounded-xl bg-muted p-1", className)}>
      {options.map((o) => (
        <button
          key={o.value}
          type="button"
          onClick={() => onChange(o.value)}
          className={cn(
            "h-full flex-1 rounded-lg px-4 text-[13px] font-bold whitespace-nowrap transition-all",
            value === o.value ? cn("bg-card text-foreground shadow-sm", o.activeClassName) : "text-muted-foreground hover:text-foreground"
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

/* ---------- Gráficas ---------- */

function useIsDark() {
  const [isDark, setIsDark] = React.useState(() =>
    typeof document !== "undefined" ? document.documentElement.classList.contains("dark") : false
  )
  React.useEffect(() => {
    const el = document.documentElement
    const obs = new MutationObserver(() => setIsDark(el.classList.contains("dark")))
    obs.observe(el, { attributes: true, attributeFilter: ["class"] })
    return () => obs.disconnect()
  }, [])
  return isDark
}

/** Colores de las gráficas según el modo claro/oscuro */
export function useChartTheme() {
  const dark = useIsDark()
  return dark
    ? {
        primary: "#5B8CFF",
        lime: "#8CC8FF",
        expense: "#3A3A42",
        grid: "#27272B",
        tick: "#95A1B8",
        cursor: "rgba(255,255,255,0.05)",
        tooltip: { backgroundColor: "#17171A", borderColor: "#27272B", borderRadius: "14px", color: "#EDEDEF", boxShadow: "0 12px 32px -12px rgba(0,0,0,.6)" },
        series: ["#5B8CFF", "#8CC8FF", "#5CC3F2", "#C7DBFF"],
      }
    : {
        primary: "#1F5BD6",
        lime: "#4FA3E8",
        expense: "#D5DCE8",
        grid: "#E6EAF2",
        tick: "#7A869C",
        cursor: "rgba(13,20,36,0.04)",
        tooltip: { backgroundColor: "#FFFFFF", borderColor: "#E0E5EE", borderRadius: "14px", color: "#121A2B", boxShadow: "0 12px 32px -16px rgba(13,20,36,.35)" },
        series: ["#1F5BD6", "#4FA3E8", "#0A7CC2", "#0F3A8C"],
      }
}
