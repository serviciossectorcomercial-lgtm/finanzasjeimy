'use client'
import { useStore } from '@/lib/store'
import { ArrowDownLeft, ArrowUpRight, Bell, CalendarClock, X } from 'lucide-react'

const iconos: Record<string, any> = {
  ingreso: ArrowDownLeft,
  gasto: ArrowUpRight,
  vencimiento: CalendarClock,
  deuda: CalendarClock,
  presupuesto: Bell,
  sistema: Bell,
}

export default function Toasts() {
  const { toasts, quitarToast } = useStore()
  if (!toasts.length) return null

  return (
    <div className="fixed top-0 inset-x-0 z-[70] max-w-md mx-auto px-4 pt-3 space-y-2 pointer-events-none">
      {toasts.map((t) => {
        const Icon = iconos[t.tipo] || Bell
        const pos = t.tipo === 'ingreso'
        return (
          <div
            key={t.id}
            className="anim-toast pointer-events-auto flex items-center gap-3 p-3.5 rounded-2xl
                       border border-line bg-surface2/95 backdrop-blur-xl shadow-2xl"
          >
            <div
              className="w-10 h-10 rounded-xl grid place-items-center shrink-0"
              style={{
                background: pos ? 'rgba(52,211,153,.14)' : 'rgba(251,113,133,.14)',
              }}
            >
              <Icon size={18} className={pos ? 'text-pos' : 'text-neg'} />
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium leading-tight">{t.titulo}</p>
              {t.mensaje && (
                <p className="text-xs text-muted truncate mt-0.5">{t.mensaje}</p>
              )}
            </div>
            <button onClick={() => quitarToast(t.id)} className="text-muted p-1">
              <X size={16} />
            </button>
          </div>
        )
      })}
    </div>
  )
}
