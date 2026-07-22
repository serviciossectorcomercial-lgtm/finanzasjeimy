'use client'
import { useMemo, useState } from 'react'
import { useStore } from '@/lib/store'
import { fmtCOP, fmtCorto, fmtFechaLarga } from '@/lib/format'
import FormTransaccion from '@/components/FormTransaccion'
import type { Transaccion } from '@/lib/types'
import {
  Plus, ArrowDownLeft, ArrowUpRight, ArrowLeftRight, Search, Loader2, Pencil,
} from 'lucide-react'

type Filtro = 'todos' | 'ingreso' | 'gasto' | 'transferencia'

export default function Movimientos() {
  const { transacciones, categorias, cuentas, cargando } = useStore()
  const [filtro, setFiltro] = useState<Filtro>('todos')
  const [q, setQ] = useState('')
  const [form, setForm] = useState(false)
  const [editar, setEditar] = useState<Transaccion | null>(null)

  const catNombre = (id: string | null) =>
    categorias.find((c) => c.id === id)?.nombre || 'Sin categoría'
  const cuentaNombre = (id: string) =>
    cuentas.find((c) => c.id === id)?.nombre || ''

  const lista = useMemo(() => {
    let l = transacciones
    if (filtro !== 'todos') l = l.filter((t) => t.tipo === filtro)
    if (q.trim()) {
      const s = q.toLowerCase()
      l = l.filter(
        (t) =>
          (t.descripcion || '').toLowerCase().includes(s) ||
          catNombre(t.categoria_id).toLowerCase().includes(s) ||
          cuentaNombre(t.cuenta_id).toLowerCase().includes(s)
      )
    }
    return l
  }, [transacciones, filtro, q, categorias, cuentas])

  const grupos = useMemo(() => {
    const m = new Map<string, Transaccion[]>()
    lista.forEach((t) => {
      const arr = m.get(t.fecha) || []
      arr.push(t)
      m.set(t.fecha, arr)
    })
    return Array.from(m.entries())
  }, [lista])

  const abrirEdicion = (t: Transaccion) => {
    setEditar(t)
    setForm(true)
  }

  const cerrarForm = () => {
    setForm(false)
    setTimeout(() => setEditar(null), 300)
  }

  const filtros: { k: Filtro; label: string }[] = [
    { k: 'todos', label: 'Todos' },
    { k: 'ingreso', label: 'Ingresos' },
    { k: 'gasto', label: 'Gastos' },
    { k: 'transferencia', label: 'Traslados' },
  ]

  if (cargando) {
    return (
      <div className="min-h-dvh grid place-items-center">
        <Loader2 className="animate-spin text-accent" />
      </div>
    )
  }

  return (
    <main className="px-5 pt-6">
      <h1 className="text-2xl font-semibold tracking-tight mb-5 anim-up">Movimientos</h1>

      {/* Buscador */}
      <div className="relative mb-4 anim-up" style={{ animationDelay: '.04s' }}>
        <Search size={17} className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" />
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Buscar…"
          className="field pl-11"
        />
      </div>

      {/* Filtros */}
      <div className="flex gap-2 overflow-x-auto no-scrollbar mb-5 anim-up"
           style={{ animationDelay: '.08s' }}>
        {filtros.map((f) => (
          <button
            key={f.k}
            onClick={() => setFiltro(f.k)}
            className="shrink-0 px-4 h-10 rounded-xl text-sm border transition"
            style={
              filtro === f.k
                ? { borderColor: '#A78BFA', background: 'rgba(167,139,250,.16)', color: '#F1F5F9' }
                : { borderColor: 'var(--border)', color: 'var(--muted)' }
            }
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Lista agrupada */}
      {grupos.length === 0 ? (
        <div className="card p-10 text-center anim-up">
          <p className="text-muted text-sm">Sin resultados.</p>
        </div>
      ) : (
        <div className="space-y-6">
          {grupos.map(([fecha, items], gi) => {
            const totalDia = items.reduce(
              (a, t) =>
                a + (t.tipo === 'ingreso' ? Number(t.monto) : t.tipo === 'gasto' ? -Number(t.monto) : 0),
              0
            )
            return (
              <section key={fecha} className="anim-up" style={{ animationDelay: `${0.1 + gi * 0.03}s` }}>
                <div className="flex items-center justify-between mb-2.5 px-1">
                  <p className="text-xs text-muted capitalize">{fmtFechaLarga(fecha)}</p>
                  <p className={`text-xs font-medium ${totalDia >= 0 ? 'text-pos' : 'text-neg'}`}>
                    {totalDia >= 0 ? '+' : '−'}{fmtCorto(Math.abs(totalDia))}
                  </p>
                </div>
                <div className="space-y-2">
                  {items.map((t) => {
                    const ing = t.tipo === 'ingreso'
                    const tr = t.tipo === 'transferencia'
                    const Icon = tr ? ArrowLeftRight : ing ? ArrowDownLeft : ArrowUpRight
                    const color = tr ? '#A78BFA' : ing ? '#34D399' : '#FB7185'
                    return (
                      <button
                        key={t.id}
                        onClick={() => abrirEdicion(t)}
                        className="w-full card p-4 flex items-center gap-3 text-left
                                   transition active:scale-[0.99]"
                      >
                        <div className="w-10 h-10 rounded-xl grid place-items-center shrink-0"
                             style={{ background: color + '22' }}>
                          <Icon size={17} style={{ color }} />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-medium truncate">
                            {t.descripcion || (tr ? 'Traslado' : catNombre(t.categoria_id))}
                          </p>
                          <p className="text-xs text-muted truncate">
                            {tr
                              ? `${cuentaNombre(t.cuenta_id)} → ${cuentaNombre(t.cuenta_destino_id || '')}`
                              : `${catNombre(t.categoria_id)} · ${cuentaNombre(t.cuenta_id)}`}
                          </p>
                        </div>
                        <div className="shrink-0 flex items-center gap-2">
                          <p className="text-sm font-semibold" style={{ color: tr ? undefined : color }}>
                            {tr ? '' : ing ? '+' : '−'}{fmtCorto(Number(t.monto))}
                          </p>
                          <Pencil size={13} className="text-muted/60" />
                        </div>
                      </button>
                    )
                  })}
                </div>
              </section>
            )
          })}
        </div>
      )}

      <button
        onClick={() => { setEditar(null); setForm(true) }}
        className="fixed bottom-28 right-5 z-50 w-[60px] h-[60px] rounded-full grid place-items-center
                   shadow-2xl transition active:scale-90"
        style={{ background: 'linear-gradient(135deg,#A78BFA,#818CF8)' }}
      >
        <Plus size={26} className="text-bg" strokeWidth={2.6} />
      </button>

      <FormTransaccion abierto={form} cerrar={cerrarForm} editar={editar} />
    </main>
  )
}
