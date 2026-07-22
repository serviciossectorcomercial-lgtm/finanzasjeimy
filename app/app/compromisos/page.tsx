'use client'
import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { useStore } from '@/lib/store'
import { fmtCOP, fmtCorto, fmtFecha, diasHasta, hoyISO, miles, parseMonto, PERIODOS } from '@/lib/format'
import Sheet from '@/components/Sheet'
import type { Compromiso } from '@/lib/types'
import {
  Plus, Check, Loader2, CalendarClock, Trash2, Pencil,
} from 'lucide-react'

export default function Compromisos() {
  const {
    compromisos, categorias, cuentas, userId, cargando, pushToast, refrescar,
  } = useStore()
  const [form, setForm] = useState(false)
  const [editar, setEditar] = useState<Compromiso | null>(null)
  const [pagando, setPagando] = useState<string | null>(null)

  const [nombre, setNombre] = useState('')
  const [monto, setMonto] = useState('')
  const [periodicidad, setPeriodicidad] = useState('mensual')
  const [proxima, setProxima] = useState(hoyISO())
  const [categoria, setCategoria] = useState('')
  const [cuenta, setCuenta] = useState('')
  const [aviso, setAviso] = useState(3)
  const [guardando, setGuardando] = useState(false)

  useEffect(() => {
    if (!form) return
    if (editar) {
      setNombre(editar.nombre)
      setMonto(Number(editar.monto).toLocaleString('es-CO'))
      setPeriodicidad(editar.periodicidad)
      setProxima(editar.proxima_fecha)
      setCategoria(editar.categoria_id || '')
      setCuenta(editar.cuenta_id || '')
      setAviso(editar.aviso_dias_antes)
    } else {
      setNombre(''); setMonto(''); setPeriodicidad('mensual')
      setProxima(hoyISO()); setCategoria(''); setAviso(3)
      setCuenta(cuentas[0]?.id || '')
    }
  }, [form, editar, cuentas])

  const guardar = async () => {
    const n = parseMonto(monto)
    if (!nombre.trim() || !n || !userId) return
    setGuardando(true)

    const payload = {
      user_id: userId,
      nombre: nombre.trim(),
      monto: n,
      categoria_id: categoria || null,
      cuenta_id: cuenta || null,
      periodicidad,
      proxima_fecha: proxima,
      aviso_dias_antes: aviso,
      activo: true,
    }

    const { error } = editar
      ? await supabase.from('compromisos').update(payload).eq('id', editar.id)
      : await supabase.from('compromisos').insert(payload)

    if (error) {
      pushToast({ titulo: 'No se pudo guardar', mensaje: error.message, tipo: 'sistema' })
      setGuardando(false); return
    }

    await refrescar()
    setGuardando(false)
    setForm(false)
    setTimeout(() => setEditar(null), 300)
  }

  const eliminar = async () => {
    if (!editar) return
    setGuardando(true)
    await supabase.from('compromisos').update({ activo: false }).eq('id', editar.id)
    await refrescar()
    setGuardando(false)
    setForm(false)
    setTimeout(() => setEditar(null), 300)
    pushToast({ titulo: 'Compromiso eliminado', mensaje: '', tipo: 'sistema' })
  }

  const marcarPagado = async (c: Compromiso) => {
    setPagando(c.id)
    const { error } = await supabase.rpc('marcar_compromiso_pagado', {
      p_compromiso_id: c.id,
      p_cuenta_id: c.cuenta_id || cuentas[0]?.id || null,
    })
    if (error) {
      pushToast({ titulo: 'No se pudo registrar', mensaje: error.message, tipo: 'sistema' })
    } else {
      pushToast({ titulo: 'Pago registrado', mensaje: `${c.nombre} · ${fmtCOP(Number(c.monto))}`, tipo: 'gasto' })
      await refrescar()
    }
    setPagando(null)
  }

  const catNombre = (id: string | null) =>
    categorias.find((x) => x.id === id)?.nombre || ''

  if (cargando) {
    return (
      <div className="min-h-dvh grid place-items-center">
        <Loader2 className="animate-spin text-accent" />
      </div>
    )
  }

  const totalMes = compromisos
    .filter((c) => c.periodicidad === 'mensual')
    .reduce((a, c) => a + Number(c.monto), 0)

  return (
    <main className="px-5 pt-6">
      <h1 className="text-2xl font-semibold tracking-tight mb-1 anim-up">Compromisos</h1>
      <p className="text-muted text-sm mb-5 anim-up">
        {fmtCOP(totalMes)} al mes en pagos fijos
      </p>

      {compromisos.length === 0 ? (
        <div className="card p-10 text-center anim-up">
          <CalendarClock size={30} className="text-muted mx-auto mb-3" />
          <p className="text-muted text-sm">Sin compromisos registrados.</p>
          <p className="text-muted text-xs mt-1">
            Agrega arriendo, servicios, cuotas o suscripciones.
          </p>
        </div>
      ) : (
        <div className="space-y-2.5">
          {compromisos.map((c, i) => {
            const d = diasHasta(c.proxima_fecha)
            const vencido = d < 0
            const hoy = d === 0
            const cerca = d > 0 && d <= c.aviso_dias_antes
            const color = vencido ? '#FB7185' : hoy ? '#FBBF24' : cerca ? '#A78BFA' : '#243049'

            return (
              <div
                key={c.id}
                className="card p-4 anim-up"
                style={{
                  animationDelay: `${0.04 + i * 0.03}s`,
                  borderColor: vencido || hoy ? color + '66' : undefined,
                }}
              >
                <div className="flex items-start gap-3">
                  <div className="w-11 h-11 rounded-xl grid place-items-center shrink-0"
                       style={{ background: color + '22' }}>
                    <CalendarClock size={18} style={{ color: vencido || hoy || cerca ? color : '#7C8AA5' }} />
                  </div>

                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">{c.nombre}</p>
                    <p className="text-xs text-muted mt-0.5">
                      {PERIODOS[c.periodicidad]} · {catNombre(c.categoria_id) || 'Sin categoría'}
                    </p>
                    <p className="text-xs mt-1.5"
                       style={{ color: vencido || hoy ? color : 'var(--muted)' }}>
                      {vencido
                        ? `Vencido hace ${-d} día${-d === 1 ? '' : 's'}`
                        : hoy
                        ? 'Vence hoy'
                        : `Vence ${fmtFecha(c.proxima_fecha)} · en ${d} días`}
                    </p>
                  </div>

                  <div className="shrink-0 text-right">
                    <p className="text-base font-semibold">{fmtCorto(Number(c.monto))}</p>
                    <button
                      onClick={() => { setEditar(c); setForm(true) }}
                      className="text-muted/70 mt-1.5 p-1"
                    >
                      <Pencil size={13} />
                    </button>
                  </div>
                </div>

                <button
                  onClick={() => marcarPagado(c)}
                  disabled={pagando === c.id}
                  className="w-full h-11 rounded-xl mt-3.5 text-sm font-medium
                             border border-pos/35 text-pos grid place-items-center
                             transition active:scale-[0.98] disabled:opacity-50"
                  style={{ background: 'rgba(52,211,153,.08)' }}
                >
                  {pagando === c.id ? (
                    <Loader2 size={17} className="animate-spin" />
                  ) : (
                    <span className="flex items-center gap-2">
                      <Check size={16} /> Marcar como pagado
                    </span>
                  )}
                </button>
              </div>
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

      <Sheet
        abierto={form}
        cerrar={() => { setForm(false); setTimeout(() => setEditar(null), 300) }}
        titulo={editar ? 'Editar compromiso' : 'Nuevo compromiso'}
      >
        <div className="space-y-4">
          <div>
            <label className="text-xs text-muted mb-2 block px-1">Nombre</label>
            <input
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder="Ej. Arriendo, Internet, Cuota moto"
              className="field"
            />
          </div>

          <div>
            <label className="text-xs text-muted mb-2 block px-1">Monto</label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted">$</span>
              <input
                inputMode="numeric"
                value={monto}
                onChange={(e) => setMonto(miles(e.target.value))}
                placeholder="0"
                className="field pl-9"
              />
            </div>
          </div>

          <div>
            <label className="text-xs text-muted mb-2 block px-1">Periodicidad</label>
            <div className="flex flex-wrap gap-2">
              {Object.entries(PERIODOS).map(([k, v]) => (
                <button
                  key={k}
                  onClick={() => setPeriodicidad(k)}
                  className="px-3.5 h-10 rounded-xl text-sm border transition"
                  style={
                    periodicidad === k
                      ? { borderColor: '#A78BFA', background: 'rgba(167,139,250,.18)', color: '#F1F5F9' }
                      : { borderColor: 'var(--border)', color: 'var(--muted)' }
                  }
                >
                  {v}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs text-muted mb-2 block px-1">Próximo vencimiento</label>
            <input
              type="date"
              value={proxima}
              onChange={(e) => setProxima(e.target.value)}
              className="field"
            />
          </div>

          <div>
            <label className="text-xs text-muted mb-2 block px-1">Avisar con</label>
            <div className="flex gap-2">
              {[1, 3, 5, 7].map((d) => (
                <button
                  key={d}
                  onClick={() => setAviso(d)}
                  className="flex-1 h-11 rounded-xl text-sm border transition"
                  style={
                    aviso === d
                      ? { borderColor: '#A78BFA', background: 'rgba(167,139,250,.18)', color: '#F1F5F9' }
                      : { borderColor: 'var(--border)', color: 'var(--muted)' }
                  }
                >
                  {d} día{d > 1 ? 's' : ''}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs text-muted mb-2 block px-1">Categoría</label>
            <div className="flex flex-wrap gap-2">
              {categorias.filter((c) => c.tipo === 'gasto').map((c) => (
                <button
                  key={c.id}
                  onClick={() => setCategoria(categoria === c.id ? '' : c.id)}
                  className="px-3.5 h-10 rounded-xl text-sm border transition"
                  style={
                    categoria === c.id
                      ? { borderColor: c.color, background: c.color + '22', color: '#F1F5F9' }
                      : { borderColor: 'var(--border)', color: 'var(--muted)' }
                  }
                >
                  {c.nombre}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs text-muted mb-2 block px-1">Se paga desde</label>
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
              {cuentas.map((c) => (
                <button
                  key={c.id}
                  onClick={() => setCuenta(c.id)}
                  className="shrink-0 px-4 h-11 rounded-xl text-sm border transition"
                  style={
                    cuenta === c.id
                      ? { borderColor: c.color, background: c.color + '22', color: '#F1F5F9' }
                      : { borderColor: 'var(--border)', color: 'var(--muted)' }
                  }
                >
                  {c.nombre}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex gap-3 mt-7">
          {editar && (
            <button
              onClick={eliminar}
              className="w-14 h-14 rounded-2xl grid place-items-center shrink-0
                         border border-neg/40 text-neg transition active:scale-95"
            >
              <Trash2 size={19} />
            </button>
          )}
          <button
            onClick={guardar}
            disabled={guardando || !nombre.trim() || !parseMonto(monto)}
            className="flex-1 h-14 rounded-2xl font-semibold text-bg disabled:opacity-40
                       grid place-items-center transition active:scale-[0.98]"
            style={{ background: 'linear-gradient(135deg,#A78BFA,#818CF8)' }}
          >
            {guardando ? <Loader2 className="animate-spin" size={20} /> : 'Guardar'}
          </button>
        </div>
      </Sheet>
    </main>
  )
}
