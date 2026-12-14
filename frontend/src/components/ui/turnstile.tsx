// Verificación contra robots
import * as React from "react"

declare global {
  interface Window {
    turnstile?: {
      render: (el: HTMLElement, opciones: Record<string, unknown>) => string
      reset: (id?: string) => void
      remove: (id: string) => void
    }
  }
}

const SCRIPT = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
let cargando: Promise<void> | null = null

function cargarScript(): Promise<void> {
  if (window.turnstile) return Promise.resolve()
  if (!cargando) {
    cargando = new Promise((resolve, reject) => {
      const s = document.createElement("script")
      s.src = SCRIPT
      s.async = true
      s.onload = () => resolve()
      s.onerror = () => { cargando = null; reject(new Error("No se pudo cargar la verificación")) }
      document.head.appendChild(s)
    })
  }
  return cargando
}

/**
 * Verificación "no soy un robot" de Cloudflare Turnstile.
 * Llama onToken(token) cuando la persona queda verificada y onToken(null) si expira o falla.
 * Para reiniciarla (ej. después de un error del servidor) cambia la prop `key`.
 */
export function Turnstile({ siteKey, onToken, className }: { siteKey: string; onToken: (token: string | null) => void; className?: string }) {
  const caja = React.useRef<HTMLDivElement>(null)
  const avisar = React.useRef(onToken)
  avisar.current = onToken
  const [error, setError] = React.useState("")

  React.useEffect(() => {
    let id: string | null = null
    let vivo = true
    cargarScript()
      .then(() => {
        if (!vivo || !caja.current || !window.turnstile) return
        id = window.turnstile.render(caja.current, {
          sitekey: siteKey,
          theme: document.documentElement.classList.contains("dark") ? "dark" : "light",
          language: "es",
          callback: (t: string) => avisar.current(t),
          "expired-callback": () => avisar.current(null),
          "error-callback": () => { avisar.current(null); setError("La verificación falló. Recarga la página e inténtalo de nuevo.") },
        })
      })
      .catch((e) => setError(e instanceof Error ? e.message : "No se pudo cargar la verificación"))
    return () => {
      vivo = false
      if (id && window.turnstile) window.turnstile.remove(id)
    }
  }, [siteKey])

  return (
    <div className={className}>
      <div ref={caja} className="min-h-[65px]" />
      {error && <p className="mt-1 text-xs font-medium text-destructive">{error}</p>}
    </div>
  )
}
