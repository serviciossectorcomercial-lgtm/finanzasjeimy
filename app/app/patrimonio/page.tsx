'use client'
import { useState, useEffect, useMemo } from 'react'
import { supabase } from '@/lib/supabase'
import { useStore } from '@/lib/store'
import { fmtCOP, fmtCorto, fmtFecha, miles, parseMonto, hoyISO } from '@/lib/format'
import Sheet from '@/components/Sheet'
import type { Deuda, Activo } from '@/lib/types'
import {
  Plus, Loader2, Trash2, Landmark, TrendingDown, Wallet, PiggyBank,
} from 'lucide-react'
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts'

type Modo = 'activo' | 'deuda'

export default function Patrimonio() {
  const { cuentas, deudas, activos, userId, cargando, pushToast, refrescar } = useStore()
  const [form, setForm] = useState(false)
  const [modo, setModo] = useState<Modo>('activo')
  const [editA, setEditA] = useState<Activo | null>(null)
  const [editD, setEditD] = useState<Deuda | null>(null)

  const [nombre, setNombre] = useState('')
  const [valor, setValor] = useState('')
  const [tipo, setTipo] = useState('otro')
  const [acreedor, setAcreedor] = useState('')
  const [pagado, setPagado] = useState('')
  const [vence, setVence] = useState('')
  const [guardando, setGuardando] = useState(false)

  const liquidez = cuentas.reduce((a, c) => a + Number(c.saldo_actual || 0), 0)
  const totalActivos = activos.reduce((a, x) => a + Number(x.valor_actual), 0)
  const deudasActivas = deudas.filter((d) => d.estado === 'activa')
  const pasivos = deudasActivas.reduce(
    (a, d) => a + (Number(d.monto_total) - Number(d.monto_pagado)), 0
  )
  const neto = liquidez + totalActivos - pasivos

  const pie = useMemo(
    () =>
      [
        { name: 'Liquidez', value: liquidez, color: '#34D399' },
        { name: 'Activos', value: totalActivos, color: '#A78BFA' },
        { name: 'Deudas', value: pasivos, color: '#FB7185' },
      ].filter((x) => x.value > 0),
    [liquidez, totalActivos, pasivos]
  )

  useEffect(() => {
    if (!form) return
    if (editA) {
      setNombre(editA.nombre); setValor(Number(editA.valor_actual).toLocaleString('es-CO'))
      setTipo(editA.tipo)
    } else if (editD) {
      setNombre(editD.nombre); setValor(Number(editD.monto_total).toLocaleString('es-CO'))
      setAcreedor(editD.acreedor || '')
      setPagado(Number(editD.monto_pagado).toLocaleString('es-CO'))
      setVence(editD.fecha_vencimiento || '')
    } else {
      setNombre(''); setValor(''); setTipo('otro')
      setAcreedor(''); setPagado(''); setVence('')
    }
  }, [form, editA, editD])

  const abrir = (m: Modo) => {
    setModo(m); setEditA(null); setEditD(null); setForm(true)
  }

  const cerrar = () => {
    setForm(false)
    setTimeout(() => { setEditA(null); setEditD(null) }, 300)
  }

  const guardar = async () => {
    const v = parseMonto(valor)
    if (!nombre.trim() || !v || !userId) return
    setGuardando(true)

    let error
    if (modo === 'activo') {
      const payload = {
        user_id: userId, nombre: nombre.trim(), tipo,
        valor_actual: v, fecha_valoracion: hoyISO(),
      }
      const r = editA
        ? await supabase.from('activos').update(payload).eq('id', editA.id)
        : await supabase.from('activos').insert(payload)
      error = r.error
    } else {
      const p = parseMonto(pagado)
      const payload = {
        user_id: userId, nombre: nombre.trim(),
        acreedor: acreedor.trim() || null,
        monto_total: v, monto_pagado: p,
        fecha_vencimiento: vence || null,
        estado: p >= v ? 'pagada' : 'activa',
      }
      const r = editD
        ? await supabase.from('deudas').update(payload).eq('id', editD.id)
        : await supabase.from('deudas').insert(payload)
      error = r.error
    }

    if (error) {
      pushToast({ titulo: 'No se pudo guardar', mensaje: error.message, tipo: 'sistema' })
      setGuardando(false); return
    }

    await refrescar()
    setGuardando(false)
    cerrar()
  }

  const eliminar = async () => {
    setGuardando(true)
    if (editA) await supabase.from('activos').delete().eq('id', editA.id)
    if (editD) await supabase.from('deudas').delete().eq('id', editD.id)
    await refrescar()
    setGuardando(false)
    cerrar()
    pushToast({ titulo: 'Eliminado', mensaje: '', tipo: 'sistema' })
  }

  const tiposActivo = [
    { k: 'inmueble', label: 'Inmueble' },
    { k: 'vehiculo', label: 'Vehículo' },
    { k: 'inversion', label: 'Inversión' },
    { k: 'ahorro', label: 'Ahorro' },
    { k: 'otro', label: 'Otro' },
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
      <h1 className="text-2xl font-semibold tracking-tight mb-5 anim-up">Patrimonio</h1>

      {/* Resumen */}
      <section className="glow rounded-[26px] border border-line p-6 mb-4 anim-up"
               style={{ animationDelay: '.04s' }}>
        <p className="text-muted text-[13px]">Patrimonio neto</p>
        <p className={`text-[38px] leading-tight font-semibold tracking-tight mt-1
                       ${neto >= 0 ? '' : 'text-neg'}`}>
          {fmtCOP(neto)}
        </p>

        {pie.length > 0 && (
          <div className="flex items-center gap-4 mt-4">
            <div className="w-[92px] h-[92px] shrink-0">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pie} dataKey="value" innerRadius={28} outerRadius={45}
                    paddingAngle={3} stroke="none"
                  >
                    {pie.map((e, i) => <Cell key={i} fill={e.color} />)}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      background: '#1A2338', border: '1px solid #243049',
                      borderRadius: 14, fontSize: 12,
                    }}
                    formatter={(v: any) => fmtCOP(Number(v))}
                  />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="flex-1 space-y-2">
              {pie.map((p) => (
                <div key={p.name} className="flex items-center justify-between">
                  <span className="flex items-center gap-2 text-xs text-muted">
                    <span className="w-2 h-2 rounded-full" style={{ background: p.color }} />
                    {p.name}
                  </span>
                  <span className="text-xs font-medium">{fmtCorto(p.value)}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Liquidez */}
      <section className="card p-5 mb-4 anim-up" style={{ animationDelay: '.08s' }}>
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl grid place-items-center"
               style={{ background: 'rgba(52,211,153,.14)' }}>
            <Wallet size={18} className="text-pos" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium">Liquidez en cuentas</p>
            <p className="text-xs text-muted">{cuentas.length} cuentas activas</p>
          </div>
          <p className="text-base font-semibold text-pos">{fmtCorto(liquidez)}</p>
        </div>
      </section>

      {/* Activos */}
      <section className="mb-4 anim-up" style={{ animationDelay: '.12s' }}>
        <div className="flex items-center justify-between mb-3 px-1">
          <p className="text-sm font-medium">Activos</p>
          <button onClick={() => abrir('activo')}
                  className="text-xs text-accent font-medium flex items-center gap-1">
            <Plus size={13} /> Agregar
          </button>
        </div>
        {activos.length === 0 ? (
          <div className="card p-6 text-center">
            <PiggyBank size={24} className="text-muted mx-auto mb-2" />
            <p className="text-muted text-xs">Sin activos registrados.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {activos.map((a) => (
              <button
                key={a.id}
                onClick={() => { setModo('activo'); setEditA(a); setForm(true) }}
                className="w-full card p-4 flex items-center gap-3 text-left transition active:scale-[0.99]"
              >
                <div className="w-10 h-10 rounded-xl grid place-items-center shrink-0"
                     style={{ background: 'rgba(167,139,250,.14)' }}>
                  <Landmark size={17} className="text-accent" />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium truncate">{a.nombre}</p>
                  <p className="text-xs text-muted capitalize">{a.tipo}</p>
                </div>
                <p className="text-sm font-semibold shrink-0">
                  {fmtCorto(Number(a.valor_actual))}
                </p>
              </button>
            ))}
          </div>
        )}
      </section>

      {/* Deudas */}
      <section className="anim-up" style={{ animationDelay: '.16s' }}>
        <div className="flex items-center justify-between mb-3 px-1">
          <p className="text-sm font-medium">Deudas</p>
          <button onClick={() => abrir('deuda')}
                  className="text-xs text-accent font-medium flex items-center gap-1">
            <Plus size={13} /> Agregar
          </button>
        </div>
        {deudas.length === 0 ? (
          <div className="card p-6 text-center">
            <TrendingDown size={24} className="text-muted mx-auto mb-2" />
            <p className="text-muted text-xs">Sin deudas registradas. Excelente.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {deudas.map((d) => {
              const tot = Number(d.monto_total)
              const pag = Number(d.monto_pagado)
              const pct = tot > 0 ? Math.min(100, (pag / tot) * 100) : 0
              const saldo = tot - pag
              const pagada = d.estado === 'pagada'
              return (
                <button
                  key={d.id}
                  onClick={() => { setModo('deuda'); setEditD(d); setForm(true) }}
                  className="w-full card p-4 text-left transition active:scale-[0.99]"
                  style={{ opacity: pagada ? 0.55 : 1 }}
                >
                  <div className="flex items-center gap-3 mb-3">
                    <div className="w-10 h-10 rounded-xl grid place-items-center shrink-0"
                         style={{ background: pagada ? 'rgba(52,211,153,.14)' : 'rgba(251,113,133,.14)' }}>
                      <TrendingDown size={17} className={pagada ? 'text-pos' : 'text-neg'} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium truncate">{d.nombre}</p>
                      <p className="text-xs text-muted truncate">
                        {d.acreedor || 'Sin acreedor'}
                        {d.fecha_vencimiento ? ` · ${fmtFecha(d.fecha_vencimiento)}` : ''}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-semibold">{fmtCorto(saldo)}</p>
                      <p className="text-[10px] text-muted">de {fmtCorto(tot)}</p>
                    </div>
                  </div>
                  <div className="h-1.5 rounded-full bg-surface2 overflow-hidden">
                    <div className="h-full rounded-full transition-all"
                         style={{ width: `${pct}%`, background: pagada ? '#34D399' : '#A78BFA' }} />
                  </div>
                  <p className="text-[10px] text-muted mt-1.5">
                    {pagada ? 'Pagada' : `${pct.toFixed(0)}% pagado`}
                  </p>
                </button>
              )
            })}
          </div>
        )}
      </section>

      {/* Sheet */}
      <Sheet
        abierto={form}
        cerrar={cerrar}
        titulo={
          modo === 'activo'
            ? editA ? 'Editar activo' : 'Nuevo activo'
            : editD ? 'Editar deuda' : 'Nueva deuda'
        }
      >
        <div className="space-y-4">
          <div>
            <label className="text-xs text-muted mb-2 block px-1">Nombre</label>
            <input
              value={nombre}
              onChange={(e) => setNombre(e.target.value)}
              placeholder={modo === 'activo' ? 'Ej. Casa, Moto, CDT' : 'Ej. Crédito de libranza'}
              className="field"
            />
          </div>

          <div>
            <label className="text-xs text-muted mb-2 block px-1">
              {modo === 'activo' ? 'Valor actual' : 'Monto total'}
            </label>
            <div className="relative">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted">$</span>
              <input
                inputMode="numeric"
                value={valor}
                onChange={(e) => setValor(miles(e.target.value))}
                placeholder="0"
                className="field pl-9"
              />
            </div>
          </div>

          {modo === 'activo' ? (
            <div>
              <label className="text-xs text-muted mb-2 block px-1">Tipo</label>
              <div className="flex flex-wrap gap-2">
                {tiposActivo.map((t) => (
                  <button
                    key={t.k}
                    onClick={() => setTipo(t.k)}
                    className="px-3.5 h-10 rounded-xl text-sm border transition"
                    style={
                      tipo === t.k
                        ? { borderColor: '#A78BFA', background: 'rgba(167,139,250,.18)', color: '#F1F5F9' }
                        : { borderColor: 'var(--border)', color: 'var(--muted)' }
                    }
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </div>
          ) : (
            <>
              <div>
                <label className="text-xs text-muted mb-2 block px-1">Ya pagado</label>
                <div className="relative">
                  <span className="absolute left-4 top-1/2 -translate-y-1/2 text-muted">$</span>
                  <input
                    inputMode="numeric"
                    value={pagado}
                    onChange={(e) => setPagado(miles(e.target.value))}
                    placeholder="0"
                    className="field pl-9"
                  />
                </div>
              </div>
              <div>
                <label className="text-xs text-muted mb-2 block px-1">Acreedor</label>
                <input
                  value={acreedor}
                  onChange={(e) => setAcreedor(e.target.value)}
                  placeholder="Ej. Banco, Cooperativa, Persona"
                  className="field"
                />
              </div>
              <div>
                <label className="text-xs text-muted mb-2 block px-1">Fecha límite</label>
                <input
                  type="date"
                  value={vence}
                  onChange={(e) => setVence(e.target.value)}
                  className="field"
                />
              </div>
            </>
          )}
        </div>

        <div className="flex gap-3 mt-7">
          {(editA || editD) && (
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
            disabled={guardando || !nombre.trim() || !parseMonto(valor)}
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
