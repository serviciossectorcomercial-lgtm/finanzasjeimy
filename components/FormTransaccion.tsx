'use client'
import { useState, useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { useStore } from '@/lib/store'
import { miles, parseMonto, hoyISO } from '@/lib/format'
import type { Transaccion } from '@/lib/types'
import Sheet from './Sheet'
import { Loader2, Trash2 } from 'lucide-react'

type Tipo = 'ingreso' | 'gasto' | 'transferencia'

export default function FormTransaccion({
  abierto, cerrar, editar,
}: {
  abierto: boolean
  cerrar: () => void
  editar?: Transaccion | null
}) {
  const { cuentas, categorias, etiquetas, userId, pushToast, refrescarSaldos } = useStore()

  const [tipo, setTipo] = useState<Tipo>('gasto')
  const [monto, setMonto] = useState('')
  const [cuenta, setCuenta] = useState('')
  const [destino, setDestino] = useState('')
  const [categoria, setCategoria] = useState('')
  const [desc, setDesc] = useState('')
  const [fecha, setFecha] = useState(hoyISO())
  const [tags, setTags] = useState<string[]>([])
  const [guardando, setGuardando] = useState(false)
  const [borrando, setBorrando] = useState(false)

  useEffect(() => {
    if (!abierto) return
    if (editar) {
      setTipo(editar.tipo)
      setMonto(editar.monto.toLocaleString('es-CO'))
      setCuenta(editar.cuenta_id)
      setDestino(editar.cuenta_destino_id || '')
      setCategoria(editar.categoria_id || '')
      setDesc(editar.descripcion || '')
      setFecha(editar.fecha)
      supabase
        .from('transaccion_etiquetas')
        .select('etiqueta_id')
        .eq('transaccion_id', editar.id)
        .then(({ data }) => setTags(data?.map((x: any) => x.etiqueta_id) || []))
    } else {
      setTipo('gasto'); setMonto(''); setDestino(''); setCategoria('')
      setDesc(''); setFecha(hoyISO()); setTags([])
      setCuenta(cuentas[0]?.id || '')
    }
  }, [abierto, editar, cuentas])

  const catsFiltradas = categorias.filter((c) => c.tipo === (tipo === 'ingreso' ? 'ingreso' : 'gasto'))

  const guardar = async () => {
    const n = parseMonto(monto)
    if (!n || !cuenta || !userId) return
    if (tipo === 'transferencia' && (!destino || destino === cuenta)) {
      pushToast({ titulo: 'Revisa las cuentas', mensaje: 'Elige una cuenta destino distinta', tipo: 'sistema' })
      return
    }
    setGuardando(true)

    const payload = {
      user_id: userId,
      cuenta_id: cuenta,
      cuenta_destino_id: tipo === 'transferencia' ? destino : null,
      categoria_id: tipo === 'transferencia' ? null : categoria || null,
      tipo,
      monto: n,
      descripcion: desc.trim() || null,
      fecha,
    }

    let trId = editar?.id

    if (editar) {
      const { error } = await supabase.from('transacciones').update(payload).eq('id', editar.id)
      if (error) {
        pushToast({ titulo: 'No se pudo guardar', mensaje: error.message, tipo: 'sistema' })
        setGuardando(false); return
      }
      await supabase.from('transaccion_etiquetas').delete().eq('transaccion_id', editar.id)
    } else {
      const { data, error } = await supabase.from('transacciones').insert(payload).select('id').single()
      if (error || !data) {
        pushToast({ titulo: 'No se pudo guardar', mensaje: error?.message || '', tipo: 'sistema' })
        setGuardando(false); return
      }
      trId = data.id
    }

    if (tags.length && trId) {
      await supabase.from('transaccion_etiquetas').insert(
        tags.map((etiqueta_id) => ({ transaccion_id: trId!, etiqueta_id }))
      )
    }

    await refrescarSaldos()
    if (editar) pushToast({ titulo: 'Movimiento actualizado', mensaje: desc || '', tipo: 'sistema' })
    setGuardando(false)
    cerrar()
  }

  const borrar = async () => {
    if (!editar) return
    setBorrando(true)
    const { error } = await supabase.from('transacciones').delete().eq('id', editar.id)
    if (error) {
      pushToast({ titulo: 'No se pudo eliminar', mensaje: error.message, tipo: 'sistema' })
      setBorrando(false); return
    }
    await refrescarSaldos()
    pushToast({ titulo: 'Movimiento eliminado', mensaje: '', tipo: 'sistema' })
    setBorrando(false)
    cerrar()
  }

  const tipos: { k: Tipo; label: string; color: string }[] = [
    { k: 'ingreso', label: 'Ingreso', color: '#34D399' },
    { k: 'gasto', label: 'Gasto', color: '#FB7185' },
    { k: 'transferencia', label: 'Traslado', color: '#A78BFA' },
  ]

  return (
    <Sheet abierto={abierto} cerrar={cerrar} titulo={editar ? 'Editar movimiento' : 'Nuevo movimiento'}>
      {/* Selector de tipo */}
      <div className="grid grid-cols-3 gap-2 p-1 rounded-2xl bg-surface2 mb-6">
        {tipos.map((t) => (
          <button
            key={t.k}
            onClick={() => { setTipo(t.k); setCategoria('') }}
            className="h-11 rounded-xl text-sm font-medium transition"
            style={
              tipo === t.k
                ? { background: t.color, color: '#0B0F1A' }
                : { color: 'var(--muted)' }
            }
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Monto */}
      <div className="text-center mb-7">
        <div className="flex items-center justify-center gap-1">
          <span className="text-3xl font-light text-muted">$</span>
          <input
            inputMode="numeric"
            value={monto}
            onChange={(e) => setMonto(miles(e.target.value))}
            placeholder="0"
            autoFocus={!editar}
            className="bg-transparent outline-none text-[44px] font-semibold tracking-tight
                       text-center w-full max-w-[260px] placeholder:text-line"
          />
        </div>
        <div className="h-px bg-line mt-2 mx-auto max-w-[280px]" />
      </div>

      <div className="space-y-4">
        {/* Cuenta */}
        <div>
          <label className="text-xs text-muted mb-2 block px-1">
            {tipo === 'transferencia' ? 'Desde' : 'Cuenta'}
          </label>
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

        {/* Cuenta destino */}
        {tipo === 'transferencia' && (
          <div>
            <label className="text-xs text-muted mb-2 block px-1">Hacia</label>
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
              {cuentas.filter((c) => c.id !== cuenta).map((c) => (
                <button
                  key={c.id}
                  onClick={() => setDestino(c.id)}
                  className="shrink-0 px-4 h-11 rounded-xl text-sm border transition"
                  style={
                    destino === c.id
                      ? { borderColor: c.color, background: c.color + '22', color: '#F1F5F9' }
                      : { borderColor: 'var(--border)', color: 'var(--muted)' }
                  }
                >
                  {c.nombre}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Categoría */}
        {tipo !== 'transferencia' && (
          <div>
            <label className="text-xs text-muted mb-2 block px-1">Categoría</label>
            <div className="flex flex-wrap gap-2">
              {catsFiltradas.map((c) => (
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
        )}

        {/* Etiquetas */}
        {etiquetas.length > 0 && (
          <div>
            <label className="text-xs text-muted mb-2 block px-1">Etiquetas</label>
            <div className="flex flex-wrap gap-2">
              {etiquetas.map((e) => {
                const on = tags.includes(e.id)
                return (
                  <button
                    key={e.id}
                    onClick={() =>
                      setTags(on ? tags.filter((x) => x !== e.id) : [...tags, e.id])
                    }
                    className="px-3 h-9 rounded-full text-xs border transition"
                    style={
                      on
                        ? { borderColor: e.color, background: e.color + '26', color: '#F1F5F9' }
                        : { borderColor: 'var(--border)', color: 'var(--muted)' }
                    }
                  >
                    #{e.nombre}
                  </button>
                )
              })}
            </div>
          </div>
        )}

        {/* Descripción */}
        <div>
          <label className="text-xs text-muted mb-2 block px-1">Descripción</label>
          <input
            value={desc}
            onChange={(e) => setDesc(e.target.value)}
            placeholder="Ej. Mercado del mes"
            className="field"
          />
        </div>

        {/* Fecha */}
        <div>
          <label className="text-xs text-muted mb-2 block px-1">Fecha</label>
          <input
            type="date"
            value={fecha}
            onChange={(e) => setFecha(e.target.value)}
            className="field"
          />
        </div>
      </div>

      {/* Acciones */}
      <div className="flex gap-3 mt-7">
        {editar && (
          <button
            onClick={borrar}
            disabled={borrando}
            className="w-14 h-14 rounded-2xl grid place-items-center shrink-0
                       border border-neg/40 text-neg transition active:scale-95"
          >
            {borrando ? <Loader2 size={19} className="animate-spin" /> : <Trash2 size={19} />}
          </button>
        )}
        <button
          onClick={guardar}
          disabled={guardando || !parseMonto(monto) || !cuenta}
          className="flex-1 h-14 rounded-2xl font-semibold text-bg disabled:opacity-40
                     grid place-items-center transition active:scale-[0.98]"
          style={{ background: 'linear-gradient(135deg,#A78BFA,#818CF8)' }}
        >
          {guardando ? <Loader2 className="animate-spin" size={20} /> : 'Guardar'}
        </button>
      </div>
    </Sheet>
  )
}
