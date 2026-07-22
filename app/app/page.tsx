'use client'
import { useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { supabase } from '@/lib/supabase'
import { useStore } from '@/lib/store'
import { fmtCOP, fmtCorto, fmtFecha, hoyISO, diasHasta } from '@/lib/format'
import FormTransaccion from '@/components/FormTransaccion'
import {
  Plus, ArrowDownLeft, ArrowUpRight, ArrowLeftRight, LogOut,
  Loader2, Bell, TrendingUp, TrendingDown, AlertCircle,
} from 'lucide-react'
import {
  AreaChart, Area, XAxis, ResponsiveContainer, Tooltip,
} from 'recharts'

export default function Dashboard() {
  const router = useRouter()
  const {
    perfil, cuentas, categorias, transacciones, compromisos,
    notificaciones, cargando,
  } = useStore()
  const [form, setForm] = useState(false)

  const mesActual = hoyISO().slice(0, 7)

  const { ingresos, gastos, balance } = useMemo(() => {
    const delMes = transacciones.filter((t) => t.fecha.startsWith(mesActual))
    const i = delMes.filter((t) => t.tipo === 'ingreso').reduce((a, t) => a + Number(t.monto), 0)
    const g = delMes.filter((t) => t.tipo === 'gasto').reduce((a, t) => a + Number(t.monto), 0)
    return { ingresos: i, gastos: g, balance: i - g }
  }, [transacciones, mesActual])

  const total = cuentas.reduce((a, c) => a + Number(c.saldo_actual || 0), 0)

  // Serie de últimos 14 días
  const serie = useMemo(() => {
    const dias: { dia: string; gasto: number; ingreso: number }[] = []
    for (let i = 13; i >= 0; i--) {
      const d = new Date()
      d.setDate(d.getDate() - i)
      const iso = new Date(d.getTime() - d.getTimezoneOffset() * 60000)
        .toISOString().slice(0, 10)
      const delDia = transacciones.filter((t) => t.fecha === iso)
      dias.push({
        dia: iso.slice(8, 10),
        gasto: delDia.filter((t) => t.tipo === 'gasto').reduce((a, t) => a + Number(t.monto), 0),
        ingreso: delDia.filter((t) => t.tipo === 'ingreso').reduce((a, t) => a + Number(t.monto), 0),
      })
    }
    return dias
  }, [transacciones])

  const proximos = compromisos
    .filter((c) => diasHasta(c.proxima_fecha) <= c.aviso_dias_antes)
    .slice(0, 3)

  const recientes = transacciones.slice(0, 6)
  const sinLeer = notificaciones.filter((n) => !n.leida).length

  const catNombre = (id: string | null) =>
    categorias.find((c) => c.id === id)?.nombre || 'Sin categoría'
  const cuentaNombre = (id: string) =>
    cuentas.find((c) => c.id === id)?.nombre || ''

  const salir = async () => {
    await supabase.auth.signOut()
    router.replace('/')
  }

  if (cargando) {
    return (
      <div className="min-h-dvh grid place-items-center">
        <Loader2 className="animate-spin text-accent" />
      </div>
    )
  }

  return (
    <main className="px-5 pt-6">
      {/* Header */}
      <header className="flex items-center justify-between mb-6 anim-up">
        <div>
          <p className="text-muted text-sm">Hola,</p>
          <h1 className="text-2xl font-semibold tracking-tight">
            {perfil?.nombre || 'Usuario'}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative w-11 h-11 rounded-2xl grid place-items-center bg-surface border border-line">
            <Bell size={18} className="text-muted" />
            {sinLeer > 0 && (
              <span className="absolute -top-1 -right-1 min-w-5 h-5 px-1 rounded-full bg-accent
                               text-bg text-[10px] font-bold grid place-items-center">
                {sinLeer > 9 ? '9+' : sinLeer}
              </span>
            )}
          </div>
          <button
            onClick={salir}
            className="w-11 h-11 rounded-2xl grid place-items-center bg-surface border border-line
                       text-muted active:scale-95 transition"
          >
            <LogOut size={18} />
          </button>
        </div>
      </header>

      {/* Tarjeta principal */}
      <section className="glow rounded-[26px] border border-line p-6 mb-4 anim-up"
               style={{ animationDelay: '.04s' }}>
        <p className="text-muted text-[13px]">Saldo total</p>
        <p className="text-[40px] leading-tight font-semibold tracking-tight mt-1">
          {fmtCOP(total)}
        </p>

        <div className="flex gap-3 mt-5">
          <div className="flex-1 rounded-2xl bg-black/25 p-3.5">
            <div className="flex items-center gap-1.5 text-pos mb-1">
              <TrendingUp size={14} />
              <span className="text-[11px] font-medium">Ingresos</span>
            </div>
            <p className="text-lg font-semibold">{fmtCorto(ingresos)}</p>
          </div>
          <div className="flex-1 rounded-2xl bg-black/25 p-3.5">
            <div className="flex items-center gap-1.5 text-neg mb-1">
              <TrendingDown size={14} />
              <span className="text-[11px] font-medium">Gastos</span>
            </div>
            <p className="text-lg font-semibold">{fmtCorto(gastos)}</p>
          </div>
          <div className="flex-1 rounded-2xl bg-black/25 p-3.5">
            <div className="flex items-center gap-1.5 text-muted mb-1">
              <ArrowLeftRight size={14} />
              <span className="text-[11px] font-medium">Balance</span>
            </div>
            <p className={`text-lg font-semibold ${balance >= 0 ? 'text-pos' : 'text-neg'}`}>
              {fmtCorto(balance)}
            </p>
          </div>
        </div>
      </section>

      {/* Gráfica */}
      <section className="card p-5 mb-4 anim-up" style={{ animationDelay: '.08s' }}>
        <p className="text-sm font-medium mb-4">Últimos 14 días</p>
        <div className="h-[130px] -mx-2">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={serie} margin={{ top: 4, right: 8, left: 8, bottom: 0 }}>
              <defs>
                <linearGradient id="gG" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#FB7185" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="#FB7185" stopOpacity={0} />
                </linearGradient>
                <linearGradient id="gI" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0%" stopColor="#34D399" stopOpacity={0.4} />
                  <stop offset="100%" stopColor="#34D399" stopOpacity={0} />
                </linearGradient>
              </defs>
              <XAxis
                dataKey="dia" tickLine={false} axisLine={false}
                tick={{ fill: '#7C8AA5', fontSize: 10 }} interval={2}
              />
              <Tooltip
                contentStyle={{
                  background: '#1A2338', border: '1px solid #243049',
                  borderRadius: 14, fontSize: 12,
                }}
                labelStyle={{ color: '#7C8AA5' }}
                formatter={(v: any, n: any) => [fmtCOP(Number(v)), n === 'gasto' ? 'Gasto' : 'Ingreso']}
              />
              <Area type="monotone" dataKey="ingreso" stroke="#34D399" strokeWidth={2} fill="url(#gI)" />
              <Area type="monotone" dataKey="gasto" stroke="#FB7185" strokeWidth={2} fill="url(#gG)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>
      </section>

      {/* Cuentas */}
      <section className="mb-4 anim-up" style={{ animationDelay: '.12s' }}>
        <p className="text-sm font-medium mb-3 px-1">Mis cuentas</p>
        <div className="flex gap-3 overflow-x-auto no-scrollbar pb-1">
          {cuentas.map((c) => (
            <div
              key={c.id}
              className="shrink-0 w-[150px] rounded-3xl border border-line p-4"
              style={{ background: `linear-gradient(150deg, ${c.color}1F, var(--surface))` }}
            >
              <div className="w-9 h-9 rounded-xl grid place-items-center mb-7"
                   style={{ background: c.color + '2E' }}>
                <span className="w-2.5 h-2.5 rounded-full block" style={{ background: c.color }} />
              </div>
              <p className="text-xs text-muted truncate">{c.nombre}</p>
              <p className="text-[17px] font-semibold mt-0.5">
                {fmtCorto(Number(c.saldo_actual || 0))}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Próximos vencimientos */}
      {proximos.length > 0 && (
        <section className="mb-4 anim-up" style={{ animationDelay: '.16s' }}>
          <p className="text-sm font-medium mb-3 px-1">Por vencer</p>
          <div className="space-y-2">
            {proximos.map((c) => {
              const d = diasHasta(c.proxima_fecha)
              const urgente = d <= 0
              return (
                <div key={c.id}
                     className="card p-4 flex items-center gap-3"
                     style={{ borderColor: urgente ? 'rgba(251,113,133,.4)' : undefined }}>
                  <div className="w-10 h-10 rounded-xl grid place-items-center shrink-0"
                       style={{ background: urgente ? 'rgba(251,113,133,.14)' : 'rgba(167,139,250,.14)' }}>
                    <AlertCircle size={18} className={urgente ? 'text-neg' : 'text-accent'} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">{c.nombre}</p>
                    <p className="text-xs text-muted">
                      {d < 0 ? `Vencido hace ${-d} d` : d === 0 ? 'Vence hoy' : `En ${d} días`}
                    </p>
                  </div>
                  <p className="text-sm font-semibold shrink-0">{fmtCorto(Number(c.monto))}</p>
                </div>
              )
            })}
          </div>
        </section>
      )}

      {/* Movimientos recientes */}
      <section className="anim-up" style={{ animationDelay: '.2s' }}>
        <p className="text-sm font-medium mb-3 px-1">Recientes</p>
        {recientes.length === 0 ? (
          <div className="card p-8 text-center">
            <p className="text-muted text-sm">Aún no hay movimientos.</p>
            <p className="text-muted text-xs mt-1">Toca el botón + para registrar el primero.</p>
          </div>
        ) : (
          <div className="space-y-2">
            {recientes.map((t) => {
              const ing = t.tipo === 'ingreso'
              const tr = t.tipo === 'transferencia'
              const Icon = tr ? ArrowLeftRight : ing ? ArrowDownLeft : ArrowUpRight
              const color = tr ? '#A78BFA' : ing ? '#34D399' : '#FB7185'
              return (
                <div key={t.id} className="card p-4 flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl grid place-items-center shrink-0"
                       style={{ background: color + '22' }}>
                    <Icon size={17} style={{ color }} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">
                      {t.descripcion || (tr ? 'Traslado' : catNombre(t.categoria_id))}
                    </p>
                    <p className="text-xs text-muted truncate">
                      {cuentaNombre(t.cuenta_id)} · {fmtFecha(t.fecha)}
                    </p>
                  </div>
                  <p className="text-sm font-semibold shrink-0" style={{ color: tr ? undefined : color }}>
                    {tr ? '' : ing ? '+' : '−'}{fmtCorto(Number(t.monto))}
                  </p>
                </div>
              )
            })}
          </div>
        )}
      </section>

      {/* FAB */}
      <button
        onClick={() => setForm(true)}
        className="fixed bottom-28 right-5 z-50 w-15 h-15 w-[60px] h-[60px] rounded-full grid place-items-center
                   shadow-2xl transition active:scale-90"
        style={{ background: 'linear-gradient(135deg,#A78BFA,#818CF8)' }}
      >
        <Plus size={26} className="text-bg" strokeWidth={2.6} />
      </button>

      <FormTransaccion abierto={form} cerrar={() => setForm(false)} />
    </main>
  )
}
