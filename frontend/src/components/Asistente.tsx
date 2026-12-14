// Chat e informes descargables
import { useEffect, useRef, useState } from 'react'
import { Bot, Download, FileText, MessageCircle, RotateCcw, Send } from 'lucide-react'
import { api } from '../api'
import { Dialog, DialogContent, DialogTitle, DialogTrigger } from './ui/dialog'
import { Button } from './ui/button'
import { Input } from './ui/input'

type Perfil = 'inicio' | 'cliente' | 'admin' | 'employee' | 'superadmin'
type Resultado = { respuesta: string; entrada?: number; salida?: number; incompleta?: boolean }

function descargar(respuesta: string) {
  const url = URL.createObjectURL(new Blob(['\uFEFF', respuesta], { type: 'text/plain;charset=utf-8' }))
  const enlace = document.createElement('a')
  enlace.href = url
  enlace.download = 'Informe-TiendaPlus.txt'
  enlace.click()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function sugerencias(perfil: Perfil, fiados: boolean) {
  if (perfil === 'superadmin') return ['Analiza los cobros del mes', '¿Qué tiendas están por vencer?', 'Compara los ingresos por plan']
  if (perfil === 'admin') return ['Dame un informe de ventas de los últimos 7 días', 'Analiza los gastos del mes', '¿Qué debo reponer?', ...(fiados ? ['¿Cuánto me deben?'] : [])]
  if (perfil === 'inicio') return ['¿Cómo registro mi tienda?', '¿Cuánto cuestan los planes?', 'Buscar productos cerca', '¿Cómo ingreso?']
  if (perfil === 'cliente') return ['Ver catálogo', 'Contacto de la tienda', ...(fiados ? ['¿Cuánto debo?', '¿Cómo abono?'] : [])]
  const preguntas = ['¿Cómo cobro una venta?', '¿Qué debo reponer?']
  if (fiados) preguntas.push('¿Cómo fío?')
  return preguntas
}

export default function Asistente({ perfil, fiados = false }: { perfil: Perfil; fiados?: boolean }) {
  const [abierto, abrir] = useState(false)
  const [texto, escribir] = useState('')
  const [historial, guardar] = useState<(Resultado & { pregunta: string })[]>([])
  const [pendiente, esperar] = useState('')
  const [error, mostrarError] = useState('')
  const panel = useRef<HTMLDivElement>(null)
  const campo = useRef<HTMLInputElement>(null)
  const inicio = perfil === 'inicio'
  const informes = perfil === 'admin' || perfil === 'superadmin'
  const plataforma = perfil === 'superadmin'
  const titulo = plataforma ? 'Informe de la plataforma' : 'Informe de la tienda'
  const [generando, generar] = useState(false)

  useEffect(() => {
    if (abierto && panel.current) panel.current.scrollTop = panel.current.scrollHeight
  }, [historial, abierto, pendiente, error])

  async function enviar(valor: string, informe = false) {
    const pregunta = valor.trim()
    if (!pregunta || pendiente) return
    esperar(pregunta)
    generar(informe)
    mostrarError('')
    if (!informe) escribir('')
    try {
      const resultado = informe ? await api.post<Resultado>('/asistente/informe') : await api.post<Resultado>(inicio ? '/asistente/publico' : '/asistente', {
        pregunta, historial: historial.slice(-3).map(h => ({ pregunta: h.pregunta, respuesta: h.respuesta.slice(0, 1800) })),
      })
      guardar(prev => [...prev.slice(-49), { pregunta, ...resultado }])
    } catch (e) {
      mostrarError(e instanceof Error ? e.message : 'No se pudo consultar a Claude.')
      if (!informe) escribir(pregunta)
    } finally {
      esperar('')
      generar(false)
      requestAnimationFrame(() => campo.current?.focus())
    }
  }

  return (
    <Dialog open={abierto} onOpenChange={abrir}>
      <DialogTrigger render={<Button aria-label="Abrir asistente de Tienda+" title="Asistente de Tienda+"
        className={inicio ? 'fixed bottom-5 right-5 z-40 h-12 rounded-full px-5 shadow-lg' : 'size-9 shrink-0 rounded-full p-0'} />}>
        <MessageCircle className="size-5" />{inicio && 'Ayuda'}
      </DialogTrigger>
      <DialogContent className="flex h-[min(620px,90dvh)] flex-col gap-0 overflow-hidden p-0 sm:max-w-md sm:p-0" initialFocus={campo}>
        <div className="flex items-center gap-3 border-b p-4 pr-16">
          <span className="grid size-10 place-items-center rounded-2xl bg-primary/10 text-primary"><Bot /></span>
          <div className="flex-1">
            <DialogTitle>Asistente de Tienda+</DialogTitle>
            <p className="text-xs text-muted-foreground">Claude IA · Solo consulta</p>
          </div>
          <Button size="icon-sm" variant="ghost" title="Limpiar chat" aria-label="Limpiar chat"
            disabled={!!pendiente} onClick={() => { guardar([]); escribir(''); mostrarError(''); campo.current?.focus() }}><RotateCcw /></Button>
        </div>
        <div ref={panel} className="thin-scrollbar flex-1 space-y-4 overflow-y-auto bg-muted/30 p-4">
          <p className="rounded-2xl rounded-bl-sm border bg-card p-3 leading-relaxed">
            ¡Hola! {plataforma ? 'Puedo analizar suscripciones, cobros y actividad de las tiendas.' : informes ? 'Puedo preparar informes de ventas, gastos e inventario de tu tienda.' : inicio ? 'Puedo orientarte para empezar con Tienda+.' : 'Puedes escribirme el nombre de un producto para consultar su precio y disponibilidad.'} ¿En qué te ayudo?
          </p>
          <div role="log" aria-label="Conversación" className="space-y-4 [overflow-wrap:anywhere]">
            {historial.map(({ pregunta, respuesta, entrada, salida, incompleta }, i) => (
              <div key={i} className="space-y-3">
                <p className="ml-auto w-fit max-w-[90%] rounded-2xl rounded-br-sm bg-primary px-4 py-3 text-primary-foreground">{pregunta}</p>
                <p className="w-fit max-w-[95%] whitespace-pre-line rounded-2xl rounded-bl-sm border bg-card p-3 leading-relaxed">{respuesta}</p>
                <p className="text-xs text-muted-foreground">{entrada == null ? 'Datos del sistema · Sin consumo de tokens' : <>{incompleta && 'Respuesta parcial. Pide que continúe. '}Tokens · {entrada} de entrada · {salida} de salida</>}</p>
                {informes && <Button size="sm" variant="outline" onClick={() => descargar(respuesta)}><Download /> Descargar TXT</Button>}
              </div>
            ))}
            {pendiente && <div><p className="break-words text-right">{pendiente}</p><p className="animate-pulse py-3">{generando ? 'Preparando informe…' : 'Claude está respondiendo…'}</p></div>}
            {error && <p role="alert" className="text-destructive">{error}</p>}
          </div>
          <div className="flex flex-wrap gap-2">
            {informes && <Button size="sm" disabled={!!pendiente} onClick={() => enviar(titulo, true)}><FileText />{titulo}</Button>}
            {sugerencias(perfil, fiados).map(s => <button key={s} disabled={!!pendiente} onClick={() => enviar(s)}
              className="cursor-pointer rounded-full border border-primary/30 bg-card px-3 py-2 text-xs font-semibold text-primary hover:bg-primary/10">{s}</button>)}
          </div>
        </div>
        <p className="px-4 pt-2 text-xs text-muted-foreground">Al consultar a Claude, Anthropic recibe mensajes recientes y {inicio ? 'los planes públicos' : plataforma ? 'datos de la plataforma' : 'datos de la tienda según tu perfil'}. Evita compartir claves. Verifica las respuestas.</p>
        <form className="flex items-center gap-2 p-4" onSubmit={e => { e.preventDefault(); enviar(texto) }}>
          <Input ref={campo} value={texto} disabled={!!pendiente} onChange={e => escribir(e.target.value)} maxLength={500}
            aria-label="Pregunta" placeholder="Escribe tu pregunta…" className="min-w-0 flex-1" />
          <Button size="icon" type="submit" disabled={!texto.trim()} aria-label="Enviar pregunta"><Send /></Button>
        </form>
      </DialogContent>
    </Dialog>
  )
}
